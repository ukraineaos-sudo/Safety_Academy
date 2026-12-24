// RU: Управляет утверждённым автономным HTML через его встроенное audio.
// EN: Controls an approved standalone HTML through its built-in audio element.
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
    this.ready = new Promise((resolve, reject) => {
      this.rejectReady = reject;
      this.frame.onload = () => {
        if (this.disposed) return;
        try {
          const doc = this.frame.contentDocument;
          if (!doc) throw new Error('player.errorOrigin');
          this.audio = doc.getElementById('audio');
          this.cc = doc.getElementById('cc');
          if (!this.audio || !this.cc) throw new Error('player.errorInterface');
          const style = doc.createElement('style');
          style.textContent = '.controls,.scene-nav,.head-meta>strong,.topicline>.scene-count,.note{display:none!important}@media(min-width:900px){.lecture,.head{max-width:1220px!important}}';
          doc.head.append(style);
          const relay = (name) => { const fn = () => this.onEvent(name, this); this.audio.addEventListener(name, fn); this.listeners.push([name, fn]); };
          for (const name of ['timeupdate', 'durationchange', 'play', 'pause', 'ended', 'error']) relay(name);
          this.resize();
          resolve(this);
        } catch (error) { reject(error); }
      };
      this.frame.onerror = () => reject(new Error('player.errorModule'));
    });
    mount.append(this.frame);
  }
  get duration() { return Number.isFinite(this.audio?.duration) ? this.audio.duration : this.module.durationHint; }
  get currentTime() { return this.audio?.currentTime ?? 0; }
  get paused() { return this.audio?.paused ?? true; }
  play() { return this.audio.play(); }
  pause() { this.audio?.pause(); }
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
    this.frame.onload = null;
    this.frame.onerror = null;
    this.rejectReady(new Error('player.cancelled'));
    this.pause();
    for (const [name, fn] of this.listeners) this.audio.removeEventListener(name, fn);
    this.frame.remove();
  }
}
