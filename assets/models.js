const workbench = document.querySelector('[data-model-workbench]');
const tools = [...workbench.querySelectorAll('[data-model-tool]')];
const sizes = [...workbench.querySelectorAll('[data-model-size]')];
const colors = [...workbench.querySelectorAll('[data-model-color]')];
const drawingLayer = workbench.querySelector('[data-model-layer="drawing"]');
const rendersLayer = workbench.querySelector('[data-model-layer="renders"]');
const currentColor = document.querySelector('#model-current-color');
const status = document.querySelector('#model-workbench-status');
const textOption = document.querySelector('#model-text-option');
const drawingText = document.querySelector('#model-drawing-text');
const clear = document.querySelector('#model-clear');
const artboards = [...workbench.querySelectorAll('.model-artboard')];
const shapes = new Set(['frame', 'line', 'curve', 'rect', 'polygon', 'ellipse', 'rounded']);
const toolWidths = {pencil: 4, brush: 13, eraser: 25, spray: 13};
let tool = 'view';
let size = 1;
let color = '#172634';

function updatePressed(buttons, selected) {
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
}

function setColor(value) {
  color = value;
  currentColor.style.setProperty('--current-color', color);
  updatePressed(colors, colors.find(button => button.dataset.modelColor === color));
}

function hexColor(pixel) {
  return '#' + [...pixel.slice(0, 3)].map(channel => channel.toString(16).padStart(2, '0')).join('');
}

function sampleColor(context, artboard, point) {
  const x = Math.max(0, Math.min(959, Math.floor(point.x)));
  const y = Math.max(0, Math.min(959, Math.floor(point.y)));
  const ink = context.getImageData(x, y, 1, 1).data;
  if (ink[3] > 0) return hexColor(ink);
  const image = artboard.querySelector('.model-preview img');
  if (!rendersLayer.checked || !image.naturalWidth) return null;
  const sample = document.createElement('canvas');
  sample.width = sample.height = 960;
  const surface = sample.getContext('2d');
  surface.fillStyle = '#8c9ca7';
  surface.fillRect(0, 0, 960, 960);
  const scale = 960 / Math.max(image.naturalWidth, image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  surface.drawImage(image, (960 - width) / 2, (960 - height) / 2, width, height);
  return hexColor(surface.getImageData(x, y, 1, 1).data);
}

function applyShape(context, name, from, to) {
  const x = Math.min(from.x, to.x), y = Math.min(from.y, to.y);
  const width = Math.abs(to.x - from.x), height = Math.abs(to.y - from.y);
  context.beginPath();
  if (name === 'line' || name === 'curve') {
    context.moveTo(from.x, from.y);
    if (name === 'line') context.lineTo(to.x, to.y);
    else context.quadraticCurveTo(from.x + (to.x - from.x) * .8, from.y - (to.y - from.y) * .35, to.x, to.y);
  } else if (name === 'ellipse') {
    context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  } else if (name === 'polygon') {
    for (let vertex = 0; vertex < 5; vertex++) {
      const angle = -Math.PI / 2 + vertex * 2 * Math.PI / 5;
      context.lineTo(x + width / 2 + Math.cos(angle) * width / 2, y + height / 2 + Math.sin(angle) * height / 2);
    }
    context.closePath();
  } else if (name === 'rounded' && context.roundRect) {
    context.roundRect(x, y, width, height, Math.min(34, width / 2, height / 2));
  } else {
    if (name === 'frame') context.setLineDash([12, 9]);
    context.rect(x, y, width, height);
  }
  context.stroke();
}

const canvases = artboards.map(artboard => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 960;
  canvas.setAttribute('aria-hidden', 'true');
  artboard.append(canvas);
  const context = canvas.getContext('2d');
  let pointer = null;
  let start = null;
  let last = null;
  let snapshot = null;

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
    context.lineWidth = (toolWidths[tool] || 4) * size;
    context.lineCap = context.lineJoin = 'round';
    if (shapes.has(tool)) {
      if (snapshot) context.putImageData(snapshot, 0, 0);
      if (from.x !== to.x || from.y !== to.y) applyShape(context, tool, from, to);
    } else if (tool === 'spray') {
      const radius = 13 * size;
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const steps = Math.max(1, Math.ceil(distance / 8));
      for (let step = 0; step < steps; step++) {
        const centerX = from.x + (to.x - from.x) * (step + 1) / steps;
        const centerY = from.y + (to.y - from.y) * (step + 1) / steps;
        for (let dot = 0; dot < 15; dot++) {
          const angle = Math.random() * 2 * Math.PI;
          const offset = radius * Math.sqrt(Math.random());
          context.fillRect(centerX + Math.cos(angle) * offset, centerY + Math.sin(angle) * offset, 2, 2);
        }
      }
    } else {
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
    context.restore();
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0 || tool === 'view' || !drawingLayer.checked) return;
    event.preventDefault();
    const location = point(event);
    if (tool === 'zoom') {
      artboard.classList.toggle('zoomed');
      return;
    }
    if (tool === 'picker') {
      const picked = sampleColor(context, artboard, location);
      if (picked) {
        setColor(picked);
        status.textContent = `Пипетка · ${picked.toUpperCase()}`;
      }
      return;
    }
    if (tool === 'text' || tool === 'fill') {
      context.save();
      context.fillStyle = color;
      if (tool === 'text') {
        if (!drawingText.value.trim()) {
          drawingText.focus();
          context.restore();
          return;
        }
        context.font = `${24 * size}px Tahoma, Arial, sans-serif`;
        context.textBaseline = 'top';
        context.fillText(drawingText.value, location.x, location.y);
      } else {
        context.globalAlpha = .25;
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.restore();
      clear.disabled = false;
      return;
    }
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    start = last = location;
    snapshot = shapes.has(tool) ? context.getImageData(0, 0, canvas.width, canvas.height) : null;
    draw(last, last);
    clear.disabled = false;
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId || tool === 'view' || !drawingLayer.checked) return;
    const next = point(event);
    draw(shapes.has(tool) ? start : last, next);
    last = next;
  });
  function endStroke(event) {
    if (pointer !== event.pointerId) return;
    if (event.type === 'pointerup' && shapes.has(tool)) draw(start, point(event));
    pointer = null;
    start = last = snapshot = null;
  }
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('lostpointercapture', endStroke);
  return canvas;
});

function updateWorkspace() {
  const drawing = tool !== 'view' && drawingLayer.checked;
  const name = tools.find(button => button.dataset.modelTool === tool).getAttribute('aria-label');
  workbench.dataset.tool = tool;
  workbench.dataset.drawing = String(drawing);
  canvases.forEach(canvas => canvas.hidden = !drawingLayer.checked);
  artboards.forEach(artboard => {
    artboard.querySelector('.model-preview').hidden = !rendersLayer.checked;
    if (tool !== 'zoom') artboard.classList.remove('zoomed');
  });
  textOption.hidden = tool !== 'text';
  const hints = {view: 'открой рендер в полном размере', zoom: 'нажми по рендеру для увеличения', picker: 'выбери цвет с рендера', text: 'введи надпись и нажми по рендеру', fill: 'нажми для полупрозрачной заливки'};
  status.textContent = `${name} · ${tool !== 'view' && !drawing ? 'включи слой «Рисунок»' : hints[tool] || 'рисуй поверх рендера'}`;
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
colors.forEach(button => button.addEventListener('click', () => setColor(button.dataset.modelColor)));

drawingLayer.addEventListener('change', updateWorkspace);
rendersLayer.addEventListener('change', updateWorkspace);
clear.addEventListener('click', () => {
  canvases.forEach(canvas => canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height));
  clear.disabled = true;
});
[...tools, ...sizes, ...colors, drawingLayer, rendersLayer].forEach(control => control.disabled = false);
updateWorkspace();
