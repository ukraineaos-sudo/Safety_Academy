import {findProtocol} from '../src/data/protocol-registry.js';
import {translate as t} from '../src/i18n/index.js';
import {createLanguageToggle} from '../src/i18n/language-toggle.js';

const $ = id=>document.getElementById(id);
const protocol=findProtocol(new URLSearchParams(location.search).get('protocol')), doc=protocol?.document;
const lang=createLanguageToggle(); $('languages').append(lang.element);
let index=1, level=2;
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
  document.title=$('title').textContent+' · PDF';
  if(!doc) { $('error').textContent=t('viewer.unavailable'); return; }
  $('back').href='../corridor.html?protocol='+encodeURIComponent(protocol.id);
  $('description').textContent=t('viewer.description');
  for(const [id,key] of [['pageLabel','page'],['original','original'],['download','download']]) $(id).textContent=t('viewer.'+key);
  for(const [id,key] of [['prev','prev'],['next','next'],['larger','larger'],['smaller','smaller'],['paper','title']]) $(id).setAttribute('aria-label',t('viewer.'+key));
  pages.forEach((image,n)=>{image.alt=t('viewer.page')+' '+(n+1)+' / '+pages.length;});
  $('prev').disabled=index===1; $('next').disabled=index===doc.previews.length;
  $('larger').disabled=level===scales.length-1; $('smaller').disabled=level===0;
  $('percent').textContent=Math.round(scales[level]*100)+'%'; $('sheet').style.width=$('percent').textContent;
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
  $('larger').onclick=()=>{level++;render();showPage(index);}; $('smaller').onclick=()=>{level--;render();showPage(index);};
  $('paper').addEventListener('scroll',()=>{
    const marker=$('paper').scrollTop+$('paper').clientHeight/3;
    for(let n=pages.length-1;n>=0;n--) if(pages[n].offsetTop<=marker){index=n+1;break;}
    $('page').value=String(index); $('prev').disabled=index===1; $('next').disabled=index===pages.length;
  },{passive:true});
  showPage(1);
} else render();
window.addEventListener('academy:language',render);
