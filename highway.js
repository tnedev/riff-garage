// Draws the note highway and the tab strip underneath.
(function (root) {
  const COL = ['#ff4d3d', '#ffc72e', '#38a8ff', '#ff8a1f', '#4fd66b', '#c07bff'], NAMES = ['E', 'A', 'D', 'G', 'B', 'e'], AHEAD = 3.2;
  class Highway {
    constructor(cv, tab) { this.cv = cv; this.tab = tab; this.cam = 4; this.fx = []; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }
    size(c) { const r = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h]; }
    flash(n, ok) { this.fx.push({ n, ok, at: performance.now() }); }
    draw(all, pos, rate, spb, flip, bpb = 4) {
      const ev = all.filter(e => e.state !== 'ghost');
      const [c, W, H] = this.size(this.cv), hor = -H * .1, base = H * .87, sp = H * .062, fw = Math.min(W / 9.5, 120), now = performance.now();
      const soon = ev.filter(e => e.t > pos - .2 && e.t < pos + 3.5 * rate).flatMap(e => e.n).filter(n => n.f > 0).map(n => n.f);
      const want = soon.length ? Math.max(4, Math.min(9, (Math.min(...soon) + Math.max(...soon)) / 2)) : 4; this.cam += (want - this.cam) * (this.calm ? 1 : .035);
      const cam = this.cam, up = s => ((flip ? s : 5 - s) * -1 + 5 + .6) * sp; // default: thin e string on top, like tab
      const P = (f, h, d) => { const s = 1 / (1 + Math.max(-.25, d) * 1.05); return [W / 2 + (f - cam) * fw * s, hor + (base - h - hor) * s, s]; };
      const L = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
      // floor, frets, beats
      const hot = new Set(soon); for (const f of hot) { const a = P(f - 1, 0, 0), b = P(f, 0, 0), q = P(f, 0, AHEAD), r = P(f - 1, 0, AHEAD), g = c.createLinearGradient(0, a[1], 0, q[1]); g.addColorStop(0, 'rgba(255,176,84,.17)'); g.addColorStop(1, 'rgba(255,176,84,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(q[0], q[1]); c.lineTo(r[0], r[1]); c.fill(); }
      for (let f = 0; f <= 13; f++) L(P(f, 0, 0), P(f, 0, AHEAD), 'rgba(242,230,211,.10)', 1);
      for (let b = Math.ceil(pos / spb); b * spb < pos + AHEAD * rate; b++) { const d = (b * spb - pos) / rate, bar = b % bpb === 0; L(P(0, 0, d), P(13, 0, d), `rgba(242,230,211,${(bar ? .34 : .12) * (1 - d / AHEAD)})`, bar ? 2 : 1); }
      // notes, far to near
      const vis = ev.filter(e => (e.t + e.d - pos) / rate > -.25 && (e.t - pos) / rate < AHEAD && e.state !== 'skip').reverse();
      for (const e of vis) {
        const d = (e.t - pos) / rate, dead = e.state === 'miss', done = e.state === 'hit'; if (d < -.5 && !(done && e.d > .5)) continue;
        for (const n of e.n) {
          const col = dead ? '#7b7068' : COL[n.s], h = up(n.s), open = n.f === 0, x0 = open ? cam - 3.6 : n.f - .92, x1 = open ? cam + 3.6 : n.f - .08, dd = Math.max(d, 0), a = P(x0, h, dd), b = P(x1, h, dd), s = a[2], th = (open ? .2 : .62) * sp * s;
          c.globalAlpha = dead ? Math.max(0, .45 + d * .8) : Math.min(1, (AHEAD - d) * 2);
          if (e.d * (1 / rate) > .45) { const m = (x0 + x1) / 2, z = Math.max(dd, (e.t + e.d * .92 - pos) / rate), w = open ? .5 : .16, p = [P(m - w, h, dd), P(m + w, h, dd), P(m + w, h, z), P(m - w, h, z)]; c.fillStyle = col; const ga = c.globalAlpha; c.globalAlpha = ga * .42; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.fill(); c.globalAlpha = ga; }
          if (done) continue;
          if (!open) { L(P((x0 + x1) / 2, h, dd), P((x0 + x1) / 2, 0, dd), 'rgba(242,230,211,.2)', 1); }
          c.fillStyle = col; c.beginPath(); c.roundRect(a[0], a[1] - th / 2, b[0] - a[0], th, Math.min(8 * s, th / 2)); c.fill();
          if (open && s > .4) { c.fillStyle = col; c.font = `800 ${Math.round(sp * .5 * s)}px system-ui`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('0', a[0] - 6 * s, a[1]); }
          if (!open && s > .3) { c.fillStyle = '#17110c'; c.font = `800 ${Math.round(sp * .56 * s)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n.f, (a[0] + b[0]) / 2, a[1] + 1); }
        }
        c.globalAlpha = 1;
      }
      // fretboard at the front
      for (let f = 0; f <= 13; f++) { const p = P(f, 0, 0); L(p, P(f, 5.9 * sp, 0), f ? 'rgba(242,230,211,.22)' : 'rgba(242,230,211,.7)', f ? 1.5 : 4); }
      for (let s = 0; s < 6; s++) { const a = P(0, up(s), 0), b = P(13, up(s), 0); L(a, b, COL[s], 3.4 - s * .4); const lx = Math.max(16, a[0] - 16); c.fillStyle = '#15110f'; c.beginPath(); c.arc(lx, a[1], 11, 0, 7); c.fill(); c.fillStyle = COL[s]; c.font = '700 14px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NAMES[s], lx, a[1] + 1); }
      c.textAlign = 'center'; for (let f = 1; f <= 13; f++) { const p = P(f - .5, 0, 0); c.fillStyle = hot.has(f) ? '#ffb054' : 'rgba(242,230,211,.5)'; c.font = `${hot.has(f) ? 800 : 500} ${hot.has(f) ? 20 : 15}px system-ui`; c.fillText(f, p[0], p[1] + H * .055); }
      // landing frames: an outline waits on the string and fills up; play when the note lands in it
      for (const e of ev) { const d = (e.t - pos) / rate; if (d > .9) break; if (e.state !== 'wait' || d < -.12) continue; const k = 1 - Math.max(0, d) / .9, now2 = d < .05;
        for (const n of e.n) { const p = P(n.f ? n.f - .5 : cam, up(n.s), 0), rx = n.f ? fw * .47 : fw * 3.65, ry = sp * .4; c.globalAlpha = now2 ? 1 : .15 + k * .5; c.strokeStyle = now2 ? '#fff3d6' : COL[n.s]; c.lineWidth = now2 ? 4 : 2; c.beginPath(); c.roundRect(p[0] - rx, p[1] - ry, rx * 2, ry * 2, 10); c.stroke(); } }
      c.globalAlpha = 1;
      this.fx = this.fx.filter(f => now - f.at < 380);
      for (const f of this.fx) for (const n of f.n.n) { const k = (now - f.at) / 380, p = P(n.f ? n.f - .5 : cam, up(n.s), 0); c.globalAlpha = 1 - k; c.strokeStyle = f.ok ? '#fff3d6' : '#8a7f76'; c.lineWidth = f.ok ? 5 * (1 - k) + 1 : 2; c.beginPath(); const rx = (n.f ? fw * .46 : fw * 3.6) + (f.ok ? k * 26 : 0), ry = sp * .42 + (f.ok ? k * 20 : 0); c.roundRect(p[0] - rx, p[1] - ry, rx * 2, ry * 2, 12); c.stroke(); if (f.ok) { c.globalAlpha = (1 - k) * .5; c.fillStyle = COL[n.s]; c.fill(); } c.globalAlpha = 1; }
      this.strip(all, pos, rate, spb, flip, bpb);
    }
    strip(ev, pos, rate, spb, flip, bpb) {
      const [c, W, H] = this.size(this.tab), x0 = Math.min(150, W * .2), pps = 125 / rate, y = s => 12 + (flip ? s : 5 - s) * (H - 50) / 5, X = t => x0 + (t - pos) * pps;
      for (let s = 0; s < 6; s++) { c.strokeStyle = COL[s] + '66'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y(s)); c.lineTo(W, y(s)); c.stroke(); }
      for (let b = Math.ceil((pos - 2 * rate) / spb / bpb) * bpb; X(b * spb) < W; b += bpb) { c.strokeStyle = 'rgba(242,230,211,.3)'; c.beginPath(); c.moveTo(X(b * spb) - 12, 14); c.lineTo(X(b * spb) - 12, H - 38); c.stroke(); }
      c.strokeStyle = '#ffb054'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, 4); c.lineTo(x0, H - 4); c.stroke(); c.font = '700 15px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const e of ev) { const x = X(e.t); if (x < -20 || x > W + 20 || e.state === 'skip') continue; if (e.state === 'ghost') { c.fillStyle = 'rgba(242,230,211,.35)'; for (const n of e.n) { c.beginPath(); c.arc(x, y(n.s), 3, 0, 7); c.fill(); } continue; } strokeArrow(c, x, H - 15, 20, e.up, e.state === 'wait' ? 1 : .3); for (const n of e.n) { c.fillStyle = '#1b1511'; c.fillRect(x - 9, y(n.s) - 9, 18, 18); c.fillStyle = e.state === 'hit' ? '#7be08f' : e.state === 'miss' ? '#8a7f76' : '#f2e6d3'; c.fillText(n.f, x, y(n.s) + 1); } }
    }
  }
  Object.assign(root, { Highway, STRING_COLORS: COL });
})(window);
