import { EmbeddedHtmlAdapter } from './embedded-html-adapter.js';
import { findProtocol, protocols } from '../src/data/protocol-registry.js';
import { getLanguage, translate, setPageTitle } from '../src/i18n/index.js';
import { createLanguageToggle } from '../src/i18n/language-toggle.js';

const $ = (id) => document.getElementById(id);
const ui = Object.fromEntries(['title','moduleLabel','stage','elapsed','seek','total','play','moduleSelect','speed','cc','mute','volume','status','resume','resumeButton','retry'].map(id => [id, $(id)]));
const settings = {speed:1,volume:1,muted:false,captions:false};
let config, durations, active = null, activeIndex = -1, standby = null, standbyIndex = -1, pending = null;
let generation = 0, switching = false, completed = false, seeking = false;
let activeProtocol = null, statusKey = '', statusModule = '';
let lastFailedIndex = -1, lastFailedTime = 0, lastFailedPlay = false;
const languageToggle = createLanguageToggle();
$('languages').append(languageToggle.element);

function formatTime(value) {
  const seconds = Math.max(0,Math.floor(value || 0));
  return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
}
function offset(index) { return durations.slice(0,index).reduce((sum,item)=>sum+item,0); }
function total() { return offset(durations.length); }
function report(key, moduleTitle = '') { statusKey = key; statusModule = moduleTitle; ui.status.textContent = key ? translate(key).replace('{module}', moduleTitle) : ''; }
function hideRetry() { ui.retry.hidden = true; }
function showRetry() { ui.retry.hidden = false; ui.retry.textContent = translate('player.retry'); }
function prefersSaveData() { return !!navigator.connection?.saveData; }
// RU: Выбирает локализованное название модуля для навигации.
// EN: Selects the localised module title for navigation.
function moduleTitle(module) {
  return getLanguage() === 'en' && module.titleEn ? module.titleEn : module.title;
}
function renderPlayerText() {
  for (const option of ui.moduleSelect.options) option.textContent = moduleTitle(config.modules[option.value]);
  if (statusKey === 'player.loading') statusModule = moduleTitle(config.modules[activeIndex]);
  languageToggle.render();
  $('returnClass').textContent = translate('classroom.panelClose');
  $('returnClass').setAttribute('aria-label', translate('classroom.panelClose'));
  $('eyebrow').textContent = translate('player.eyebrow');
  $('materialLanguage').textContent = translate('player.materialLanguage');
  $('moduleCaption').textContent = translate('player.module');
  $('speedCaption').textContent = translate('player.speed');
  $('volumeCaption').textContent = translate('player.volume');
  $('resumeText').textContent = translate('player.resumeText');
  ui.resumeButton.textContent = translate('player.resume');
  ui.retry.textContent = translate('player.retry');
  ui.cc.setAttribute('aria-label', translate('player.captions'));
  ui.mute.setAttribute('aria-label', translate(settings.muted ? 'player.unmute' : 'player.mute'));
  for (const [id,key] of [['stage','stage'],['playerControls','controls'],['seek','seek'],['moduleSelect','module'],['speed','speed'],['volume','volume']]) $(id).setAttribute('aria-label',translate(`player.${key}`));
  ui.title.textContent = activeProtocol ? `${translate('classroom.protocol')} №${activeProtocol.order}` : translate('Матеріал готується');
  ui.title.title = activeProtocol?.title[getLanguage()] ?? '';
  setPageTitle(translate('site.pageLearning') + ' · ' + ui.title.textContent);
  report(statusKey, statusModule);
  if (config) syncControls(); else ui.play.textContent = `▶ ${translate('player.play')}`;
}
function syncControls() {
  const time = active ? offset(activeIndex)+active.currentTime : 0;
  if (!seeking) ui.seek.value = Math.min(time,total());
  ui.seek.max = total();
  ui.elapsed.textContent = formatTime(time);
  ui.total.textContent = formatTime(total());
  ui.play.textContent = completed ? `↻ ${translate('player.replay')}` : !active || active.paused ? `▶ ${translate('player.play')}` : `❚❚ ${translate('player.pause')}`;
  ui.play.disabled = !active || switching;
  ui.moduleLabel.textContent = activeIndex < 0 ? '' : `${translate('player.module')} ${activeIndex+1} / ${config.modules.length}`;
  ui.moduleSelect.value = String(activeIndex);
}
function updateDuration(index, adapter) {
  const value = adapter.duration;
  if (Number.isFinite(value) && value > 0 && Math.abs(durations[index]-value)>.001) {
    durations[index]=value;
    syncControls();
  }
}
function onModuleEvent(name, adapter) {
  if (adapter === standby) { if (name === 'durationchange') updateDuration(standbyIndex,adapter); return; }
  if (adapter !== active) return;
  if (name === 'durationchange') updateDuration(activeIndex,adapter);
  if (name === 'error') report('player.errorAudio');
  if (name === 'ended') { void finishModule(adapter); return; }
  if (name === 'play') schedulePreload();
  if (name === 'timeupdate') adapter.resize();
  syncControls();
}
function createAdapter(index, mount) { return new EmbeddedHtmlAdapter(config.modules[index],mount,onModuleEvent); }
function clearStandby() {
  standby?.dispose(); standby=null; standbyIndex=-1;
}
function schedulePreload() {
  if (!config || completed || switching || activeIndex < 0) return;
  if (prefersSaveData() || !active || active.paused) return;
  void preloadNext();
}
// RU: После запуска текущего модуля загружает только следующий, без звука.
// EN: After playback starts, preloads only the next module and keeps it silent.
async function preloadNext() {
  const next=activeIndex+1;
  if (next>=config.modules.length || standby || switching) return;
  standbyIndex=next;
  standby=createAdapter(next,ui.stage);
  standby.frame.classList.add('standby');
  const candidate=standby;
  try {
    await candidate.ready;
    if (candidate===standby) { candidate.silence(); updateDuration(next,candidate); }
  } catch { if (candidate===standby) clearStandby(); }
}
async function activate(index, localTime=0, shouldPlay=false) {
  const token=++generation;
  switching=true; completed=false; ui.resume.hidden=true; hideRetry();
  pending?.dispose(); pending=null;
  const previous=active;
  if (previous) { previous.pause(); active=null; previous.dispose(); }
  let candidate;
  if (standby && standbyIndex===index) { candidate=standby; standby=null; standbyIndex=-1; candidate.frame.classList.remove('standby'); }
  else { clearStandby(); candidate=createAdapter(index,ui.stage); }
  pending=candidate;
  activeIndex=index; lastFailedIndex=index; lastFailedTime=localTime; lastFailedPlay=shouldPlay;
  report('player.loading', moduleTitle(config.modules[index])); syncControls();
  try {
    await candidate.ready;
    if (token!==generation) { candidate.dispose(); return; }
    pending=null;
    active=candidate; candidate.apply(settings); updateDuration(index,candidate);
    if (localTime>0) candidate.seek(localTime);
    candidate.resize(); switching=false; lastFailedIndex=-1; syncControls(); report('');
    if (shouldPlay) await startPlayback();
  } catch(error) {
    if (token!==generation || error.message === 'player.cancelled') return;
    pending=null;
    candidate.dispose(); switching=false;
    report(error.message?.startsWith('player.') ? error.message : 'player.errorModule');
    ui.play.disabled=true; showRetry();
  }
}
async function startPlayback() {
  if (!active) return;
  try { await active.play(); ui.resume.hidden=true; report(''); }
  catch { ui.resume.hidden=false; report('player.allowAudio'); }
  syncControls();
}
async function finishModule(adapter) {
  if (adapter!==active || switching) return;
  const next=activeIndex+1;
  if (next<config.modules.length) await activate(next,0,true);
  else { completed=true; clearStandby(); syncControls(); report('player.complete'); }
}
async function seekGlobal(position) {
  const requested=Math.max(0,Math.min(position,total()));
  let index=durations.length-1;
  for (let i=0;i<durations.length;i++) if (requested<offset(i)+durations[i]) { index=i; break; }
  const local=Math.min(requested-offset(index),durations[index]-.05);
  const wasPlaying=active && !active.paused;
  completed=false;
  if (index===activeIndex && active) { active.seek(local); syncControls(); return; }
  await activate(index,local,wasPlaying);
}
function disposePlayer() {
  generation += 1;
  pending?.dispose(); pending=null;
  if (active) { active.pause(); active.dispose(); active=null; }
  clearStandby();
}
ui.play.onclick=async()=>{
  if (completed) { await activate(0,0,true); return; }
  if (!active || switching) return;
  if (active.paused) await startPlayback(); else active.pause();
  syncControls();
};
ui.resumeButton.onclick=()=>startPlayback();
ui.retry.onclick=()=>{ if (lastFailedIndex>=0) void activate(lastFailedIndex, lastFailedTime, lastFailedPlay); };
ui.seek.oninput=()=>{seeking=true; ui.elapsed.textContent=formatTime(Number(ui.seek.value));};
ui.seek.onchange=async()=>{seeking=false; await seekGlobal(Number(ui.seek.value));};
ui.moduleSelect.onchange=()=>seekGlobal(offset(Number(ui.moduleSelect.value)));
ui.speed.onchange=()=>{settings.speed=Number(ui.speed.value); if(active)active.apply(settings);};
ui.cc.onclick=()=>{settings.captions=!settings.captions; ui.cc.setAttribute('aria-pressed',String(settings.captions)); if(active)active.apply(settings);};
ui.mute.onclick=()=>{settings.muted=!settings.muted; ui.mute.setAttribute('aria-pressed',String(settings.muted)); ui.mute.textContent=settings.muted?'🔇':'🔊'; ui.mute.setAttribute('aria-label',translate(settings.muted ? 'player.unmute' : 'player.mute')); if(active)active.apply(settings);};
ui.volume.oninput=()=>{settings.volume=Number(ui.volume.value); if(active)active.apply(settings);};
window.addEventListener('resize',()=>active?.resize());
window.addEventListener('pagehide', disposePlayer);

async function initialize() {
  const protocolId=new URLSearchParams(location.search).get('protocol') || protocols.find(item => item.learning)?.id;
  const protocol=findProtocol(protocolId); activeProtocol=protocol;
  const back=document.getElementById('returnClass');
  if(protocol) back.href='../corridor.html?protocol='+encodeURIComponent(protocol.id);
  renderPlayerText();
  if (!protocol?.learning?.config) throw new Error('player.unavailable');
  const response=await fetch(`../${protocol.learning.config}`);
  if (!response.ok) throw new Error('player.configMissing');
  config=await response.json();
  if (!Array.isArray(config.modules) || !config.modules.length || config.modules.some(m=>!m.id||!m.src||!(m.durationHint>0))) throw new Error('player.configInvalid');
  durations=config.modules.map(m=>m.durationHint);
  for (const [index,module] of config.modules.entries()) {
    const option=document.createElement('option'); option.value=index; option.textContent=moduleTitle(module); ui.moduleSelect.append(option);
  }
  await activate(0);
}
window.addEventListener('academy:language', renderPlayerText);
initialize().catch(error=>{report(error.message?.startsWith('player.') ? error.message : 'player.errorModule');ui.play.disabled=true;});
