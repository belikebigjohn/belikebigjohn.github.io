"""Export only visible Discussion comments as plain text; never expose credentials."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
import urllib.error
import urllib.request

REPO = "belikebigjohn/belikebigjohn.github.io"
NUMBER = 1
OUTPUT = Path(__file__).resolve().parents[1] / "assets/guestbook.json"
FIELDS = "id bodyText createdAt updatedAt isMinimized author { login } url"
PAGE = "pageInfo { hasNextPage endCursor }"


def graphql(query, variables):
    token = os.environ.get("GITHUB_TOKEN")
    if not token:
        raise RuntimeError("GITHUB_TOKEN is required by the exporter, never by the website")
    request = urllib.request.Request("https://api.github.com/graphql", data=json.dumps({"query": query, "variables": variables}).encode(), headers={"Authorization": "Bearer " + token, "Content-Type": "application/json", "User-Agent": "ivan-page-guestbook"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            result = json.load(response)
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"GitHub API returned HTTP {error.code}; previous snapshot kept") from None
    if result.get("errors"):
        missing_discussion = all(e.get("type") == "NOT_FOUND" and e.get("path") == ["repository", "discussion"] for e in result["errors"])
        if missing_discussion and isinstance(result.get("data", {}).get("repository"), dict):
            return result["data"]
        raise RuntimeError("GitHub GraphQL could not read all comments; previous snapshot kept")
    return result["data"]


def clean_comment(raw, reply_to=None):
    if raw.get("isMinimized"):
        return None
    return {"id": raw["id"], "text": raw.get("bodyText", ""), "author": (raw.get("author") or {}).get("login", "Удалённый аккаунт"), "createdAt": raw["createdAt"], "updatedAt": raw["updatedAt"], "url": raw["url"], **({"replyTo": reply_to} if reply_to else {})}


def fetch_entries():
    entries, cursor = [], None
    query = """query($cursor:String) { repository(owner:"belikebigjohn",name:"belikebigjohn.github.io") {
      discussion(number:1) { comments(first:100,after:$cursor) { nodes { %s replies(first:100) { nodes { %s } %s } } %s } }
    } }""" % (FIELDS, FIELDS, PAGE, PAGE)
    replies_query = "query($id:ID!,$cursor:String) { node(id:$id) { ... on DiscussionComment { replies(first:100,after:$cursor) { nodes { %s } %s } } } }" % (FIELDS, PAGE)
    while True:
        result = graphql(query, {"cursor": cursor})
        repository = result.get("repository")
        if repository is None:
            raise RuntimeError("Repository unavailable; previous snapshot kept")
        discussion = repository.get("discussion")
        if discussion is None:
            return []
        comments = discussion["comments"]
        for raw in comments["nodes"]:
            entry = clean_comment(raw)
            if entry is None:
                continue  # Hidden parents and their replies must not reappear.
            entries.append(entry)
            replies = raw["replies"]
            while True:
                entries.extend(item for r in replies["nodes"] if (item := clean_comment(r, raw["id"])))
                if not replies["pageInfo"]["hasNextPage"]:
                    break
                data = graphql(replies_query, {"id": raw["id"], "cursor": replies["pageInfo"]["endCursor"]})
                if data.get("node") is None:
                    raise RuntimeError("Comment changed during export; retry on next run")
                replies = data["node"]["replies"]
        if not comments["pageInfo"]["hasNextPage"]:
            break
        cursor = comments["pageInfo"]["endCursor"]
    return sorted(entries, key=lambda e: (e["createdAt"], e["id"]), reverse=True)


def write_snapshot(entries, output=OUTPUT, force=False):
    snapshot = {"version": 1, "discussion": f"https://github.com/{REPO}/discussions/{NUMBER}", "entries": entries}
    if output.exists():
        old = json.loads(output.read_text(encoding="utf-8"))
        if not force and {k: v for k, v in old.items() if k != "generatedAt"} == snapshot:
            return False
    snapshot["generatedAt"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_suffix(".tmp")
    temporary.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(output)
    return True


if __name__ == "__main__":
    entries = fetch_entries()
    changed = write_snapshot(entries, force=os.environ.get("GUESTBOOK_FORCE_REFRESH") == "1")
    print(f"Visible guestbook entries: {len(entries)}; snapshot {'updated' if changed else 'unchanged'}")
