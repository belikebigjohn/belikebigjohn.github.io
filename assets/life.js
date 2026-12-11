import {nextGeneration,patternWorld} from './life-engine.mjs?v=65bca6add5240a6d';

const $=s=>document.querySelector(s),canvas=$('#life-canvas'),ctx=canvas.getContext('2d');
const COLS=40,ROWS=28,SIZE=20,root=document.documentElement;
let cells=patternWorld('pulsar',COLS,ROWS),seed=cells.slice(),generation=0,running=false,raf=0,previous=0,elapsed=0,brush=1,stroke=null,cursor={x:20,y:14},focused=false;
const labels={pulsar:'Пульсар',glider:'Планер',blinker:'Мигалка',colony:'Колония'};
canvas.width=COLS*SIZE;canvas.height=ROWS*SIZE;
function status(text){$('#life-status').textContent=text}
function population(){return cells.reduce((sum,value)=>sum+value,0)}
function draw(){
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#13292e';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#29454a';ctx.lineWidth=1;ctx.beginPath();
 for(let x=0;x<=COLS;x++){const px=Math.round(x*canvas.width/COLS)+.5;ctx.moveTo(px,0);ctx.lineTo(px,canvas.height)}
 for(let y=0;y<=ROWS;y++){const py=Math.round(y*canvas.height/ROWS)+.5;ctx.moveTo(0,py);ctx.lineTo(canvas.width,py)}ctx.stroke();
 ctx.setTransform(canvas.width/(COLS*SIZE),0,0,canvas.height/(ROWS*SIZE),0,0);
 for(let i=0;i<cells.length;i++)if(cells[i]){const x=i%COLS*SIZE,y=Math.floor(i/COLS)*SIZE;ctx.fillStyle='#b9e77d';ctx.fillRect(x+2,y+2,SIZE-3,SIZE-3);ctx.fillStyle='#d9f4b7';ctx.fillRect(x+3,y+3,SIZE-6,3)}
 if(focused){ctx.strokeStyle='#f6b3cd';ctx.lineWidth=2;ctx.strokeRect(cursor.x*SIZE+2,cursor.y*SIZE+2,SIZE-4,SIZE-4)}
 $('#life-generation').textContent=String(generation);$('#life-population').textContent=String(population());
}
function sync(){
 $('#life-play').textContent=running?'Пауза':'Пуск';$('#life-play').setAttribute('aria-pressed',String(running));$('#life-play').disabled=root.classList.contains('motion-off');
 $('#life-step').disabled=running;$('#life-speed-value').textContent=$('#life-speed').value+' / с';
}
function stop(message){running=false;if(raf)cancelAnimationFrame(raf);raf=0;previous=0;elapsed=0;sync();if(message)status(message)}
function step(){
 const next=nextGeneration(cells,COLS,ROWS),stable=next.every((value,i)=>value===cells[i]);cells=next;generation++;draw();
 if(running&&(!population()||stable))stop(!population()?'Клеток не осталось, попробуй другой узор':'Узор замер, клетки больше не меняются');
}
function frame(stamp){
 raf=0;if(!running)return;if(previous)elapsed+=Math.min(stamp-previous,250);previous=stamp;
 const delay=1000/Number($('#life-speed').value);if(elapsed>=delay){elapsed%=delay;step()}
 if(running)raf=requestAnimationFrame(frame);
}
$('#life-play').addEventListener('click',()=>{
 if(running){stop('Пауза, можно поменять клетки');return}
 if(!population()){status('Сначала нарисуй клетки или выбери готовый узор');return}
 if(root.classList.contains('motion-off'))return;
 running=true;previous=0;elapsed=0;sync();status('Мир живёт');raf=requestAnimationFrame(frame);
});
$('#life-step').addEventListener('click',()=>{step();status('Одно поколение вперёд')});
$('#life-speed').addEventListener('input',sync);
function clearPreset(){document.querySelectorAll('[data-life-pattern]').forEach(button=>button.setAttribute('aria-pressed','false'))}
document.querySelectorAll('[data-life-pattern]').forEach(button=>button.addEventListener('click',()=>{
 stop();cells=patternWorld(button.dataset.lifePattern,COLS,ROWS);seed=cells.slice();generation=0;clearPreset();button.setAttribute('aria-pressed','true');draw();status(labels[button.dataset.lifePattern]+': нажми «Пуск» или «Один шаг»');
}));
$('#life-random').addEventListener('click',()=>{stop();cells=Uint8Array.from({length:COLS*ROWS},()=>Math.random()<.24?1:0);seed=cells.slice();generation=0;clearPreset();draw();status('Случайный мир готов')});
$('#life-clear').addEventListener('click',()=>{stop();cells=new Uint8Array(COLS*ROWS);generation=0;clearPreset();draw();status('Чистый лист, рисуй свой узор')});
$('#life-reset').addEventListener('click',()=>{stop();cells=seed.slice();generation=0;clearPreset();draw();status('Вернул начальный узор')});
document.querySelectorAll('[data-life-brush]').forEach(button=>button.addEventListener('click',()=>{brush=Number(button.dataset.lifeBrush);document.querySelectorAll('[data-life-brush]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))}));
function point(event){const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(COLS-1,Math.floor((event.clientX-r.left)/r.width*COLS))),y:Math.max(0,Math.min(ROWS-1,Math.floor((event.clientY-r.top)/r.height*ROWS)))}}
function mark(p){cells[p.y*COLS+p.x]=brush;cursor=p}
function line(a,b){let x=a.x,y=a.y,dx=Math.abs(b.x-x),sx=x<b.x?1:-1,dy=-Math.abs(b.y-y),sy=y<b.y?1:-1,error=dx+dy;while(true){mark({x,y});if(x===b.x&&y===b.y)break;const e2=2*error;if(e2>=dy){error+=dy;x+=sx}if(e2<=dx){error+=dx;y+=sy}}}
function cellStatus(){const text='Столбец '+(cursor.x+1)+', строка '+(cursor.y+1)+', '+(cells[cursor.y*COLS+cursor.x]?'живая клетка':'пусто');$('#life-cell-status').textContent=text}
canvas.addEventListener('pointerdown',event=>{if(event.button!==0||stroke)return;stop();generation=0;clearPreset();const p=point(event);stroke={id:event.pointerId,last:p};canvas.setPointerCapture(event.pointerId);mark(p);draw();cellStatus();status('Рисуешь свой узор')});
canvas.addEventListener('pointermove',event=>{if(!stroke||stroke.id!==event.pointerId)return;const p=point(event);line(stroke.last,p);stroke.last=p;draw()});
function endStroke(event){if(!stroke||stroke.id!==event.pointerId)return;stroke=null;seed=cells.slice();cellStatus()}
canvas.addEventListener('pointerup',endStroke);canvas.addEventListener('pointercancel',endStroke);canvas.addEventListener('lostpointercapture',endStroke);
canvas.addEventListener('focus',()=>{focused=true;draw();cellStatus()});canvas.addEventListener('blur',()=>{focused=false;draw()});
canvas.addEventListener('keydown',event=>{
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();const d=event.shiftKey?5:1;cursor.x=Math.max(0,Math.min(COLS-1,cursor.x+(event.key==='ArrowRight'?d:event.key==='ArrowLeft'?-d:0)));cursor.y=Math.max(0,Math.min(ROWS-1,cursor.y+(event.key==='ArrowDown'?d:event.key==='ArrowUp'?-d:0)));draw();cellStatus()}
 if(['Enter',' ','Delete','Backspace'].includes(event.key)){event.preventDefault();stop();generation=0;clearPreset();const index=cursor.y*COLS+cursor.x;cells[index]=['Delete','Backspace'].includes(event.key)?0:cells[index]?0:1;seed=cells.slice();draw();cellStatus();status('Начальный узор изменён')}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop('Пауза')});
new MutationObserver(()=>{if(document.body.classList.contains('window-hidden')&&running)stop('Пауза')}).observe(document.body,{attributes:true,attributeFilter:['class']});
new MutationObserver(()=>{if(root.classList.contains('motion-off'))stop('Движение отключено, можно менять мир кнопкой «Один шаг»');else sync()}).observe(root,{attributes:true,attributeFilter:['class']});
new ResizeObserver(()=>{const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);if(!r.width||!r.height)return;canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);draw()}).observe(canvas);
draw();sync();status('Пульсар: попробуй «Один шаг», а потом «Пуск»');
