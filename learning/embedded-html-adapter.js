// RU: Управляет утверждённым автономным HTML через его встроенное audio.
// EN: Controls an approved standalone HTML through its built-in audio element.
const LOAD_TIMEOUT_MS = 180000;

function lectureUrl(module) {
  return new URL(module.src, location.href).href;
}

function resourceStatus(url) {
  const entries = performance.getEntriesByName(url);
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const status = entries[i].responseStatus;
    if (typeof status === 'number' && status > 0) return status;
  }
  return null;
}

async function probeStatus(url) {
  try {
    const response = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    return response.status;
  } catch {
    throw new Error('player.errorNetwork');
  }
}

async function classifyFrame(frame, module) {
  const url = lectureUrl(module);
  let doc = null;
  try { doc = frame.contentDocument; }
  catch { throw new Error('player.errorOrigin'); }
  if (doc?.getElementById('audio') && doc.getElementById('cc')) {
    return { doc, audio: doc.getElementById('audio'), cc: doc.getElementById('cc') };
  }
  let status = resourceStatus(url);
  if (!status) status = await probeStatus(url);
  if (status === 404) throw new Error('player.errorUnavailable');
  if (status >= 400) throw new Error('player.errorHttp');
  if (!doc) throw new Error('player.errorOrigin');
  const audio = doc.getElementById('audio');
  const cc = doc.getElementById('cc');
  const text = (doc.body?.textContent || '').trim();
  if (/^not found$/i.test(text)) throw new Error('player.errorUnavailable');
  if (doc.querySelector('.lecture, audio') || audio || cc) throw new Error('player.errorInterface');
  throw new Error('player.errorStructure');
}

export class EmbeddedHtmlAdapter {
  constructor(module, mount, onEvent) {
    this.module = module;
    this.mount = mount;
    this.onEvent = onEvent;
    this.frame = document.createElement('iframe');
    this.frame.title = module.title;
    this.frame.src = module.src;
    this.frame.setAttribute('scrolling', 'no');
    this.frame.setAttribute('allow', 'autoplay');
    this.listeners = [];
    this.loadTimer = 0;
    this.ready = new Promise((resolve, reject) => {
      this.rejectReady = reject;
      this.loadTimer = setTimeout(() => {
        if (this.disposed) return;
        reject(new Error('player.errorTimeout'));
      }, LOAD_TIMEOUT_MS);
      this.frame.onload = async () => {
        if (this.disposed) return;
        clearTimeout(this.loadTimer);
        try {
          const loaded = await classifyFrame(this.frame, module);
          if (this.disposed) return;
          this.audio = loaded.audio;
          this.cc = loaded.cc;
          const style = loaded.doc.createElement('style');
          style.textContent = '.controls,.scene-nav,.head-meta>strong,.topicline>.scene-count,.note{display:none!important}@media(min-width:900px){.lecture,.head{max-width:1220px!important}}';
          loaded.doc.head.append(style);
          const relay = (name) => { const fn = () => this.onEvent(name, this); this.audio.addEventListener(name, fn); this.listeners.push([name, fn]); };
          for (const name of ['timeupdate', 'durationchange', 'play', 'pause', 'ended', 'error']) relay(name);
          this.resize();
          resolve(this);
        } catch (error) { reject(error); }
      };
      this.frame.onerror = () => {
        if (this.disposed) return;
        clearTimeout(this.loadTimer);
        reject(new Error('player.errorNetwork'));
      };
    });
    mount.append(this.frame);
  }
  get duration() { return Number.isFinite(this.audio?.duration) ? this.audio.duration : this.module.durationHint; }
  get currentTime() { return this.audio?.currentTime ?? 0; }
  get paused() { return this.audio?.paused ?? true; }
  play() { return this.audio.play(); }
  pause() { this.audio?.pause(); }
  silence() {
    if (!this.audio) return;
    this.audio.pause();
    this.audio.muted = true;
  }
  seek(time) { this.audio.currentTime = Math.max(0, Math.min(time, this.duration - 0.01)); }
  apply(settings) {
    this.audio.playbackRate = settings.speed;
    this.audio.volume = settings.volume;
    this.audio.muted = settings.muted;
    if ((this.cc.getAttribute('aria-pressed') === 'true') !== settings.captions) this.cc.click();
  }
  resize() {
    const doc = this.frame.contentDocument;
    if (doc) this.frame.style.height = `${Math.ceil(doc.documentElement.scrollHeight)}px`;
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    clearTimeout(this.loadTimer);
    this.frame.onload = null;
    this.frame.onerror = null;
    this.rejectReady(new Error('player.cancelled'));
    this.pause();
    for (const [name, fn] of this.listeners) this.audio.removeEventListener(name, fn);
    this.frame.remove();
  }
}
