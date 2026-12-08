const settings = window.SITE_CONTENT?.guestbook;
const status = document.querySelector('#book-status');
const container = document.querySelector('#book-comments');
const link = document.querySelector('#book-write');
const retry = document.querySelector('#book-retry');
let loading = false, mounted = false;

if (settings?.discussion && /^https:\/\/github\.com\//.test(settings.discussion)) link.href = settings.discussion;

async function loadComments() {
  if (loading || mounted) return;
  if (!settings?.repo || !settings?.repoId || !settings?.categoryId || !Number.isInteger(settings?.number)) {
    status.textContent = 'Записи можно читать и оставлять в GitHub'; return;
  }
  loading = true; retry.hidden = true;
  status.textContent = 'Открываю записи…';
  try {
    // The public probe verifies the app installation; no visitor credentials are sent.
    const response = await fetch('https://giscus.app/api/discussions/categories?repo=' + encodeURIComponent(settings.repo), { signal: AbortSignal.timeout(8000), credentials: 'omit', cache: 'no-store' });
    if (!response.ok) throw new Error('unavailable');
    const data = await response.json();
    if (data.repositoryId !== settings.repoId || !data.categories?.some(category => category.id === settings.categoryId)) throw new Error('unavailable');
    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js'; script.async = true; script.crossOrigin = 'anonymous';
    const attrs = {
      repo: settings.repo, 'repo-id': settings.repoId, category: settings.category, 'category-id': settings.categoryId,
      mapping: 'number', term: String(settings.number), strict: '1', 'reactions-enabled': '0', 'emit-metadata': '1',
      'input-position': 'top', theme: 'light', lang: 'ru', loading: 'eager'
    };
    Object.entries(attrs).forEach(([key, value]) => script.setAttribute('data-' + key, value));
    script.onerror = () => { status.textContent = 'Встроенные записи сейчас не открылись. Книга доступна в GitHub'; mounted = false; retry.hidden = false; };
    container.replaceChildren(script); mounted = true;
    status.textContent = 'Для записи войди через GitHub. Все сообщения публичные';
  } catch {
    status.textContent = 'Пока записи открываются в GitHub. Там можно оставить привет и почитать других';
    retry.hidden = false;
  } finally { loading = false; }
}
retry.addEventListener('click', loadComments);
window.addEventListener('message', event => {
  if (event.origin !== 'https://giscus.app' || event.source !== container.querySelector('iframe')?.contentWindow || !event.data?.giscus) return;
  if (event.data.giscus.error) { status.textContent = 'Не удалось открыть встроенные записи. Книга доступна в GitHub'; retry.hidden = false; mounted = false; }
});
loadComments();
