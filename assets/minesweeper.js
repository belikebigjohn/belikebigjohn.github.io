import { Minesweeper, MODES } from './minesweeper-engine.mjs';

const $ = selector => document.querySelector(selector);
const grid = $('#mine-grid'), mode = $('#mine-mode'), status = $('#mine-status');
const svg = name => name === 'flag' ? '<svg class="icon mine-flag" aria-hidden="true" viewBox="0 0 24 24"><path fill="#30352c" d="M5 2h3v20H5z"/><path fill="currentColor" d="M8 3h12v10H8z"/></svg>' : `<svg class="icon" aria-hidden="true"><use href="../assets/icons/sprite.svg#i-${name}"></use></svg>`;
let game, flagMode = false, focusIndex = 0, longPress = null, suppressClick = null;
let priorStatus = '', lastSeconds = -1;
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let revealOrigin=0;

function displayTime(seconds) {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}
function timer() {
  if (!game || lastSeconds === game.elapsed) return;
  lastSeconds = game.elapsed;
  $('#mine-time').textContent = displayTime(lastSeconds);
}
function start() {
  clearLongPress();
  game = new Minesweeper(mode.value);
  focusIndex = 0; suppressClick = null; priorStatus = ''; lastSeconds = -1;
  grid.replaceChildren();
  grid.style.setProperty('--cols', game.cols);
  grid.setAttribute('aria-rowcount', game.rows);
  grid.setAttribute('aria-colcount', game.cols);
  grid.dataset.mode = game.mode;
  grid.setAttribute('aria-label', `Сапёр, ${game.label}, ${game.cols} на ${game.rows}, ${game.mines} мин`);
  for (let y = 0; y < game.rows; y++) {
    const row = document.createElement('div'); row.className = 'mine-row'; row.setAttribute('role', 'row');
    for (let x = 0; x < game.cols; x++) {
      const cell = document.createElement('button');
      cell.type = 'button'; cell.className = 'mine-cell'; cell.dataset.index = y * game.cols + x;
      cell.setAttribute('role', 'gridcell'); cell.setAttribute('aria-rowindex', y + 1); cell.setAttribute('aria-colindex', x + 1);
      row.append(cell);
    }
    grid.append(row);
  }
  $('#mine-dimensions').textContent = `${game.cols} × ${game.rows} / ${game.mines} мин`;
  $('#mine-scroll').scrollLeft = 0;
  render(); timer();
}
function render() {
  const finished = game.status === 'lost' || game.status === 'won';
  [...grid.querySelectorAll('.mine-cell')].forEach((el, i) => {
    const wasOpen=el.classList.contains('revealed');
    const c = game.cells[i], mineVisible = c.mine && finished;
    const wrong = finished && c.flag && !c.mine;
    const marker = mineVisible ? (game.status === 'won' ? 'flag' : 'mine') : c.flag ? 'flag' : null;
    el.className = 'mine-cell' + (c.open ? ' revealed' : '') + (mineVisible ? ' exposed' : '') + (wrong ? ' wrong-flag' : '') + (i === game.exploded ? ' exploded' : '');
    if(c.open&&!wasOpen&&!motionPreference.matches&&!document.documentElement.classList.contains('motion-off')){
      const distance=Math.max(Math.abs(i%game.cols-revealOrigin%game.cols),Math.abs(Math.floor(i/game.cols)-Math.floor(revealOrigin/game.cols)));
      el.classList.add('just-revealed');el.style.setProperty('--reveal-delay',Math.min(120,distance*12)+'ms');
    }
    el.dataset.value = c.open ? c.value : '';
    const html = marker ? svg(marker) : c.open && c.value ? String(c.value) : '';
    if (el.innerHTML !== html) el.innerHTML = html;
    const state = mineVisible ? (game.status === 'won' ? 'Мина, отмечена' : 'Мина') : wrong ? 'Ошибочный флажок' : c.flag ? 'Флажок' : c.open ? c.value ? `${c.value} мин рядом` : 'Пусто' : 'Закрыто';
    el.setAttribute('aria-label', `Строка ${Math.floor(i / game.cols) + 1}, столбец ${i % game.cols + 1}. ${state}`);
    el.setAttribute('aria-disabled', String(finished));
    el.tabIndex = i === focusIndex ? 0 : -1;
  });
  $('#mine-left').textContent = String(game.mines - game.flags).padStart(3, '0');
  $('#mine-download').disabled = game.status !== 'won';
  if (game.status !== priorStatus) {
    status.textContent = game.status === 'ready' ? 'Первый ход всегда безопасный' : game.status === 'playing' ? 'Игра идёт. Ищи пустые клетки, отмечай мины' : game.status === 'won' ? `Поле пройдено за ${displayTime(game.elapsed)}. Можно сохранить результат` : 'Попалась мина. Ещё одну?';
    $('#mine-restart').innerHTML = svg(game.status === 'won' ? 'check' : game.status === 'lost' ? 'mine' : 'layout') + '<span>Заново</span>';
    $('#mine-game').dataset.state = game.status;
    priorStatus = game.status;
  }
  timer();
}
function act(index, flag = false) {
  focusIndex = index; revealOrigin=index;
  if (flag) game.flag(index);
  else if (game.cells[index]?.open) game.chord(index);
  else game.reveal(index);
  render();
}
function cellOf(event) { return event.target.closest('.mine-cell'); }
function clearLongPress() { if (longPress) clearTimeout(longPress.timer); longPress = null; }
grid.addEventListener('click', event => {
  const el = cellOf(event); if (!el) return;
  const i = Number(el.dataset.index);
  if (suppressClick && suppressClick.index === i && Date.now() - suppressClick.time < 1000) { suppressClick = null; return; }
  act(i, flagMode);
});
grid.addEventListener('contextmenu', event => {
  const el = cellOf(event); if (!el) return; event.preventDefault();
  const i = Number(el.dataset.index);
  if (suppressClick && suppressClick.index === i && Date.now() - suppressClick.time < 1000) return;
  clearLongPress(); act(i, true);
});
grid.addEventListener('pointerdown', event => {
  const el = cellOf(event); if (!el || event.pointerType !== 'touch') return;
  clearLongPress();
  const i = Number(el.dataset.index);
  longPress = { x: event.clientX, y: event.clientY, timer: setTimeout(() => {
    act(i, true); suppressClick = { index: i, time: Date.now() }; longPress = null;
    if (navigator.vibrate) navigator.vibrate(15);
  }, 480) };
});
grid.addEventListener('pointermove', event => {
  if (longPress && Math.hypot(event.clientX - longPress.x, event.clientY - longPress.y) > 8) clearLongPress();
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(name => grid.addEventListener(name, clearLongPress));
grid.addEventListener('focusin', event => {
  const el = cellOf(event); if (!el) return;
  focusIndex = Number(el.dataset.index);
  grid.querySelectorAll('.mine-cell').forEach(cell => cell.tabIndex = cell === el ? 0 : -1);
});
grid.addEventListener('keydown', event => {
  const el = cellOf(event); if (!el) return;
  let i = Number(el.dataset.index), x = i % game.cols, y = Math.floor(i / game.cols);
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    if (event.key === 'ArrowLeft') x = Math.max(0, x - 1);
    if (event.key === 'ArrowRight') x = Math.min(game.cols - 1, x + 1);
    if (event.key === 'ArrowUp') y = Math.max(0, y - 1);
    if (event.key === 'ArrowDown') y = Math.min(game.rows - 1, y + 1);
    if (event.key === 'Home') { x = 0; if (event.ctrlKey) y = 0; }
    if (event.key === 'End') { x = game.cols - 1; if (event.ctrlKey) y = game.rows - 1; }
    grid.querySelector(`[data-index="${y * game.cols + x}"]`).focus();
  } else if (['f', 'F', 'а', 'А'].includes(event.key)) { event.preventDefault(); act(i, true); }
});
$('#mine-flag-mode').addEventListener('click', () => {
  flagMode = !flagMode;
  $('#mine-flag-mode').setAttribute('aria-pressed', String(flagMode));
  $('#mine-flag-label').textContent = flagMode ? 'Ставить флажки' : 'Открывать клетки';
});
$('#mine-restart').addEventListener('click', start);
mode.addEventListener('change', start);

function mineIcon(ctx, x, y, size, color) {
  const u = size / 12; ctx.fillStyle = color;
  for (const [a, b, w, h] of [[3, 3, 6, 6], [5, 0, 2, 12], [0, 5, 12, 2], [1, 1, 2, 2], [9, 1, 2, 2], [1, 9, 2, 2], [9, 9, 2, 2]]) ctx.fillRect(x + a * u, y + b * u, w * u, h * u);
  ctx.fillStyle = '#fff'; ctx.fillRect(x + 4 * u, y + 4 * u, 2 * u, 2 * u);
}
async function exportWin() {
  if (game.status !== 'won') return;
  await document.fonts.load('16px "Ivan Pixel"');
  if (game.status !== 'won') return;
  const cell = 28, width = Math.max(540, game.cols * cell + 64), height = game.rows * cell + 210;
  const canvas = document.createElement('canvas'); canvas.width = width * 2; canvas.height = height * 2;
  const ctx = canvas.getContext('2d'); ctx.scale(2, 2); ctx.imageSmoothingEnabled=false;
  ctx.fillStyle = '#efefe7'; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#244ce7'; ctx.fillRect(0, 0, width, 43);
  mineIcon(ctx, 22, 10, 24, '#fff');
  ctx.fillStyle = '#fff'; ctx.font = '32px "Ivan Pixel", monospace'; ctx.fillText('Сапёр / поле пройдено', 55, 32);
  ctx.fillStyle = '#172634'; ctx.font = '32px "Ivan Pixel", monospace'; ctx.fillText(game.label, 32, 85);
  ctx.font = '16px "Ivan Pixel", monospace'; ctx.fillText(`${game.cols} × ${game.rows} / ${game.mines} мин / ${displayTime(game.elapsed)}`, 32, 114);
  const left = Math.floor((width - game.cols * cell) / 2), top = 140;
  const colors = ['#172634', '#174cc7', '#206d2b', '#c3292a', '#412d8a', '#8e3924', '#19676e', '#172634', '#5a5a5a'];
  game.cells.forEach((c, i) => {
    const x = left + (i % game.cols) * cell, y = top + Math.floor(i / game.cols) * cell;
    ctx.fillStyle = c.mine ? '#d9e8b6' : '#f8f8f1'; ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = '#a4aaa0'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, cell - 1, cell - 1);
    if(c.mine){ctx.fillStyle='#30352c';ctx.fillRect(x+8,y+5,2,18);ctx.fillStyle='#d32624';ctx.fillRect(x+10,y+5,11,9)}
    else if (c.value) { ctx.fillStyle = colors[c.value]; ctx.font = '16px "Ivan Pixel", monospace'; ctx.textAlign = 'center'; ctx.fillText(c.value, x + cell / 2, y + 21); }
  });
  ctx.textAlign = 'left'; ctx.fillStyle = '#33485d'; ctx.font = '16px "Ivan Pixel", monospace'; ctx.fillText('belikebigjohn.github.io', 32, height - 23);
  canvas.toBlob(blob => {
    if (!blob) { status.textContent = 'Не удалось сохранить картинку. Попробуй ещё раз'; return; }
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `minesweeper-${game.mode}-${game.elapsed}s.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  }, 'image/png');
}
$('#mine-download').addEventListener('click', exportWin);
grid.addEventListener('animationend',e=>{if(e.animationName==='reveal-cell')e.target.classList.remove('just-revealed')});
start(); setInterval(timer, 250);
