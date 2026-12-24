import {findProtocol} from '../src/data/protocol-registry.js';
import {translate as t,setPageTitle} from '../src/i18n/index.js';
import {createLanguageToggle} from '../src/i18n/language-toggle.js';

const $ = id=>document.getElementById(id);
const protocol=findProtocol(new URLSearchParams(location.search).get('protocol')), doc=protocol?.document;
const lang=createLanguageToggle(); $('languages').append(lang.element);
let index=1, zoom=1;
const scales=[.5,.75,1,1.25,1.5,2,2.5,3];
const pages=doc?.previews.map((src,n)=>{
  const image=new Image(1530,1980);
  image.className='page-image'; image.loading=n<2?'eager':'lazy'; image.decoding='async';
  image.src='../'+src; image.dataset.page=String(n+1);
  image.addEventListener('error',()=>{$('error').textContent=t('viewer.unavailable');});
  return image;
}) ?? [];
function render() {
  lang.render(); $('back').textContent=t('classroom.panelClose');
  $('title').textContent=protocol ? t('classroom.protocol')+' №'+protocol.order : t('viewer.title');
  setPageTitle(t('site.pageDocument')+' · '+$('title').textContent+' · PDF');
  if(!doc) { $('error').textContent=t('viewer.unavailable'); return; }
  $('back').href='../corridor.html?protocol='+encodeURIComponent(protocol.id);
  $('description').textContent=t('viewer.description');
  for(const [id,key] of [['pageLabel','page'],['original','original'],['download','download']]) $(id).textContent=t('viewer.'+key);
  for(const [id,key] of [['prev','prev'],['next','next'],['larger','larger'],['smaller','smaller'],['paper','title']]) $(id).setAttribute('aria-label',t('viewer.'+key));
  $('toolsToggle').setAttribute('aria-label',t('viewer.settings'));
  $('fit').textContent=t('viewer.fit');
  pages.forEach((image,n)=>{image.alt=t('viewer.page')+' '+(n+1)+' / '+pages.length;});
  $('prev').disabled=index===1; $('next').disabled=index===doc.previews.length;
  renderZoom();
}

// RU: Обновляет только масштаб и его кнопки.
// EN: Updates only the zoom value and controls.
function renderZoom() {
  $('larger').disabled=zoom>=scales.at(-1); $('smaller').disabled=zoom<=scales[0];
  $('percent').textContent=Math.round(zoom*100)+'%'; $('sheet').style.width=(zoom*100)+'%';
}

// RU: Меняет масштаб, сохраняя точку чтения под указателем.
// EN: Changes zoom while keeping the reading point under the pointer.
function setZoom(value, point) {
  const paper=$('paper'), sheet=$('sheet'), viewport=paper.getBoundingClientRect();
  const x=point?.x ?? viewport.left+viewport.width/2;
  const y=point?.y ?? viewport.top+viewport.height/2;
  const before=sheet.getBoundingClientRect();
  const rx=(x-before.left)/before.width, ry=(y-before.top)/before.height;
  zoom=Math.max(scales[0],Math.min(scales.at(-1),value));
  renderZoom();
  if(!matchMedia('(max-width:700px), (hover:none) and (pointer:coarse)').matches){showPage(index);return;}
  const after=sheet.getBoundingClientRect();
  paper.scrollLeft+=after.left+rx*after.width-x;
  paper.scrollTop+=after.top+ry*after.height-y;
}
function showPage(n) {
  index=n; $('page').value=String(n);
  pages[n-1].loading='eager';
  $('paper').scrollTo({top:pages[n-1].offsetTop,left:0});
  $('error').textContent=''; render();
}
if(doc) {
  $('controls').hidden=$('paper').hidden=false;
  $('sheet').replaceChildren(...pages);
  $('download').href=$('original').href='../'+doc.src;
  $('download').download=doc.src.split('/').pop();
  for(let n=1;n<=doc.previews.length;n++) $('page').add(new Option(n,n));
  $('count').textContent='/ '+doc.previews.length;
  $('page').onchange=()=>showPage(Number($('page').value));
  $('prev').onclick=()=>showPage(index-1); $('next').onclick=()=>showPage(index+1);
  $('larger').onclick=()=>setZoom(scales.find(n=>n>zoom+0.001) ?? scales.at(-1));
  $('smaller').onclick=()=>setZoom(scales.findLast(n=>n<zoom-0.001) ?? scales[0]);
  $('fit').onclick=()=>setZoom(1);
  $('toolsToggle').onclick=()=>{
    const expanded=$('toolsToggle').getAttribute('aria-expanded')!=='true';
    $('toolsToggle').setAttribute('aria-expanded',String(expanded));
    $('extraTools').dataset.expanded=String(expanded);
  };
  let pinch=null;
  const pinchGeometry=touches=>{
    const [a,b]=touches;
    return {distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2};
  };
  $('paper').addEventListener('touchstart',event=>{
    if(event.touches.length===2){event.preventDefault();pinch={...pinchGeometry(event.touches),zoom};}
  },{passive:false});
  $('paper').addEventListener('touchmove',event=>{
    if(!pinch || event.touches.length!==2) return;
    event.preventDefault();
    const current=pinchGeometry(event.touches);
    if(pinch.distance>0) setZoom(pinch.zoom*current.distance/pinch.distance,current);
  },{passive:false});
  for(const name of ['touchend','touchcancel']) $('paper').addEventListener(name,()=>{pinch=null;},{passive:true});
  $('paper').addEventListener('scroll',()=>{
    const marker=$('paper').scrollTop+$('paper').clientHeight/3;
    for(let n=pages.length-1;n>=0;n--) if(pages[n].offsetTop<=marker){index=n+1;break;}
    $('page').value=String(index); $('prev').disabled=index===1; $('next').disabled=index===pages.length;
  },{passive:true});
  showPage(1);
} else render();
window.addEventListener('academy:language',render);
