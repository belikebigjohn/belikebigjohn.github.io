// Local collage desk: files are decoded in memory and never sent to a server
const $=s=>document.querySelector(s),dialog=$('#collage-editor'),preview=$('#collage-preview'),canvas=$('#collage-canvas');
const W=800,H=600,MAX_PHOTOS=6,MAX_ITEMS=18;
const colours={cream:'#f2e8d4',pink:'#f3dbe5',blue:'#dceaf0'};
const stickerNames={star:'Звезда',heart:'Сердце',flower:'Ромашка',smile:'Смайлик',bolt:'Молния',david:'Звезда Давида',sigma:'Сигма',tape:'Скотч'};
let state={background:'cream',items:[]},selected=null,sequence=0,history=[],busy=false,drag=null,sliderDraft=null,opener=null,pageScroll=0;
const snapshot=()=>({background:state.background,items:state.items.map(item=>({...item}))});
function remember(before=snapshot()){history.push(before);if(history.length>30)history.shift()}
const chosen=()=>state.items.find(item=>item.id===selected);
function announce(message){$('#collage-status').textContent=message}
function fit(item){
 const radians=item.angle*Math.PI/180,c=Math.abs(Math.cos(radians)),s=Math.abs(Math.sin(radians));
 item.scale=Math.min(item.scale,(W-16)/(item.w*c+item.h*s),(H-16)/(item.w*s+item.h*c));
 const hx=(item.w*c+item.h*s)*item.scale/2,hy=(item.w*s+item.h*c)*item.scale/2;
 item.x=Math.max(hx+8,Math.min(W-hx-8,item.x));item.y=Math.max(hy+8,Math.min(H-hy-8,item.y));
}
function sticker(c,kind){
 c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#263842';
 if(kind==='heart'){
  const rows=['01100110','11111111','11111111','01111110','00111100','00011000'];c.fillStyle='#ed6d91';
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')c.fillRect(10+x*10,20+y*10,10,10)}));
 }else if(kind==='star'){
  c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?20:44,x=50+Math.cos(a)*r,y=50+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();c.fillStyle='#f9d965';c.fill();c.stroke();
 }else if(kind==='flower'){
  for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.ellipse(50+Math.cos(a)*26,50+Math.sin(a)*26,17,11,a,0,Math.PI*2);c.fillStyle='#fffdf3';c.fill();c.stroke()}
  c.beginPath();c.arc(50,50,17,0,Math.PI*2);c.fillStyle='#f4cc4b';c.fill();c.stroke();
 }else if(kind==='smile'){
  c.beginPath();c.arc(50,50,43,0,Math.PI*2);c.fillStyle='#f7d86b';c.fill();c.stroke();c.fillStyle='#263842';c.fillRect(33,34,7,10);c.fillRect(61,34,7,10);c.beginPath();c.arc(50,48,23,.18*Math.PI,.82*Math.PI);c.stroke();
 }else if(kind==='bolt'){
  c.beginPath();c.moveTo(55,5);c.lineTo(22,54);c.lineTo(45,54);c.lineTo(36,95);c.lineTo(80,39);c.lineTo(56,39);c.lineTo(65,5);c.closePath();c.fillStyle='#f9d965';c.fill();c.stroke();
 }else if(kind==='david'){
  c.strokeStyle='#315faf';c.lineWidth=7;c.fillStyle='#e7efff';
  for(const flip of [false,true]){c.beginPath();c.moveTo(50,flip?93:7);c.lineTo(12,flip?28:72);c.lineTo(88,flip?28:72);c.closePath();c.fill();c.stroke()}
  // Redraw both outlines so both triangles remain visible at their crossing
  for(const flip of [false,true]){c.beginPath();c.moveTo(50,flip?93:7);c.lineTo(12,flip?28:72);c.lineTo(88,flip?28:72);c.closePath();c.stroke()}
 }else if(kind==='sigma'){
  c.beginPath();c.moveTo(78,15);c.lineTo(22,15);c.lineTo(48,50);c.lineTo(22,85);c.lineTo(78,85);c.lineTo(78,70);c.lineTo(47,70);c.lineTo(62,50);c.lineTo(47,30);c.lineTo(78,30);c.closePath();c.fillStyle='#cca6dc';c.fill();c.stroke();
 }else{
  c.beginPath();c.moveTo(4,28);c.lineTo(95,25);c.lineTo(91,37);c.lineTo(96,49);c.lineTo(91,64);c.lineTo(5,70);c.lineTo(9,57);c.lineTo(4,43);c.closePath();c.fillStyle='#e7b5c8';c.fill();c.strokeStyle='#ab8196';c.lineWidth=2;c.stroke();c.strokeStyle='#ffffff65';for(let x=14;x<90;x+=12){c.beginPath();c.moveTo(x,30);c.lineTo(x-3,64);c.stroke()}
 }
}
function drawScene(c,selection=false){
 c.fillStyle=colours[state.background];c.fillRect(0,0,W,H);
 // Fine notebook dots stay in the exported artwork
 c.fillStyle='#26384213';for(let x=20;x<W;x+=24)for(let y=20;y<H;y+=24)c.fillRect(x,y,1.5,1.5);
 for(const item of state.items){
  c.save();c.translate(item.x,item.y);c.rotate(item.angle*Math.PI/180);c.scale(item.scale,item.scale);c.translate(-item.w/2,-item.h/2);
  c.shadowColor='#17263430';c.shadowBlur=10;c.shadowOffsetY=5;
  if(item.kind==='photo'){
   c.fillStyle='#fffdf6';c.fillRect(0,0,item.w,item.h);c.shadowColor='transparent';
   const roomW=item.w-16,roomH=item.h-34,scale=Math.min(roomW/item.image.width,roomH/item.image.height),w=item.image.width*scale,h=item.image.height*scale;
   c.drawImage(item.image,8+(roomW-w)/2,8+(roomH-h)/2,w,h);
  }else{c.scale(item.w/100,item.h/100);sticker(c,item.sticker)}
  c.restore();
  if(selection&&item.id===selected){c.save();c.translate(item.x,item.y);c.rotate(item.angle*Math.PI/180);c.scale(item.scale,item.scale);c.strokeStyle='#244ce7';c.lineWidth=2/item.scale;c.setLineDash([6/item.scale,5/item.scale]);c.strokeRect(-item.w/2-5,-item.h/2-5,item.w+10,item.h+10);c.restore()}
 }
}
function render(){for(const target of [preview,canvas]){const c=target.getContext('2d');c.setTransform(target.width/W,0,0,target.height/H,0,0);drawScene(c,target===canvas)}}
function refresh(){
 const item=chosen();$('#collage-selection').textContent=item?item.label:'Выбери фото или стикер';
 $('#collage-size').disabled=!item;$('#collage-angle').disabled=!item;
 $('#collage-size').value=item?Math.round(item.scale*100):100;$('#collage-angle').value=item?item.angle:0;
 $('#collage-size-value').textContent=item?Math.round(item.scale*100)+'%':'100%';$('#collage-angle-value').textContent=(item?item.angle:0)+'°';
 for(const id of ['collage-remove','collage-front'])$('#'+id).disabled=!item;
 $('#collage-undo').disabled=!history.length||busy;$('#collage-add').disabled=busy;
 $('#collage-save').disabled=busy;$('#collage-preview-save').disabled=busy;
 $('[data-collage-background="'+state.background+'"]').setAttribute('aria-pressed','true');
 document.querySelectorAll('[data-collage-background]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.collageBackground===state.background)));
 const focusLayer=document.activeElement?.dataset.collageLayer;const layers=$('#collage-layers');layers.replaceChildren();
 for(const layer of state.items){const button=document.createElement('button');button.type='button';button.textContent=layer.label;button.dataset.collageLayer=String(layer.id);button.setAttribute('aria-pressed',String(layer.id===selected));button.addEventListener('click',()=>{selected=layer.id;refresh()});layers.append(button)}
 if(focusLayer)layers.querySelector('[data-collage-layer="'+focusLayer+'"]')?.focus({preventScroll:true});
 render();
}
function finishSlider(){if(sliderDraft){remember(sliderDraft);sliderDraft=null;refresh()}}
for(const [id,key] of [['collage-size','scale'],['collage-angle','angle']]){
 const input=$('#'+id);input.addEventListener('input',()=>{const item=chosen();if(!item)return;if(!sliderDraft)sliderDraft=snapshot();item[key]=Number(input.value)/(key==='scale'?100:1);fit(item);$('#'+id+'-value').textContent=key==='scale'?Math.round(item.scale*100)+'%':item.angle+'°';render()});input.addEventListener('change',finishSlider);
}
function addSticker(kind){
 if(state.items.length>=MAX_ITEMS){announce('На листе уже 18 элементов, убери один или отмени действие');return}
 finishSlider();remember();const item={id:++sequence,kind:'sticker',sticker:kind,label:stickerNames[kind],x:400+(sequence%3-1)*90,y:300+(sequence%2?35:-35),w:100,h:100,scale:1,angle:0};state.items.push(item);selected=item.id;refresh();announce('Добавлено: '+item.label);
}
for(const kind of Object.keys(stickerNames)){
 const button=document.createElement('button');button.type='button';button.setAttribute('aria-label','Добавить: '+stickerNames[kind]);button.title=stickerNames[kind];button.dataset.collageSticker=kind;
 const icon=document.createElement('canvas');icon.width=icon.height=60;icon.setAttribute('aria-hidden','true');const c=icon.getContext('2d');c.scale(.6,.6);sticker(c,kind);button.append(icon);button.addEventListener('click',()=>addSticker(kind));$('#collage-stickers').append(button);
}
function coordinate(event){const r=canvas.getBoundingClientRect();return{x:(event.clientX-r.left)*W/r.width,y:(event.clientY-r.top)*H/r.height}}
function hit(point){return [...state.items].reverse().find(item=>{const a=-item.angle*Math.PI/180,dx=point.x-item.x,dy=point.y-item.y;return Math.abs((dx*Math.cos(a)-dy*Math.sin(a))/item.scale)<=item.w/2&&Math.abs((dx*Math.sin(a)+dy*Math.cos(a))/item.scale)<=item.h/2})}
canvas.addEventListener('pointerdown',event=>{
 if(event.button!==0||drag)return;finishSlider();const point=coordinate(event),item=hit(point);selected=item?.id??null;
 if(item){drag={pointer:event.pointerId,x:point.x,y:point.y,itemX:item.x,itemY:item.y,before:snapshot(),moved:false};canvas.setPointerCapture(event.pointerId)}refresh();
});
canvas.addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.pointer)return;const item=chosen();if(!item)return;const point=coordinate(event),dx=point.x-drag.x,dy=point.y-drag.y;if(Math.abs(dx)+Math.abs(dy)<3&&!drag.moved)return;drag.moved=true;item.x=drag.itemX+dx;item.y=drag.itemY+dy;fit(item);render()});
function finishDrag(event){if(!drag||event.pointerId!==drag.pointer)return;if(drag.moved)remember(drag.before);drag=null;refresh()}
canvas.addEventListener('pointerup',finishDrag);canvas.addEventListener('pointercancel',finishDrag);
canvas.addEventListener('keydown',event=>{
 const item=chosen();if(!item)return;
 if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();$('#collage-remove').click();return}
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
 event.preventDefault();remember();const d=event.shiftKey?20:5;item.x+=event.key==='ArrowLeft'?-d:event.key==='ArrowRight'?d:0;item.y+=event.key==='ArrowUp'?-d:event.key==='ArrowDown'?d:0;fit(item);render();$('#collage-undo').disabled=false;
});
$('#collage-clear').addEventListener('click',()=>{if(!state.items.length)return;finishSlider();remember();state.items=[];selected=null;refresh();announce('Лист чистый, фото можно добавить кнопкой сверху')});
$('#collage-remove').addEventListener('click',()=>{if(!chosen())return;finishSlider();remember();state.items=state.items.filter(item=>item.id!==selected);selected=null;refresh();announce('Элемент убран')});
$('#collage-front').addEventListener('click',()=>{const item=chosen();if(!item)return;finishSlider();remember();state.items=state.items.filter(other=>other!==item);state.items.push(item);refresh();announce('Элемент поверх остальных')});
$('#collage-undo').addEventListener('click',()=>{finishSlider();if(!history.length)return;state=history.pop();if(!chosen())selected=null;refresh();announce('Последнее действие отменено')});
document.querySelectorAll('[data-collage-background]').forEach(button=>button.addEventListener('click',()=>{if(state.background===button.dataset.collageBackground)return;finishSlider();remember();state.background=button.dataset.collageBackground;refresh()}));
async function decode(src){
 const img=new Image();img.src=src;await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error('empty');
 const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),small=document.createElement('canvas');small.width=Math.max(1,Math.round(img.naturalWidth*scale));small.height=Math.max(1,Math.round(img.naturalHeight*scale));small.getContext('2d').drawImage(img,0,0,small.width,small.height);return small;
}
function photo(image,label,index){const w=230,h=Math.max(155,Math.min(310,w*image.height/image.width+34));return{id:++sequence,kind:'photo',image,label,x:[210,560,390][index%3],y:[230,260,390][index%3],w,h,scale:1,angle:[-8,7,-4][index%3]}}
$('#collage-add').addEventListener('click',()=>$('#collage-files').click());
$('#collage-files').addEventListener('change',async event=>{
 const files=[...event.target.files];event.target.value='';if(!files.length||busy)return;
 const room=Math.min(MAX_PHOTOS-state.items.filter(i=>i.kind==='photo').length,MAX_ITEMS-state.items.length);
 if(room<=0){announce('Можно добавить до 6 фото, сначала убери одно из листа');return}
 busy=true;refresh();announce('Открываю фото…');const added=[],failures=[];
 for(const file of files.slice(0,room)){
  if(!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)||file.size>10*1024*1024){failures.push(file.name);continue}
  let url;try{url=URL.createObjectURL(file);const image=await decode(url);added.push(photo(image,file.name.slice(0,60),state.items.length+added.length))}catch{failures.push(file.name)}finally{if(url)URL.revokeObjectURL(url)}
 }
 if(added.length){remember();state.items.push(...added);selected=added.at(-1).id}
 busy=false;refresh();announce((added.length?'Добавлено фото: '+added.length:'Не удалось открыть фото')+(failures.length?' · Подойдут JPG, PNG, WebP или AVIF до 10 МБ':'')+(files.length>room?' · На листе помещается до 6 фото':''));
});
function save(){try{const png=document.createElement('canvas');png.width=1600;png.height=1200;const c=png.getContext('2d');c.scale(2,2);drawScene(c);const signature='blackwithjohn.github.io';c.font='11px '+getComputedStyle(canvas).fontFamily;const labelWidth=c.measureText(signature).width;c.globalAlpha=.88;c.fillStyle=colours[state.background];c.fillRect(W-labelWidth-22,H-27,labelWidth+14,21);c.globalAlpha=1;c.fillStyle='#455a61';c.textAlign='right';c.fillText(signature,W-12,H-12);const a=document.createElement('a');a.download='my-collage.png';a.href=png.toDataURL();a.click();announce('Коллаж сохранён')}catch{announce('Не получилось сохранить, попробуй убрать последнее фото')}}
$('#collage-save').addEventListener('click',save);$('#collage-preview-save').addEventListener('click',save);
function openEditor(event){opener=event.currentTarget;pageScroll=scrollY;dialog.showModal();document.documentElement.classList.add('collage-editing');refresh()}
$('#collage-open').addEventListener('click',openEditor);$('#collage-preview-open').addEventListener('click',openEditor);
$('#collage-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{finishSlider();document.documentElement.classList.remove('collage-editing');scrollTo({top:pageScroll,behavior:'instant'});opener?.focus({preventScroll:true})});
// Seed the desk once; changes survive closing the editor but not reloading the page
async function seed(){
 busy=true;refresh();for(const [i,entry] of (window.SITE_CONTENT?.collage||[]).slice(0,3).entries()){
  try{const url=new URL(entry.src,location.href);if(url.origin!==location.origin)continue;state.items.push(photo(await decode(url.href),entry.caption||'Фото '+(i+1),i))}catch{}
 }
 state.items.push({id:++sequence,kind:'sticker',sticker:'star',label:'Звезда',x:660,y:120,w:100,h:100,scale:.9,angle:12});
 state.items.push({id:++sequence,kind:'sticker',sticker:'tape',label:'Скотч',x:200,y:90,w:100,h:100,scale:1,angle:-10});busy=false;refresh();
}
seed();
