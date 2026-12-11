const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="../assets/icons/sprite.svg?v=28fb012d534afab9#i-${name}"></use></svg>`;
let lastScroll = 0, hidden = false;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let motionOff = reduced.matches;
function closeMenus(except) { $$('.xp-menubar details[open]').forEach(menu => { if (menu !== except) menu.open = false; }); }
$$('.xp-menubar details').forEach(menu => menu.addEventListener('toggle', () => {
  if (!menu.open) return;
  closeMenus(menu);
  const panel = menu.querySelector('.xp-menu-panel');
  panel.style.left = '0px';
  const r = panel.getBoundingClientRect(); panel.style.left = Math.min(0, innerWidth - 10 - r.right) + 'px';
}));
document.addEventListener('pointerdown', event => { if (!event.target.closest('.xp-menubar')) closeMenus(); });
document.addEventListener('keydown', event => {
  const menu = event.target.closest('.xp-menubar details');
  if (event.key === 'Escape') { closeMenus(); menu?.querySelector('summary').focus(); }
  if (!menu) return;
  if (event.target.matches('summary') && event.key === 'ArrowDown') { event.preventDefault(); menu.open = true; menu.querySelector('a,button')?.focus(); }
  else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && !event.target.matches('summary')) {
    event.preventDefault(); const items = [...menu.querySelectorAll('a,button')], current = items.indexOf(document.activeElement);
    items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  }
});
function hideWindow(closed = false) {
  lastScroll = scrollY; hidden = true; closeMenus();
  document.body.classList.add('window-hidden');
  $('#desktop-message').textContent = closed ? 'Окно закрыто' : 'Окно свёрнуто';
  $('#restore-desktop').focus({ preventScroll: true });
}
function restoreWindow() {
  if (!hidden) return;
  hidden = false; document.body.classList.remove('window-hidden');
  scrollTo({ top: lastScroll, behavior: 'instant' });
  $('#minimize').focus({ preventScroll: true });
}
$('#minimize').addEventListener('click', () => hideWindow());
$('#close-window').addEventListener('click', () => hideWindow(true));
$('#restore-desktop').addEventListener('click', restoreWindow);
$('#task-window').addEventListener('click', () => hidden ? restoreWindow() : hideWindow());
$('#maximize').addEventListener('click', () => {
  const on = document.body.classList.toggle('expanded');
  $('#maximize').setAttribute('aria-pressed', String(on));
  $('#maximize').setAttribute('aria-label', on ? 'Вернуть размер окна' : 'Развернуть окно');
});
const palettes = [
  { desk: '#bdacc8', paper: '#f4ecf1', surface: '#fff8fc', main: '#2d47b7', 'main-dark': '#233880', accent: '#f6a4c4', soft: '#e9d8e6', border: '#7b667e' },
  { desk: '#a5bec8', paper: '#f0f0e5', surface: '#fffef6', main: '#244ce7', 'main-dark': '#1738a1', accent: '#c4ed54', soft: '#e0e9cb', border: '#617781' },
  { desk: '#bcbdab', paper: '#f5eee4', surface: '#fffaf2', main: '#1b51b1', 'main-dark': '#174080', accent: '#ffb255', soft: '#edddc5', border: '#7d7160' }
];
let theme = ['book','life'].includes(document.body.dataset.page) ? 1 : document.body.dataset.page === 'minesweeper' ? 2 : 0;
function setTheme() {
  const palette = palettes[theme];
  Object.entries(palette).forEach(([name, value]) => document.documentElement.style.setProperty('--' + name, value));
  $('meta[name="theme-color"]').content = palette.desk;
}
setTheme();
function setMotion() {
  document.documentElement.classList.toggle('motion-off', motionOff);
  $('#motion').setAttribute('aria-pressed', String(motionOff));
  $('#motion').setAttribute('aria-label', 'Движение: ' + (motionOff ? 'выкл' : 'вкл'));
  $('#motion').innerHTML = icon(motionOff ? 'play' : 'pause') + '<span>Движение</span>';
}
$('#motion').addEventListener('click', () => { motionOff = !motionOff; setMotion(); });
reduced.addEventListener('change', () => { motionOff = reduced.matches; setMotion(); }); setMotion();
$$('[data-action]').forEach(button => button.addEventListener('click', () => {
  closeMenus();
  if (button.dataset.action === 'close') hideWindow(true);
  if (button.dataset.action === 'themes') { theme = (theme + 1) % palettes.length; setTheme(); }
  if (button.dataset.action === 'motion') $('#motion').click();
  if (button.dataset.action === 'select') { const range = document.createRange(); range.selectNodeContents($('#main')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); }
  if (button.dataset.action === 'deselect') getSelection().removeAllRanges();
}));
const clock = () => $('#clock').textContent = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' }).format(new Date());
clock(); setInterval(clock, 30000);
const portrait = $('[data-portrait]');
if (portrait && typeof window.SITE_CONTENT?.portrait === 'string') {
  try {
    const raw = window.SITE_CONTENT.portrait;
    const url = new URL(/^(https?:|file:)/.test(raw) ? raw : '../' + raw, location.href);
    if (['https:', 'http:', 'file:'].includes(url.protocol)) {
      const candidate = new Image();
      candidate.onload = () => portrait.src = candidate.src;
      candidate.src = url.href;
    }
  } catch { /* The built-in avatar remains available. */ }
}
