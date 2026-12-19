const workbench = document.querySelector('[data-model-workbench]');
const tools = [...workbench.querySelectorAll('[data-model-tool]')];
const sizes = [...workbench.querySelectorAll('[data-model-size]')];
const colors = [...workbench.querySelectorAll('[data-model-color]')];
const drawingLayer = workbench.querySelector('[data-model-layer="drawing"]');
const rendersLayer = workbench.querySelector('[data-model-layer="renders"]');
const currentColor = document.querySelector('#model-current-color');
const status = document.querySelector('#model-workbench-status');
const clear = document.querySelector('#model-clear');
const artboards = [...workbench.querySelectorAll('.model-artboard')];

let tool = 'view';
let size = 1;
let color = '#172634';
const toolNames = {view: 'Выбор', pencil: 'Карандаш', brush: 'Кисть', eraser: 'Ластик'};
const toolWidths = {pencil: 4, brush: 13, eraser: 25};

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

  function line(from, to) {
    context.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    context.strokeStyle = context.fillStyle = color;
    context.lineWidth = toolWidths[tool] * size;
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
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0 || tool === 'view' || !drawingLayer.checked) return;
    event.preventDefault();
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    last = point(event);
    line(last, last);
    clear.disabled = false;
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    if (tool === 'view' || !drawingLayer.checked) return;
    const next = point(event);
    line(last, next);
    last = next;
  });
  function endStroke(event) {
    if (pointer !== event.pointerId) return;
    pointer = null;
    last = null;
  }
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('lostpointercapture', endStroke);
  return canvas;
});

function updateWorkspace() {
  const drawing = tool !== 'view' && drawingLayer.checked;
  workbench.dataset.tool = tool;
  workbench.dataset.drawing = String(drawing);
  canvases.forEach(canvas => canvas.hidden = !drawingLayer.checked);
  artboards.forEach(artboard => artboard.querySelector('.model-preview').hidden = !rendersLayer.checked);
  status.textContent = tool === 'view'
    ? 'Выбор · открой рендер в полном размере'
    : drawing ? `${toolNames[tool]} · рисуй поверх рендера` : `${toolNames[tool]} · включи слой «Рисунок»`;
}

tools.forEach(button => button.addEventListener('click', () => {
  tool = button.dataset.modelTool;
  if (tool !== 'view') drawingLayer.checked = true;
  updatePressed(tools, button);
  updateWorkspace();
}));
sizes.forEach(button => button.addEventListener('click', () => {
  size = Number(button.dataset.modelSize);
  updatePressed(sizes, button);
}));
colors.forEach(button => button.addEventListener('click', () => {
  color = button.dataset.modelColor;
  currentColor.style.setProperty('--current-color', color);
  updatePressed(colors, button);
}));

drawingLayer.addEventListener('change', updateWorkspace);
rendersLayer.addEventListener('change', updateWorkspace);
clear.addEventListener('click', () => {
  canvases.forEach(canvas => canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height));
  clear.disabled = true;
});
[...tools, ...sizes, ...colors, drawingLayer, rendersLayer].forEach(control => control.disabled = false);
updateWorkspace();
