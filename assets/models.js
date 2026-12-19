const workbench = document.querySelector('[data-model-workbench]');
const tools = [...workbench.querySelectorAll('[data-model-tool]')];
const colors = [...workbench.querySelectorAll('[data-model-color]')];
const status = document.querySelector('#model-workbench-status');
const clear = document.querySelector('#model-clear');
const artboards = [...workbench.querySelectorAll('.model-artboard')];
const toolWidths = {pencil: 1.5, brush: 4, eraser: 9};
let tool = 'view';
let color = colors[0].dataset.modelColor;

function updatePressed(buttons, selected) {
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
}

const canvases = artboards.map(artboard => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 960;
  canvas.setAttribute('aria-hidden', 'true');
  artboard.append(canvas);
  const context = canvas.getContext('2d');
  let pointer = null;
  let last = null;

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height
    };
  }

  function draw(from, to) {
    context.save();
    context.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    context.strokeStyle = context.fillStyle = color;
    context.lineWidth = toolWidths[tool] * canvas.width / canvas.clientWidth;
    context.lineCap = context.lineJoin = 'round';
    context.beginPath();
    if (from.x === to.x && from.y === to.y) {
      context.arc(to.x, to.y, context.lineWidth / 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.stroke();
    }
    context.restore();
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0 || tool === 'view') return;
    event.preventDefault();
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    last = point(event);
    draw(last, last);
    clear.disabled = false;
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId || tool === 'view') return;
    const next = point(event);
    draw(last, next);
    last = next;
  });
  function endStroke(event) {
    if (pointer !== event.pointerId) return;
    if (event.type === 'pointerup' && tool !== 'view') draw(last, point(event));
    pointer = null;
    last = null;
  }
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('lostpointercapture', endStroke);
  return canvas;
});

function updateWorkspace() {
  const name = tools.find(button => button.dataset.modelTool === tool).getAttribute('aria-label');
  workbench.dataset.tool = tool;
  workbench.dataset.drawing = String(tool !== 'view');
  status.textContent = tool === 'view'
    ? 'Выбор · открой рендер в полном размере'
    : `${name} · рисуй поверх рендера`;
}

tools.forEach(button => button.addEventListener('click', () => {
  tool = button.dataset.modelTool;
  updatePressed(tools, button);
  updateWorkspace();
}));
colors.forEach(button => button.addEventListener('click', () => {
  color = button.dataset.modelColor;
  updatePressed(colors, button);
}));
clear.addEventListener('click', () => {
  canvases.forEach(canvas => canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height));
  clear.disabled = true;
});
[...tools, ...colors].forEach(control => control.disabled = false);
updateWorkspace();
