// Easy view: a large tab line moving right to left, and the neck below it showing where to press now and next.
(function (root) {
  const COL = STRING_COLORS, NAMES = ['E', 'A', 'D', 'G', 'B', 'e'], FULL = ['Low E', 'A', 'D', 'G', 'B', 'High e'], FINGER = ['', 'index finger', 'middle finger', 'ring finger', 'little finger'];
  // Suggests a finger for each note by keeping the hand in one place as long as possible.
  function fingering(events) {
    let pos = 0;
    events.forEach((e, i) => {
      const f = e.n.map(n => n.f).filter(Boolean); if (!f.length) { e.finger = e.n.map(() => 0); return; } const lo = Math.min(...f), hi = Math.max(...f);
      if (!pos || lo < pos || hi > pos + 3) { let a = lo, b = hi; for (const x of events.slice(i + 1, i + 9)) { const g = x.n.map(n => n.f).filter(Boolean); if (!g.length) continue; const na = Math.min(a, ...g), nb = Math.max(b, ...g); if (nb - na > 3) break; a = na; b = nb; } pos = a; }
      e.finger = e.strum ? Chords.chord(e.ch).fing(e.n) : e.n.map(n => n.f ? Math.min(4, n.f - pos + 1) : 0);
    });
  }
  const DOWN = '#ffb054', UP = '#7cc7ff';
  // A stroke arrow: down is orange, up is blue.
  function arrow(c, x, y, h, up, a = 1) { const w = h * .36, k = up ? -1 : 1, t = y - k * h / 2, e = y + k * h / 2; c.globalAlpha = a; c.strokeStyle = up ? UP : DOWN; c.lineWidth = Math.max(3, h * .16); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, t); c.lineTo(x, e); c.moveTo(x - w, e - k * w); c.lineTo(x, e); c.lineTo(x + w, e - k * w); c.stroke(); c.lineCap = 'butt'; c.lineJoin = 'miter'; c.globalAlpha = 1; }
  class Reader {
    constructor(hw) { this.hw = hw; this.size = hw.size; }
    draw(cv, ev, pos, rate, song, flip, waiting) {
      const { spb, bpb, ct } = song;
      const [c, W, H] = this.size(cv), strums = ev.some(e => e.strum && e.state !== 'skip'), top = ct.length ? 100 : 62, SR = 42, SAY = strums ? 0 : 40, tabH = (H - top - SR - SAY - 24) * (strums ? .5 : .52), gap = tabH / 6, x0 = Math.max(120, W * .17), pps = Math.min(190, W / 6.5), y = s => top + gap / 2 + (flip ? s : 5 - s) * gap, X = t => x0 + (t - pos) / rate * pps, chip = Math.min(gap * .92, 40);
      const T = (t, x, yy, f, col, al = 'center') => { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, yy); };
      // tab line
      c.fillStyle = 'rgba(255,176,84,.13)'; c.fillRect(x0 - chip * .62, top - 6, chip * 1.24, tabH + SR + 4);
      for (let b = Math.floor(song.beat(pos - rate)), k = 0; X(song.at(b)) < W && k < 80; b++, k++) { if (b < 0) continue; const x = X(song.at(b)) - chip * .72, bar = b % bpb === 0; if (x < 60) continue; c.fillStyle = bar ? 'rgba(242,230,211,.4)' : 'rgba(242,230,211,.1)'; c.fillRect(x, y(flip ? 0 : 5), bar ? 2 : 1, gap * 5); }
      for (let s = 0; s < 6; s++) { c.globalAlpha = .55; c.fillStyle = COL[s]; c.fillRect(56, y(s) - 1, W, 3.2 - s * .35); c.globalAlpha = 1; T(NAMES[s], 34, y(s), '800 20px system-ui', COL[s]); }
      // chord lane: the chord to play now sits on the marker, the coming ones move in from the right
      const ci = ct.findIndex(k => k.z > pos + .02), LY = top - 28;
      for (let i = Math.max(0, ci); i < ct.length && ct.length; i++) { const k = ct[i], x = Math.max(X(k.t), x0); if (x > W + 60) break; const on = i === ci && X(k.t) <= x0 + 2, f = `800 ${on ? 28 : 21}px system-ui`; c.font = f; const w = c.measureText(k.name).width + 24, h = on ? 40 : 32, nx = ct[i + 1] ? X(ct[i + 1].t) : 1e9; if (on && nx - x < 0) continue; c.globalAlpha = on ? Math.min(1, Math.max(.15, (nx - x) / 60)) : 1; c.fillStyle = on ? '#ffb054' : '#3b2c1e'; c.strokeStyle = '#8a5c22'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - 22, LY - h / 2, w, h, 9); c.fill(); if (!on) c.stroke(); T(k.name, x - 10, LY + 1, f, on ? '#231300' : '#f2e6d3', 'left'); c.globalAlpha = 1; }
      const play = ev.filter(e => e.state !== 'skip' && e.state !== 'ghost'), next = play.filter(e => e.state === 'wait' && (waiting || (e.t - pos) / rate > -.16)).slice(0, 3), now = next[0];
      if (!strums) for (const e of ev) if (e.state === 'ghost') { const x = X(e.t); if (x < 78 || x > W) continue; for (const n of e.n) { c.fillStyle = COL[n.s]; c.globalAlpha = .45; c.beginPath(); c.arc(x, y(n.s), 5, 0, 7); c.fill(); c.globalAlpha = 1; } } // played by the band
      for (let i = play.length - 1; i >= 0; i--) { const e = play[i], x = X(e.t); if (x > W + 40 || x < 78) continue; const hit = e.state === 'hit', miss = e.state === 'miss';
        arrow(c, x, top + tabH + SR / 2, e === now ? 32 : 24, e.up, hit || miss ? .3 : 1);
        const p = play[i - 1]; if (e.strum && p && p.ch === e.ch && p.strum) { const q = e.n.map(n => y(n.s)), a = Math.min(...q) - chip * .3, b = Math.max(...q) + chip * .3; c.globalAlpha = hit ? .35 : miss ? .3 : 1; c.fillStyle = miss ? '#7b7068' : hit ? '#7be08f' : '#a8743a'; c.beginPath(); c.roundRect(x - 7, a, 14, b - a, 7); c.fill(); if (e === now) { c.strokeStyle = '#fff3d6'; c.lineWidth = 4; c.stroke(); } c.globalAlpha = 1; continue; }
        for (const n of e.n) { const len = Math.max(0, e.d / rate * pps - chip * 1.15), yy = y(n.s); c.globalAlpha = hit ? .5 : miss ? .4 : 1;
          const ga = c.globalAlpha; if (len > 14 && !e.strum) { c.globalAlpha = ga * .4; c.fillStyle = miss ? '#7b7068' : COL[n.s]; c.beginPath(); c.roundRect(x, yy - chip * .16, len + chip * .4, chip * .32, 6); c.fill(); c.globalAlpha = ga; }
          c.fillStyle = miss ? '#7b7068' : COL[n.s]; c.beginPath(); c.roundRect(x - chip / 2, yy - chip / 2, chip, chip, 9); c.fill(); if (e === now) { c.strokeStyle = '#fff3d6'; c.lineWidth = 4; c.stroke(); } T(hit ? '✓' : n.f, x, yy + 1, `800 ${Math.round(chip * .68)}px system-ui`, '#17110c'); c.globalAlpha = 1; } }
      T(strums ? 'STRUM' : 'PICK', 12, top + tabH + SR / 2, '800 13px system-ui', '#b3a28f', 'left');
      // one line that says what to do now
      const sy = strums ? (top + tabH + SR + H) / 2 - 4 : top + tabH + SR + SAY / 2, nl = 76, same = (a, b) => a && b && a.n.length === b.n.length && a.n.every((n, i) => n.s === b.n[i].s && n.f === b.n[i].f), wide = W > 760;
      if (now && strums) { const up = now.up; arrow(c, 52, sy, Math.min(84, (H - top - tabH - SR) * .5), up); if (W > 620) { T(up ? 'Up' : 'Down', 104, sy - 16, '800 34px system-ui', up ? UP : DOWN, 'left'); T(`${Chords.chord(now.ch).say}, ${up ? 'just the thin strings' : now.n.length === 6 ? 'all strings' : `${now.n.length} strings`}`, 104, sy + 18, '600 17px system-ui', '#f2e6d3', 'left'); } }
      else if (now) { const n = now.n[0], text = now.strum ? `${Chords.chord(now.ch).say}, ${now.up ? 'thin strings first' : `${now.n.length} strings`}` : now.n.length > 1 ? now.n.map(q => `${FULL[q.s]} ${q.f || 'open'}`).join(' and ') + ', together' : `${FULL[n.s]} string, ${n.f ? `fret ${n.f}, ${FINGER[now.finger?.[0]] || ''}` : 'open: no fingers'}`;
        arrow(c, 28, sy, 28, now.up); T(now.up ? 'Up' : 'Down', 48, sy + 1, '800 22px system-ui', now.up ? UP : DOWN, 'left'); T(text, 118, sy + 1, '700 20px system-ui', now.strum ? '#f2e6d3' : COL[n.s], 'left');
        if (next[1] && wide && !now.strum) T('Next: ' + (same(now, next[1]) ? 'the same again' : next[1].n.map(q => `${NAMES[q.s]}${q.f}`).join(' + ')), W - 20, sy + 1, '600 16px system-ui', '#b3a28f', 'right'); }
      const nt = top + tabH + SR + SAY + 2, nb = H - 26; let fx, ny, R = 0;
      if (strums) { // chord shapes: now, and the one to get ready for
        const h = H - nt - 8, w = Math.min(h * .8, W * .3), bx = Math.max(W > 620 ? 330 : 110, W / 2 - w * .6), then = now && play.find(e => e.state === 'wait' && e.t > now.t && e.ch !== now.ch), only = e => { const k = Chords.chord(e.ch), on = s => (e.whole || e.n).some(q => q.s === s); return { ...k, frets: k.frets.map((f, s) => on(s) ? f : -1) }; };
        if (now) { const d = Math.max(0, (now.t - pos) / rate); c.fillStyle = `rgba(255,176,84,${d < .5 ? .1 + .16 * (1 - d * 2) : .1})`; c.beginPath(); c.roundRect(bx, nt, w, h + 4, 12); c.fill(); Chords.draw(c, bx, nt + 2, w, h, only(now)); }
        if (then) { c.globalAlpha = .6; T('then', bx + w + 18, nt + h * .13, '700 16px system-ui', '#b3a28f', 'left'); Chords.draw(c, bx + w + 34, nt + 2, w, h, only(then), { dot: '#a8a098' }); c.globalAlpha = 1; }
      } else { // the neck: where to press now, and next
        const max = Math.max(6, Math.min(12, Math.max(0, ...ev.flatMap(e => e.state === 'skip' ? [] : e.n.map(n => n.f))) + 1)), fw = (W - nl - 20) / max, sg = (nb - nt) / 6; ny = s => nt + sg / 2 + (flip ? s : 5 - s) * sg; fx = f => f ? nl + (f - .5) * fw : nl - 26; R = Math.min(sg * .5, 24);
        const wood = c.createLinearGradient(0, nt, 0, nb); wood.addColorStop(0, '#4a2f1f'); wood.addColorStop(1, '#38231a'); c.fillStyle = wood; c.beginPath(); c.roundRect(nl, nt, fw * max, nb - nt, [0, 8, 8, 0]); c.fill();
        c.fillStyle = 'rgba(242,230,211,.2)'; for (const f of [3, 5, 7, 9, 12]) if (f <= max) for (const o of f === 12 ? [-1.5, 1.5] : [0]) { c.beginPath(); c.arc(fx(f), (nt + nb) / 2 + o * sg, 8, 0, 7); c.fill(); }
        for (let f = 0; f <= max; f++) { c.fillStyle = f ? '#a8a098' : '#f2e6d3'; c.fillRect(nl + f * fw - (f ? 1 : 4), nt, f ? 2.5 : 7, nb - nt); }
        const used = new Set(next.slice(0, 1).flatMap(e => e.n.map(n => n.f))); for (let f = 1; f <= max; f++) T(f, fx(f), nb + 14, `${used.has(f) ? 800 : 600} ${used.has(f) ? 21 : 15}px system-ui`, used.has(f) ? '#ffb054' : '#b3a28f');
        for (let s = 0; s < 6; s++) { c.fillStyle = COL[s]; c.globalAlpha = .85; c.fillRect(nl, ny(s) - 1, fw * max, 4 - s * .5); c.globalAlpha = 1; T(NAMES[s], 16, ny(s), '800 15px system-ui', COL[s]); }
        if (now && next[1] && !same(now, next[1])) { const a = now.n[0], b = next[1].n[0]; c.strokeStyle = 'rgba(255,243,214,.55)'; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(fx(a.f), ny(a.s)); c.lineTo(fx(b.f), ny(b.s)); c.stroke(); c.setLineDash([]);
          for (const n of next[1].n) { c.globalAlpha = .9; c.fillStyle = '#1b1411'; c.strokeStyle = COL[n.s]; c.lineWidth = 3; c.beginPath(); c.arc(fx(n.f), ny(n.s), R * .76, 0, 7); c.fill(); c.stroke(); T(n.f, fx(n.f), ny(n.s) + 1, `700 ${Math.round(R * .8)}px system-ui`, COL[n.s]); c.globalAlpha = 1; } }
        if (now) { const d = Math.max(0, (now.t - pos) / rate); if (now.n.length > 1) { c.strokeStyle = '#fff3d6'; c.lineWidth = 5; c.beginPath(); now.n.forEach((n, i) => i ? c.lineTo(fx(n.f), ny(n.s)) : c.moveTo(fx(n.f), ny(n.s))); c.stroke(); }
          for (const n of now.n) { const x = fx(n.f), yy = ny(n.s); if (d < 1) { c.globalAlpha = 1 - d * .7; c.strokeStyle = '#fff3d6'; c.lineWidth = 3; c.beginPath(); c.arc(x, yy, R + 3 + d * 30, 0, 7); c.stroke(); c.globalAlpha = 1; } c.fillStyle = COL[n.s]; c.beginPath(); c.arc(x, yy, R, 0, 7); c.fill(); c.strokeStyle = '#fff3d6'; c.lineWidth = 3; c.stroke(); T(n.f, x, yy + 1, `800 ${Math.round(R * 1.1)}px system-ui`, '#17110c'); } }
      }
      for (const f of this.hw.fx) { const k = (performance.now() - f.at) / 380; if (k > 1 || !f.ok) continue; for (const n of f.n.n) { c.globalAlpha = 1 - k; c.strokeStyle = '#7be08f'; c.lineWidth = 6 * (1 - k) + 1; if (fx) { c.beginPath(); c.arc(fx(n.f), ny(n.s), R + k * 26, 0, 7); c.stroke(); } c.beginPath(); c.roundRect(x0 - chip / 2 - k * 14, y(n.s) - chip / 2 - k * 14, chip + k * 28, chip + k * 28, 12); c.stroke(); c.globalAlpha = 1; } }
    }
  }
  Object.assign(root, { Reader, fingering, strokeArrow: arrow });
})(window);
