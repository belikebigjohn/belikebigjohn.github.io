// Read only the public snapshot. Credentials never reach the browser.
const config=window.SITE_CONTENT?.guestbook||{};
const content=document.querySelector('#book-content'),counter=document.querySelector('#book-page-count'),previous=document.querySelector('#book-prev'),next=document.querySelector('#book-next'),status=document.querySelector('#book-status'),retry=document.querySelector('#book-retry');
let entries=[],pages=[],currentPage=0,loading=false,fingerprint='',layoutPending=false;
const formatDate=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?'':new Intl.DateTimeFormat('ru',{day:'2-digit',month:'2-digit',year:'numeric'}).format(d)};
function safeGithub(value){try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='github.com'?u.href:null}catch{return null}}
const discussion=safeGithub(config.discussion);if(discussion)document.querySelector('#book-write').href=discussion;
function entryNode(entry,text,continuation=false){
 const article=document.createElement('article');article.className='book-entry';article.dataset.entryId=entry.id;
 const meta=document.createElement('header');meta.className='book-entry-meta';
 const url=safeGithub(entry.url),author=document.createElement(url?'a':'span');author.className='book-author';author.textContent=entry.author;if(url)author.href=url;
 const date=document.createElement('time');date.dateTime=entry.createdAt;date.textContent=formatDate(entry.createdAt);meta.append(author,date);
 if(continuation){const label=document.createElement('span');label.className='book-continuation';label.textContent='продолжение';meta.append(label)}
 const body=document.createElement('p');body.className='book-entry-text';body.textContent=text;article.append(meta,body);return article;
}
function renderPage(){
 currentPage=Math.max(0,Math.min(currentPage,pages.length-1));const page=pages[currentPage];
 if(page)content.replaceChildren(entryNode(page.entry,page.text,page.continuation));
 else{const empty=document.createElement('p');empty.className='book-empty';empty.textContent='Здесь пока нет записей';content.replaceChildren(empty)}
 counter.textContent=`Страница ${currentPage+1} из ${Math.max(1,pages.length)}`;previous.disabled=currentPage===0;next.disabled=currentPage>=pages.length-1;
}
function paginate(){
 const anchor=pages[currentPage],pageAnchor=anchor?.entry.id,oldText=anchor?.text||'';
 const height=content.clientHeight;if(!height||!content.clientWidth)return;pages=[];
 const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ru',{granularity:'grapheme'}):null;
 for(const entry of entries){
  const text=entry.text||'Запись без текста',chars=segmenter?[...segmenter.segment(text)].map(p=>p.segment):Array.from(text);let offset=0;
  while(offset<chars.length){
   const article=entryNode(entry,'',offset>0);content.replaceChildren(article);const body=article.querySelector('.book-entry-text');let low=1,high=chars.length-offset,fits=1;
   while(low<=high){const mid=Math.floor((low+high)/2);body.textContent=chars.slice(offset,offset+mid).join('');if(article.offsetHeight<=height){fits=mid;low=mid+1}else high=mid-1}
   if(offset+fits<chars.length){const slice=chars.slice(offset,offset+fits),boundary=slice.findLastIndex(c=>/\s/.test(c));if(boundary>fits/2)fits=boundary+1}
   pages.push({entry,text:chars.slice(offset,offset+fits).join(''),continuation:offset>0});offset+=fits;
  }
 }
 const matching=pages.findIndex(p=>p.entry.id===pageAnchor&&(p.text===oldText||p.text.includes(oldText.slice(0,12))));if(matching>=0)currentPage=matching;renderPage();
}
function queueLayout(){if(layoutPending||!fingerprint)return;layoutPending=true;requestAnimationFrame(()=>{layoutPending=false;paginate()})}
function turnPage(direction,focus=false){const destination=currentPage+direction;if(destination<0||destination>=pages.length)return;currentPage=destination;renderPage();if(focus)content.focus({preventScroll:true})}
previous.addEventListener('click',()=>turnPage(-1,true));next.addEventListener('click',()=>turnPage(1,true));
content.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();turnPage(1)}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();turnPage(-1)}});
async function loadEntries(){
 if(loading)return;loading=true;retry.hidden=true;
 try{
  const url=new URL('../'+(config.snapshot||'assets/guestbook.json'),location.href);if(url.origin!==location.origin)throw Error('Invalid snapshot origin');
  const response=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Snapshot not available');
  const data=await response.json();if(data.version!==1||!Array.isArray(data.entries))throw Error('Invalid snapshot');
  const valid=data.entries.filter(e=>e&&typeof e.id==='string'&&typeof e.text==='string'&&typeof e.author==='string'&&typeof e.createdAt==='string'),nextFingerprint=JSON.stringify(valid);
  if(fingerprint!==nextFingerprint){entries=valid;await document.fonts.ready;paginate();fingerprint=nextFingerprint}status.hidden=true;
 }catch{
  status.textContent='Не получилось обновить записи';status.hidden=false;retry.hidden=false;
  if(!fingerprint){const error=document.createElement('p');error.className='book-empty';error.textContent='Не получилось открыть записи';content.replaceChildren(error)}
 }finally{loading=false}
}
retry.addEventListener('click',loadEntries);new ResizeObserver(queueLayout).observe(content);document.fonts.ready.then(queueLayout);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadEntries()});setInterval(()=>{if(!document.hidden)loadEntries()},60000);loadEntries();
