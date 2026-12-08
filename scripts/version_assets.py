"""Deterministic content versions for actual local asset references, without a build server."""
import argparse
import hashlib
import re
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
LIVE_DATA = ASSETS / "guestbook.json"
HTML = re.compile(r"(?P<before>\b(?:src|href)\s*=\s*['\"])(?P<url>[^'\"]+)(?P<after>['\"])")
CSS = re.compile(r"(?P<before>url\(\s*['\"]?)(?P<url>[^)'\"\s]+)(?P<after>['\"]?\s*\))")
JS = re.compile(r"(?P<before>['\"])(?P<url>(?:\.\.?/|/?assets/)[^'\"\s<>`]+)(?P<after>['\"])")
TEXT = {".js", ".mjs", ".css", ".svg"}


class Versions:
    def __init__(self):
        self.rendered = {}
        self.hashes = {}
        self.visiting = set()

    def reference(self, owner, raw):
        parts = urlsplit(raw)
        if parts.scheme or parts.netloc or not parts.path:
            return raw
        path = parts.path
        target = (ROOT / path.lstrip("/")) if path.lstrip("/").startswith("assets/") else (owner.parent / path)
        target = target.resolve()
        if not target.is_relative_to(ASSETS) or not target.is_file():
            return raw
        query = [(key, value) for key, value in parse_qsl(parts.query, keep_blank_values=True) if key != "v"]
        # This feed changes independently. Its reader uses cache:no-store, not an immutable version.
        if target != LIVE_DATA:
            query.append(("v", self.digest(target)))
        return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))

    def render(self, path):
        if path in self.rendered:
            return self.rendered[path]
        if path in self.visiting:
            raise RuntimeError(f"Circular asset dependency: {path.relative_to(ROOT)}")
        self.visiting.add(path)
        text = path.read_text(encoding="utf-8")
        for pattern in [HTML, CSS] + ([JS] if path.suffix in {".js", ".mjs"} else []):
            text = pattern.sub(lambda match: match["before"] + self.reference(path, match["url"]) + match["after"], text)
        self.visiting.remove(path)
        self.rendered[path] = text
        return text

    def digest(self, path):
        if path not in self.hashes:
            data = self.render(path).encode("utf-8") if path.suffix in TEXT else path.read_bytes()
            self.hashes[path] = hashlib.sha256(data).hexdigest()[:16]
        return self.hashes[path]


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--check", action="store_true", help="Fail if any reference requires an updated version")
    options = args.parse_args()
    versions = Versions()
    targets = sorted(list(ROOT.glob("*.html")) + [p for p in ROOT.glob("*/index.html")] + [p for p in ASSETS.rglob("*") if p.is_file() and p.suffix in TEXT])
    changes = []
    for path in targets:
        rendered = versions.render(path)
        if rendered != path.read_text(encoding="utf-8"):
            changes.append(path)
    for path in changes:
        if not options.check:
            path.write_text(versions.rendered[path], encoding="utf-8", newline="\n")
    print(f"Asset references {'need updating' if options.check else 'updated'}: {len(changes)} files")
    for path in changes:
        print(path.relative_to(ROOT).as_posix())
    if options.check and changes:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
