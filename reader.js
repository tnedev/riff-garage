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
  class Reader {
    constructor(hw) { this.hw = hw; this.size = hw.size; }
    draw(cv, ev, pos, rate, song, flip, waiting) {
      const { spb, bpb, ct } = song;
      const [c, W, H] = this.size(cv), top = 124, tabH = (H - top) * .5, gap = tabH / 5.6, x0 = Math.max(120, W * .17), pps = Math.min(190, W / 6.5), y = s => top + 14 + (flip ? s : 5 - s) * gap, X = t => x0 + (t - pos) / rate * pps, chip = Math.min(gap * .92, 40);
      const T = (t, x, yy, f, col, al = 'center') => { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, yy); };
      // tab line
      c.fillStyle = 'rgba(255,176,84,.13)'; c.fillRect(x0 - chip * .62, top - 8, chip * 1.24, tabH + 4);
      for (let b = Math.floor(song.beat(pos - rate)), k = 0; X(song.at(b)) < W && k < 80; b++, k++) { if (b < 0) continue; const x = X(song.at(b)) - chip * .72, bar = b % bpb === 0; if (x < 60) continue; c.fillStyle = bar ? 'rgba(242,230,211,.4)' : 'rgba(242,230,211,.1)'; c.fillRect(x, y(flip ? 0 : 5), bar ? 2 : 1, gap * 5); }
      for (let s = 0; s < 6; s++) { c.globalAlpha = .55; c.fillStyle = COL[s]; c.fillRect(56, y(s) - 1, W, 3.2 - s * .35); c.globalAlpha = 1; T(NAMES[s], 34, y(s), '800 20px system-ui', COL[s]); }
      // chord lane: the chord to play now sits on the marker, the coming ones move in from the right
      const ci = ct.findIndex(k => k.z > pos + .02), cur = ct[ci], soon = ct[ci + 1]; T('CHORDS', 14, top - 33, '800 13px system-ui', '#b3a28f', 'left');
      for (let i = Math.max(0, ci); i < ct.length && ct.length; i++) { const k = ct[i], x = Math.max(X(k.t), x0); if (x > W + 60) break; const on = i === ci && X(k.t) <= x0 + 2, f = `800 ${on ? 28 : 21}px system-ui`; c.font = f; const w = c.measureText(k.name).width + 24, h = on ? 40 : 32, nx = ct[i + 1] ? X(ct[i + 1].t) : 1e9; if (on && nx - x < 0) continue; c.globalAlpha = on ? Math.min(1, Math.max(.15, (nx - x) / 60)) : 1; c.fillStyle = on ? '#ffb054' : '#3b2c1e'; c.strokeStyle = '#8a5c22'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - 22, top - 33 - h / 2, w, h, 9); c.fill(); if (!on) c.stroke(); T(k.name, x - 10, top - 32, f, on ? '#231300' : '#f2e6d3', 'left'); c.globalAlpha = 1; }
      const play = ev.filter(e => e.state !== 'skip' && e.state !== 'ghost'), next = play.filter(e => e.state === 'wait' && (waiting || (e.t - pos) / rate > -.16)).slice(0, 3), now = next[0];
      for (const e of ev) if (e.state === 'ghost') { const x = X(e.t); if (x < 78 || x > W) continue; for (const n of e.n) { c.fillStyle = COL[n.s]; c.globalAlpha = .45; c.beginPath(); c.arc(x, y(n.s), 5, 0, 7); c.fill(); c.globalAlpha = 1; } } // played by the band
      for (let i = play.length - 1; i >= 0; i--) { const e = play[i], x = X(e.t); if (x > W + 40 || x < 78) continue; const hit = e.state === 'hit', miss = e.state === 'miss';
        for (const n of e.n) { const len = Math.max(0, e.d / rate * pps - chip * 1.15), yy = y(n.s); c.globalAlpha = hit ? .5 : miss ? .4 : 1;
          const ga = c.globalAlpha; if (len > 14) { c.globalAlpha = ga * .4; c.fillStyle = miss ? '#7b7068' : COL[n.s]; c.beginPath(); c.roundRect(x, yy - chip * .16, len + chip * .4, chip * .32, 6); c.fill(); c.globalAlpha = ga; }
          c.fillStyle = miss ? '#7b7068' : COL[n.s]; c.beginPath(); c.roundRect(x - chip / 2, yy - chip / 2, chip, chip, 9); c.fill(); if (e === now) { c.strokeStyle = '#fff3d6'; c.lineWidth = 4; c.stroke(); } T(hit ? '✓' : n.f, x, yy + 1, `800 ${Math.round(chip * .68)}px system-ui`, '#17110c'); c.globalAlpha = 1; } }
      // neck
      const nt = top + tabH + 62, nb = H - 40, max = Math.max(6, Math.min(12, Math.max(0, ...ev.flatMap(e => e.state === 'skip' ? [] : e.n.map(n => n.f))) + 1)), nl = 92, side = ct.length && W > 640 ? Math.min(330, W * .26) : 0, fw = (W - nl - 24 - side) / max, sg = (nb - nt) / 6, ny = s => nt + sg / 2 + (flip ? s : 5 - s) * sg, fx = f => f ? nl + (f - .5) * fw : nl - 30;
      const wood = c.createLinearGradient(0, nt, 0, nb); wood.addColorStop(0, '#4a2f1f'); wood.addColorStop(1, '#38231a'); c.fillStyle = wood; c.beginPath(); c.roundRect(nl, nt, fw * max, nb - nt, [0, 8, 8, 0]); c.fill();
      c.fillStyle = 'rgba(242,230,211,.2)'; for (const f of [3, 5, 7, 9, 12]) if (f <= max) for (const o of f === 12 ? [-1.5, 1.5] : [0]) { c.beginPath(); c.arc(fx(f), (nt + nb) / 2 + o * sg, 9, 0, 7); c.fill(); }
      for (let f = 0; f <= max; f++) { c.fillStyle = f ? '#a8a098' : '#f2e6d3'; c.fillRect(nl + f * fw - (f ? 1 : 4), nt, f ? 2.5 : 7, nb - nt); }
      const used = new Set(next.slice(0, 1).flatMap(e => e.n.map(n => n.f))); for (let f = 1; f <= max; f++) T(f, fx(f), nb + 20, `${used.has(f) ? 800 : 600} ${used.has(f) ? 24 : 16}px system-ui`, used.has(f) ? '#ffb054' : '#b3a28f');
      for (let s = 0; s < 6; s++) { c.fillStyle = COL[s]; c.globalAlpha = .85; c.fillRect(nl, ny(s) - 1, fw * max, 4 - s * .5); c.globalAlpha = 1; T(NAMES[s], 22, ny(s), '800 16px system-ui', COL[s]); }
      const R = now && now.strum ? Math.min(sg * .46, 22) : Math.min(sg * .62, 26), same = (a, b) => a && b && a.n.length === b.n.length && a.n.every((n, i) => n.s === b.n[i].s && n.f === b.n[i].f);
      if (now && next[1] && !now.strum && !same(now, next[1])) { const a = now.n[0], b = next[1].n[0]; c.strokeStyle = 'rgba(255,243,214,.55)'; c.lineWidth = 2; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(fx(a.f), ny(a.s)); c.lineTo(fx(b.f), ny(b.s)); c.stroke(); c.setLineDash([]); }
      if (next[1] && !now.strum && !same(now, next[1])) for (const n of next[1].n) { c.globalAlpha = .9; c.fillStyle = '#1b1411'; c.strokeStyle = COL[n.s]; c.lineWidth = 3; c.beginPath(); c.arc(fx(n.f), ny(n.s), R * .72, 0, 7); c.fill(); c.stroke(); T(n.f, fx(n.f), ny(n.s) + 1, `700 ${Math.round(R * .78)}px system-ui`, COL[n.s]); c.globalAlpha = 1; }
      if (now) { const d = Math.max(0, (now.t - pos) / rate); if (now.strum) for (let s = 0; s < 6; s++) if (!now.n.some(n => n.s === s)) T('×', fx(0), ny(s), '800 20px system-ui', '#b3a28f'); if (now.n.length > 1 && !now.strum) { c.strokeStyle = '#fff3d6'; c.lineWidth = 5; c.beginPath(); now.n.forEach((n, i) => i ? c.lineTo(fx(n.f), ny(n.s)) : c.moveTo(fx(n.f), ny(n.s))); c.stroke(); }
        for (const n of now.n) { const x = fx(n.f), yy = ny(n.s); if (d < 1) { c.globalAlpha = 1 - d * .7; c.strokeStyle = '#fff3d6'; c.lineWidth = 3; c.beginPath(); c.arc(x, yy, R + 3 + d * 34, 0, 7); c.stroke(); c.globalAlpha = 1; } c.fillStyle = COL[n.s]; c.beginPath(); c.arc(x, yy, R, 0, 7); c.fill(); c.strokeStyle = '#fff3d6'; c.lineWidth = 3; c.stroke(); T(now.strum ? (n.f ? now.finger[now.n.indexOf(n)] || n.f : 'o') : n.f, x, yy + 1, `800 ${Math.round(R * 1.1)}px system-ui`, '#17110c'); }
        const n = now.n[0], say = now.strum ? `${Chords.chord(now.ch).say}: strum ${now.n.length} strings${now.n.some(q => q.f) && W > 1000 ? '. Numbers are fingers' : ''}` : now.n.length > 1 ? now.n.map(q => `${FULL[q.s]} ${q.f || 'open'}`).join(' and ') + ', together' : `${FULL[n.s]} string, ${n.f ? `fret ${n.f}, ${FINGER[now.finger?.[0]] || ''}` : 'open: no fingers'}`;
        T('NOW', nl, nt - 24, '800 15px system-ui', '#ffb054', 'left'); T(say, nl + 46, nt - 24, '700 20px system-ui', COL[n.s], 'left');
        if (next[1]) { const t2 = same(now, next[1]) ? 'the same again' : next[1].strum ? next[1].ch : next[1].n.map(q => `${NAMES[q.s]}${q.f}`).join(' + '); T('NEXT  ' + t2, W - 24 - side, nt - 24, '700 17px system-ui', '#b3a28f', 'right'); } }
      if (side) { const bi = now && now.ch ? ct.findIndex(k => k.z > now.t + .02) : ci, box = ct[bi], then = ct[bi + 1], two = then && side > 250, w = two ? side * .58 : side * .9, bx = W - side + 10, h = nb - nt + 62; if (box) Chords.draw(c, bx, nt - 40, w, h, Chords.chord(box.name)); if (two) { c.globalAlpha = .6; T('then', bx + w + (side - w) / 2 - 12, nt - 26, '700 14px system-ui', '#b3a28f'); Chords.draw(c, bx + w - 2, nt - 14, side - w - 14, h * .66, Chords.chord(then.name), { dot: '#a8a098' }); c.globalAlpha = 1; } }
      for (const f of this.hw.fx) { const k = (performance.now() - f.at) / 380; if (k > 1 || !f.ok) continue; for (const n of f.n.n) { c.globalAlpha = 1 - k; c.strokeStyle = '#7be08f'; c.lineWidth = 6 * (1 - k) + 1; c.beginPath(); c.arc(fx(n.f), ny(n.s), R + k * 26, 0, 7); c.stroke(); c.beginPath(); c.roundRect(x0 - chip / 2 - k * 14, y(n.s) - chip / 2 - k * 14, chip + k * 28, chip + k * 28, 12); c.stroke(); c.globalAlpha = 1; } }
    }
  }
  Object.assign(root, { Reader, fingering });
})(window);
