// Plays a real recording (a YouTube video in its own player, or the user's file) and keeps a smooth clock for the notes.
(function (root) {
  class Clock { // the player reports its time in jumps, so this fits a steady line through the reports
    constructor() { this.off = []; this.last = -1; this.held = 0; this.run = false; }
    jump(t) { this.off = []; this.run = false; this.held = t; this.want = t; this.since = performance.now(); }
    see(v, rate, playing) { const n = performance.now() / 1000; if (this.want !== undefined) { if (Math.abs(v - this.want) > 1.5 && performance.now() - this.since < 6000) return; this.want = undefined; } // right after a jump the player still reports the old place
      if (!playing) { this.run = false; this.held = v; this.off = []; this.last = v; return; } if (v === this.last && this.run) return; const o = v - n * rate; if (this.run && Math.abs(o - this.mid()) > .4 || this.rate !== rate) this.off = []; this.last = v; this.rate = rate; this.run = true; this.off.push(o); if (this.off.length > 24) this.off.shift(); }
    mid() { const s = [...this.off].sort((a, b) => a - b); return s[s.length >> 1]; }
    now() { return this.run && this.off.length ? this.mid() + performance.now() / 1000 * this.rate : this.held; }
  }
  let api; const ready = () => api ||= new Promise((ok, no) => { root.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; no(new Error('YouTube could not be reached. Check the internet connection.')); }; document.head.append(s); });
  class Tube {
    constructor(box) { this.box = box; this.clock = new Clock(); this.rate = 1; this.ended = false; }
    async load(id) {
      this.id = id; await ready(); this.p?.destroy(); const d = document.createElement('div'); this.box.replaceChildren(d);
      await new Promise((ok, no) => { const late = setTimeout(() => no(new Error('The video did not load.')), 15000); this.p = new YT.Player(d, { width: '100%', height: '100%', videoId: id, playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: { onReady: () => { clearTimeout(late); ok(); }, onError: e => { clearTimeout(late); this.error = e.data; const er = new Error(e.data === 101 || e.data === 150 ? 'The owner does not allow this video outside YouTube.' : e.data === 100 ? 'This video is no longer on YouTube.' : `YouTube could not play this video (code ${e.data}).`); no(er); this.onerror?.(er); }, onStateChange: e => { this.ended = e.data === 0; this.onstate?.(e.data); } } }); const f = this.box.querySelector('iframe'); if (f) f.referrerPolicy = 'strict-origin-when-cross-origin'; });
    }
    get halted() { return this.p?.getPlayerState?.() === 2; } get playing() { return this.p?.getPlayerState?.() === 1; } get secs() { return this.p?.getDuration?.() || 0; }
    tick() { if (this.p?.getCurrentTime) this.clock.see(this.p.getCurrentTime(), this.rate = this.p.getPlaybackRate?.() || 1, this.playing); }
    now() { this.tick(); return this.clock.now(); } play() { this.ended = false; this.p.playVideo(); } pause() { this.p?.pauseVideo?.(); } seek(t) { this.ended = false; this.clock.jump(t); this.p.seekTo(t, true); }
    speed(r) { const l = this.p.getAvailablePlaybackRates?.() || [1]; this.p.setPlaybackRate(l.reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a)); } volume(v) { this.p?.setVolume?.(v * 100); }
  }
  class Tape { // the user's own file
    constructor(ctx, out) { this.el = new Audio(); this.el.preservesPitch = true; this.g = ctx.createGain(); ctx.createMediaElementSource(this.el).connect(this.g); this.g.connect(out); this.clock = new Clock(); this.el.onpause = () => this.onstate?.(2); this.el.onplaying = () => this.onstate?.(1); }
    async load(blob) { if (this.url) URL.revokeObjectURL(this.url); this.el.src = this.url = URL.createObjectURL(blob); await new Promise((ok, no) => { this.el.oncanplay = ok; this.el.onerror = () => no(new Error('This file could not be played.')); }); }
    get halted() { return this.el.paused && !this.el.ended; } get playing() { return !this.el.paused && !this.el.ended; } get secs() { return this.el.duration || 0; } get ended() { return this.el.ended; }
    tick() { this.clock.see(this.el.currentTime, this.el.playbackRate, this.playing); } now() { this.tick(); return this.clock.now(); }
    play() { return this.el.play(); } pause() { this.el.pause(); } seek(t) { this.clock.jump(t); this.el.currentTime = t; } speed(r) { this.el.playbackRate = r; } volume(v) { this.g.gain.value = v * 3; } // the shared output runs at a third
  }
  Object.assign(root, { Tube, Tape });
})(window);
