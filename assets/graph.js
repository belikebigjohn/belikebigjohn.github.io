import {compileExpression} from './math-expression.mjs?v=27c53618057e7f15';

const $=s=>document.querySelector(s),canvas=$('#graph-canvas'),ctx=canvas.getContext('2d');
const card=canvas.closest('.story-card'),root=document.documentElement;
const formula=$('#graph-formula'),presetButtons=[...document.querySelectorAll('[data-graph-preset]')],play=$('#graph-play'),error=$('#graph-error');
const amplitude=$('#graph-amplitude'),frequency=$('#graph-frequency');
const presets={waves:'sin(x + t) + sin(3*x - t)/3',standing:'2*sin(x)*cos(t)',ripple:'sin(x^2/3 - t)'};
let evaluate=compileExpression(formula.value),appliedFormula=formula.value;
const uiFont=getComputedStyle(canvas).fontFamily;
let time=0,running=true,visible=false,raf=0,previous=0,width=0,height=0,pointer=null;

function valueAt(x){return Number(amplitude.value)*evaluate(x*Number(frequency.value),time)}
function draw(){
 if(!width||!height)return;
 const w=width,h=height,scale=Math.min(w/14,h/6),cx=w/2,cy=h/2;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#15282e';ctx.fillRect(0,0,w,h);
 ctx.lineWidth=1;ctx.strokeStyle='#294047';ctx.beginPath();
 for(let x=cx%scale;x<w;x+=scale){ctx.moveTo(x,0);ctx.lineTo(x,h)}
 for(let y=cy%scale;y<h;y+=scale){ctx.moveTo(0,y);ctx.lineTo(w,y)}ctx.stroke();
 ctx.strokeStyle='#62767b';ctx.beginPath();ctx.moveTo(0,cy);ctx.lineTo(w,cy);ctx.moveTo(cx,0);ctx.lineTo(cx,h);ctx.stroke();
 ctx.fillStyle='#a1b9bd';ctx.font='12px '+uiFont;ctx.textBaseline='top';
 for(const x of [-6,-3,3,6])if(cx+x*scale>12&&cx+x*scale<w-30)ctx.fillText(String(x),cx+x*scale+3,cy+5);
 for(const y of [-2,2])if(cy-y*scale>8&&cy-y*scale<h-15)ctx.fillText(String(y),cx+5,cy-y*scale+3);
 ctx.fillText('x',w-14,cy+5);ctx.fillText('y',cx+5,7);
 ctx.beginPath();let last=null,points=0;
 for(let px=0;px<=w;px+=.75){const y=valueAt((px-cx)/scale),py=cy-y*scale;
  if(!Number.isFinite(py)||Math.abs(py-cy)>h*2){last=null;continue}
  if(last===null||Math.abs(py-last)>h*.55)ctx.moveTo(px,py);else ctx.lineTo(px,py);last=py;points++;
 }
 ctx.strokeStyle='#83e5d4';ctx.lineWidth=2;ctx.lineJoin='round';ctx.shadowColor='#65d9c6';ctx.shadowBlur=8;ctx.stroke();ctx.shadowBlur=0;
 if(pointer!==null){
  const x=(pointer-cx)/scale,y=valueAt(x),py=cy-y*scale;
  ctx.strokeStyle='#f6a4c480';ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(pointer,0);ctx.lineTo(pointer,h);ctx.stroke();ctx.setLineDash([]);
  if(Number.isFinite(py)&&py>=0&&py<=h){ctx.fillStyle='#f6a4c4';ctx.beginPath();ctx.arc(pointer,py,4,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#15282ee8';ctx.fillRect(8,8,Math.min(w-16,210),22);ctx.fillStyle='#f8d7e4';
  ctx.fillText('x '+x.toFixed(2)+'   y '+(Number.isFinite(y)?y.toFixed(2):'не определён'),13,14);
 }
 if(!formula.hasAttribute('aria-invalid')){error.hidden=points>0;error.textContent=points?'':'В этом диапазоне нет значений'}
 $('#graph-time').textContent='t = '+time.toFixed(1);
}
function resize(){
 const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;
 if(!width||!height)return;
 const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw();
}
function allowed(){return running&&visible&&!document.hidden&&!card.inert&&!document.body.matches('.closed,.minimized')&&!root.classList.contains('motion-off')}
function frame(stamp){raf=0;if(!allowed()){previous=0;return}if(previous)time+=Math.min((stamp-previous)/1000,.05);previous=stamp;draw();raf=requestAnimationFrame(frame)}
function sync(){
 const reduced=root.classList.contains('motion-off');play.disabled=reduced;play.textContent=!reduced&&running?'Пауза':'Пуск';play.setAttribute('aria-label',reduced?'Анимация отключена':running?'Приостановить график':'Запустить график');play.setAttribute('aria-pressed',String(!running));play.title=reduced?'Движение отключено в настройках':'';
 if(allowed()){if(!raf)raf=requestAnimationFrame(frame)}else{if(raf)cancelAnimationFrame(raf);raf=0;previous=0}
 draw();
}
function applyFormula(){
 try{const next=compileExpression(formula.value);evaluate=next;appliedFormula=formula.value;formula.removeAttribute('aria-invalid');error.hidden=true;error.textContent='';draw()}
 catch(e){formula.setAttribute('aria-invalid','true');error.textContent=e.message;error.hidden=false}
}
formula.addEventListener('input',()=>{presetButtons.forEach(b=>b.setAttribute('aria-pressed','false'));applyFormula()});
presetButtons.forEach(button=>button.addEventListener('click',()=>{presetButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));formula.value=presets[button.dataset.graphPreset];time=0;pointer=null;applyFormula()}));
for(const input of [amplitude,frequency])input.addEventListener('input',()=>{$('#'+input.id+'-value').textContent=String(Number(input.value));draw()});
play.addEventListener('click',()=>{running=!running;sync()});
canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();pointer=Math.max(0,Math.min(width,e.clientX-r.left));draw()});canvas.addEventListener('pointerleave',()=>{pointer=null;draw()});
$('#graph-save').addEventListener('click',()=>{
 const png=document.createElement('canvas'),dpr=canvas.width/width,c=png.getContext('2d');c.font='12px '+uiFont;
 const lines=[];let line='';for(const letter of 'y = '+appliedFormula){if(c.measureText(line+letter).width>width-24){lines.push(line);line=''}line+=letter}lines.push(line);
 png.width=canvas.width;png.height=canvas.height+Math.ceil((42+lines.length*15)*dpr);
 c.fillStyle='#15282e';c.fillRect(0,0,png.width,png.height);c.drawImage(canvas,0,0);c.scale(dpr,dpr);c.fillStyle='#d9eeee';c.font='12px '+uiFont;lines.forEach((text,row)=>c.fillText(text,12,height+18+row*15));
 c.fillStyle='#a1b9bd';c.fillText('A='+amplitude.value+'  k='+frequency.value+'  t='+time.toFixed(1),12,png.height/dpr-26);
 c.font='11px '+uiFont;c.fillStyle='#8ca4a9';c.textAlign='right';c.fillText('ivan.page',width-12,png.height/dpr-10);
 const a=document.createElement('a');a.download='ivan-graph.png';a.href=png.toDataURL();a.click();
});
new ResizeObserver(resize).observe(canvas.parentElement);
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{threshold:.05}).observe(canvas);
new MutationObserver(sync).observe(card,{attributes:true,attributeFilter:['inert','aria-hidden']});
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',sync);resize();sync();
