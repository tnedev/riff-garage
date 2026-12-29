// Turns a tune and its chords into a full band arrangement: drums with fills, bass line, rhythm guitars, piano, organ, strings and a second lead guitar.
(function (root) {
  const Chords = typeof module !== 'undefined' ? require('./chords.js') : root.Chords;
  const OPEN = [40, 45, 50, 55, 59, 64], pc = m => ((m % 12) + 12) % 12, midi = n => OPEN[n.s] + n.f, near = (a, b) => Math.abs(a - b) < .02;
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  // Plays the whole tune twice with a break in between, so a song has room to build.
  function twice(s) {
    const play = s.sections.filter(q => q.play), b0 = play[0].bar, last = play[play.length - 1], b1 = last.bar + last.bars, B = s.bpb, gap = 4, off = (b1 - b0 + gap) * B, inBody = e => e.b >= b0 * B - .01 && e.b < b1 * B - .01, copy = e => ({ ...e, b: e.b + off });
    const grow = l => [...l.filter(e => e.b < b1 * B - .01), ...l.filter(inBody).map(copy), ...l.filter(e => e.b >= b1 * B - .01).map(copy)];
    for (const l of s.levels) l.notes = grow(l.notes);
    const first = s.tl.filter(c => c.b >= b0 * B - .01 && c.b < (b0 + gap) * B - .01).map(c => ({ ...c, b: c.b + (b1 - b0) * B })); s.tl = [...grow(s.tl), ...first].sort((a, b) => a.b - b.b);
    const body = s.sections.filter(q => q.bar >= b0 && q.bar < b1), tail = s.sections.filter(q => q.bar >= b1); s.sections = [...s.sections.filter(q => q.bar < b0), ...body, { name: 'Break', bar: b1, bars: gap, play: false }, ...body.map(q => ({ ...q, name: q.name + ', second time', bar: q.bar + off / B, again: true })), ...tail.map(q => ({ ...q, bar: q.bar + off / B }))]; s.bars += off / B;
  }
  function full(s) {
    const B = s.bpb, st = s.style, out = [], P = (b, k, o) => out.push({ b, k, ...o }), lead = s.levels[s.leadPart || 0].notes, swing = st === 'shuffle', half = swing ? 2 / 3 : .5;
    // key and chord colours come from the tune itself
    const count = Array(12).fill(0); for (const e of lead) count[pc(midi(e.n[0]))] += e.d; const key = pc(s.tl[s.tl.length - 1].m), minor = s.minor ?? count[pc(key + 3)] > count[pc(key + 4)], scale = (minor ? MIN : MAJ).map(x => pc(x + key));
    for (const c of s.tl) {
      const r = pc(c.m), here = Array(12).fill(0); for (const e of lead) if (e.b > c.b - .01 && e.b < c.b + c.d - .01) here[pc(midi(e.n[0]))] += e.d; const M = here[pc(r + 4)], m = here[pc(r + 3)];
      const has3 = scale.includes(pc(r + 3)), has4 = scale.includes(pc(r + 4)), third = has4 && !has3 && M ? 4 : has3 && !has4 && m ? 3 : M > m ? 4 : m > M && m > .6 ? 3 : minor && r === pc(key + 7) ? 4 : has4 ? 4 : has3 ? 3 : 0;
      c.third = third; const tones = [r, ...(third ? [pc(r + third)] : []), pc(r + 7), ...(s.kind === 'Blues' ? [pc(r + 10)] : [])]; c.ms = tones.map(t => { let x = 55 + pc(t - 55); return x; }).sort((a, b) => a - b);
    }
    const chordAt = b => { let c = s.tl[0]; for (const x of s.tl) if (x.b <= b + .01) c = x; else break; return c; }, base = s.sections.find(q => q.play);
    const heavy = st === 'metal' || st === 'punk', soft = st === 'slow' || st === 'reggae' || s.kind === 'Folk' || (s.kind === 'Classical' && !heavy); let n = 0;
    s.sections.forEach((q, qi) => {
      const b0 = q.bar * B, end = q.name === 'End', intro = !q.play && !end && q.name !== 'Break', brk = q.name === 'Break'; if (q.play) n++;
      const lift = /chorus|high|lift|storm|shout|solo|finale|peak|climb|tidings|bells above|ride 2|rockets|fast|turnaround/i.test(q.name), E = intro ? 0 : brk ? .5 : Math.min(3, 1 + (lift || (n % 2 === 0 && !/to [AD]/.test(q.name)) ? 1 : 0) + (q.again ? 1 : 0));
      if (end) { const c = chordAt(b0); P(b0, 'crash'); P(b0, 'kick'); P(b0, 'gtr', { m: c.m, d: B }); P(b0, 'bass', { m: c.m - 12, d: B }); P(b0, 'pad', { ms: c.ms, d: B }); P(b0, 'piano', { ms: [c.m, ...c.ms], d: B }); return; }
      for (let i = 0; i < q.bars; i++) {
        const b = b0 + i * B, lastBar = i === q.bars - 1; drums(b, E, i, lastBar);
        const cs = s.tl.filter(c => c.b > b - .01 && c.b < b + B - .01);
        cs.forEach((c, j) => { const next = chordAt(c.b + c.d + .05); bass(c, E, next); guitar(c, E); keys(c, E, i, brk || intro); });
      }
      // twin lead: a third above the tune in the loudest parts
      if (E >= 3 && (heavy || s.kind === 'Rock' || s.kind === 'Metal')) for (const e of lead) if (e.b > b0 - .01 && e.b < b0 + q.bars * B - .01 && e.d >= .5) { const m = midi(e.n[0]), k = scale.indexOf(pc(m)); if (k < 0) continue; P(e.b, 'harm', { d: e.d, n: [m + pc(scale[(k + 2) % 7] - scale[k])] }); }
    });
    function drums(b, E, i, lastBar) {
      const D = (k, v, ...t) => t.forEach(x => P(b + x, k, { v })), fill = lastBar && E > 0, cut = fill ? (B === 3 ? 2 : 3) : 99, H = (step, v) => { for (let x = 0; x < B - .01 && x < cut; x += step) P(b + x, E >= 2 && !swing ? 'ride' : 'hat', { v: near(x % 1, 0) ? v : v * .6 }); };
      if (i === 0 && E >= 1) D('crash', .8, 0); else if (E >= 3 && i % 4 === 0) D('crash', .6, 0);
      if (E < 1) { for (let x = 0; x < B; x++) P(b + x, 'hat', { v: .5 }); D('kick', .7, 0); if (lastBar) D('snare', .5, B - 1, B - .5, B - .25); return; }
      const low = (...t) => D('kick', 1, ...t.filter(x => x < cut)), up = (v, ...t) => D('snare', v, ...t.filter(x => x < cut));
      if (B === 3) { H(st === 'slow' ? 1 : .5, .7); low(0, ...(E >= 2 ? [1.5] : [])); st === 'slow' ? up(1, 2) : up(.9, 1, 2); }
      else if (st === 'punk') { H(.5, .8); low(0, 1, 1.5, 2, 3); up(1, .5, 1.5, 2.5, 3.5); }
      else if (st === 'metal') { H(E >= 2 ? 1 : .5, .8); low(...(E >= 2 ? [0, .25, .5, .75, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3.5, 3.75] : [0, .5, .75, 1.5, 2, 2.5, 2.75, 3.5])); up(1, 1, 3); }
      else if (swing) { for (let x = 0; x < 4 && x < cut; x++) { P(b + x, E >= 2 ? 'ride' : 'hat', { v: .8 }); P(b + x + half, E >= 2 ? 'ride' : 'hat', { v: .45 }); } low(0, 1 + half, 2); up(1, 1, 3); }
      else if (st === 'funk') { H(.25, .6); low(0, .75, 1.75, 2.5); up(1, 1, 3); up(.3, 1.75, 2.25); }
      else if (st === 'reggae') { H(.5, .7); low(2); up(.9, 2); if (E >= 2) low(0); }
      else if (st === 'half') { H(E >= 2 ? 1 : .5, .7); low(0, .75, 2.5); up(1, 2); }
      else { H(.5, .8); low(0, 2, 2.5, ...(i % 2 ? [1.5] : [])); up(1, 1, 3); if (E >= 2) up(.3, 3.75); }
      if (E >= 3) for (let x = .5; x < B; x++) P(b + x, 'shaker', { v: .8 });
      if (fill) { const t = B - cut, notes = swing ? [0, 1 / 3, 2 / 3] : E >= 2 ? [0, .25, .5, .75] : [0, .5, .75], toms = [57, 52, 47, 43]; for (let k = 0; k < t; k++) notes.forEach((x, z) => z === 0 && k === 0 ? P(b + cut, 'snare', { v: .9 }) : P(b + cut + k + x, 'tom', { m: toms[Math.min(3, z + k)], v: .9 })); P(b + cut, 'kick', { v: .8 }); }
    }
    function bass(c, E, next) {
      const r = c.m - 12, f = c.third || 7, o = (t, m, d, v = 1) => t < c.d - .01 && P(c.b + t, 'bass', { m, d: Math.min(d, c.d - t), v }), to = next.m - 12, lead2 = to === r ? r + 7 : to + (to > r ? -1 : 1);
      if (E < 1) return o(0, r, c.d * .95);
      if (swing) { const w = [0, f, 7, 9, 10, 9, 7, f]; for (let t = 0; t < c.d; t++) { const k = (Math.round(c.b) + t) % 4 + (E >= 2 && (Math.round(c.b / 4)) % 2 ? 4 : 0); o(t, r + w[k], .62); if (E >= 2) o(t + half, r + w[k], .3, .7); } return; }
      if (st === 'slow' || st === 'half') { o(0, r, 1.4); if (B === 3) { o(2, r + 7, .95); } else { o(1.5, r, .5); o(2, r + (E >= 2 ? 12 : 7), 1.4); o(3.5, lead2, .5); } return; }
      if (st === 'funk') { for (const [t, m, d] of [[0, 0, .4], [.75, 0, .2], [1.5, 12, .2], [1.75, 10, .2], [2.5, 0, .4], [3, 7, .3], [3.5, 10, .4]]) o(t, r + m, d); return; }
      if (st === 'reggae') { for (const [t, m, d] of [[0, 0, .9], [1.5, 0, .4], [2, f, .9], [3, 7, .9]]) o(t, r + m, d); return; }
      if (B === 3) { o(0, r, .95); o(1, r + 7, .9); o(2, E >= 2 ? r + 12 : r + 7, .45); o(2.5, lead2, .45); return; }
      for (let t = 0; t < c.d - .01; t += .5) { const lastE = t > c.d - .6 && c.d >= 2; o(t, lastE ? lead2 : E >= 2 && near(t % 2, 1.5) ? r + 12 : r, .44, near(t % 1, 0) ? 1 : .85); }
    }
    function guitar(c, E) {
      const g = (t, k, d, v = 1) => t < c.d - .01 && P(c.b + t, k, { m: c.m, d: Math.min(d, c.d - t), v }); if (E < 1) { if (heavy) g(0, 'gtr', c.d * .97, .8); return; }
      if (swing) { for (let t = 0; t < c.d; t++) { const m = t % 2 ? 9 : 7; P(c.b + t, 'gtr', { m: c.m, up: m, d: .6, v: .7 }); P(c.b + t + half, 'gtr', { m: c.m, up: m, d: .28, v: .6 }); } return; }
      if (st === 'reggae') return; if (st === 'funk') { for (const t of [.5, .75, 1.5, 2.25, 2.75, 3.5]) g(t, 'gtr', .14, .7); return; }
      if (E >= 2) { if (c.d >= 4) { g(0, 'gtr', 1.45); g(1.5, 'gtr', .95); g(2.5, 'gtr', 1.45); } else if (B === 3) { g(0, 'gtr', 1.95); g(2, 'gtr', .95); } else g(0, 'gtr', c.d * .97); return; }
      if (soft || st === 'half') { g(0, 'gtr', c.d * .97, .8); return; }
      const step = st === 'metal' ? .25 : .5; for (let t = 0; t < c.d - .01; t += step) if (!(st === 'metal' && near(t % 1, .25))) g(t, 'chug', step * .8, near(t % 1, 0) ? 1 : .75);
    }
    function keys(c, E, bar, solo) {
      const up = c.ms.map(m => m + 12), arp = [c.ms[0], ...c.ms.slice(1), up[0], ...up.slice(1)];
      if (st === 'reggae') { for (let t = .5; t < c.d; t++) P(c.b + t, 'organ', { ms: c.ms, d: .28, v: 1.2 }); if (E < 2) return; }
      if (s.kind === 'Blues') { for (const t of E >= 2 ? [0, 1 + half, 3] : [1, 3]) if (t < c.d) P(c.b + t, 'piano', { ms: c.ms, d: .5, v: .8 }); if (E >= 2) P(c.b, 'organ', { ms: c.ms, d: c.d * .97, v: .6 }); return; }
      if (solo || (E === 1 && soft)) { const seq = B === 3 ? [0, 2, 3, 4, 3, 2] : [0, 2, 3, 2, 4, 2, 3, 2]; for (let t = 0, k = 0; t < c.d - .01; t += .5, k++) P(c.b + t, 'piano', { ms: [arp[seq[k % seq.length] % arp.length]], d: 1.2, v: k % 2 ? .7 : 1 }); if (solo) P(c.b, 'pad', { ms: c.ms, d: c.d, v: .8 }); return; }
      if (E >= 2) { P(c.b, soft || st === 'half' || s.kind === 'Metal' ? 'pad' : 'organ', { ms: c.ms, d: c.d * .99, v: E >= 3 ? 1 : .8 }); if (soft) for (let t = 0; t < c.d; t++) P(c.b + t, 'piano', { ms: t % 2 ? c.ms.slice(1) : [c.m, c.ms[0]], d: .9, v: .8 }); if (E >= 3 && !soft) for (let t = 0; t < c.d - .01; t += .5) P(c.b + t, 'bell', { ms: [up[[0, 2, 1, 2][Math.round(t * 2) % 4] % up.length]], d: .5, v: .7 }); }
    }
    s.band = out.sort((a, b) => a.b - b.b); s.minor = minor; return s;
  }
  // Learning ladder. Each note gets the level it joins at: 1-2 one string, 3 two strings, 4 three strings, 5 all strings, 6 everything.
  const SHARE = [0, .22, .36, .52, .7, .86, 1], STRINGS = [0, 1, 1, 2, 3, 6, 6];
  function ladder(notes, s) {
    const B = s.bpb, all = Array(6).fill(0); for (const e of notes) { all[e.n[0].s]++; e.need = 4; }
    for (const q of s.sections) {
      const b0 = q.bar * B, own = notes.filter(e => e.b > b0 - .01 && e.b < b0 + q.bars * B - .01); if (!own.length) continue; if (!q.play) { for (const e of own) e.need = q.name === 'End' ? 1 : 4; continue; }
      const cnt = Array(6).fill(0); own.forEach(e => cnt[e.n[0].s]++); const order = [0, 1, 2, 3, 4, 5].sort((a, b) => cnt[b] + all[b] / notes.length * own.length * .4 * !!cnt[b] - cnt[a] - all[a] / notes.length * own.length * .4 * !!cnt[a]);
      for (let w = 0; w < q.bars; w += 2) {
        const l = own.filter(e => e.b > b0 + w * B - .01 && e.b < b0 + (w + 2) * B - .01), got = [], left = [...l]; l.forEach(e => e.need = 6);
        const val = e => { const p = e.b % B, on = p % 1; return (near(p, 0) || near(p, B) ? 4 : B === 4 && near(p, 2) ? 3 : near(on, 0) || near(on, 1) ? 2 : near(on, .5) ? 1 : .5) + Math.min(e.d, 2) * .6 + Math.min(2, ...got.map(g => Math.abs(g.b - e.b))) * .6; };
        for (let L = 1; L <= 5; L++) { const ok = new Set(order.slice(0, STRINGS[L])), goal = Math.max(1, Math.round(l.length * SHARE[L])); while (got.length < goal) { const c = left.filter(e => ok.has(e.n[0].s)); if (!c.length) break; const e = c.reduce((a, b) => val(b) > val(a) + 1e-9 ? b : a); e.need = L; got.push(e); left.splice(left.indexOf(e), 1); } }
      }
    }
  }
  // Names every chord and joins repeats, so the screen can show "Am, then F".
  const nameChords = (tl, blues) => tl.reduce((o, c) => { const name = c.name || Chords.nameOf(c.m, blues ? '7' : c.third === 3 ? 'm' : c.third === 4 ? '' : '5'), p = o[o.length - 1]; if (p && p.name === name && Math.abs(p.b + p.d - c.b) < .01) p.d += c.d; else o.push({ b: c.b, d: c.d, name }); return o; }, []);
  // Rhythm part made of real chords. Levels: 1 root note once a bar, 2 twice, 3 power chords, 4 three strings, 5 full chords, 6 on every beat.
  // Strums for a list of chords. Level 6 adds the strums between the beats, where the hand comes back up.
  function chordPart(chords, bpb, bpm = 100) {
    const out = [], half = bpb === 4 ? 2 : bpb, ups = bpb > 2 && bpm <= 140;
    for (const c of chords) for (let o = 0; o < c.d - .01; o++) {
      const at = (c.b + o) / bpb, bar = Math.abs(at - Math.round(at)) < .01, need = o === 0 || bar ? 1 : bpb === 4 && o % half === 0 ? 2 : 6, x = { d: Math.min(half, c.d - o), n: Chords.chord(c.name).n, ch: c.name };
      out.push({ b: c.b + o, ...x, need }); if (ups && !bar && c.d - o > .9) out.push({ b: c.b + o + .5, ...x, d: .5, need: 6 });
    }
    return out;
  }
  // Which way the picking hand moves: down on the beat, up between beats. With four notes in a beat it goes down, up, down, up.
  function strokes(notes, bpb) {
    const near = (x, y) => Math.abs(x - y) < .06, fr = n => { const f = n.b - Math.floor(n.b + .04); return f < 0 ? 0 : f; }, bars = new Map(); for (const n of notes) { const k = Math.floor((n.b + .04) / bpb), l = bars.get(k); l ? l.push(n) : bars.set(k, [n]); }
    for (const l of bars.values()) { const f = l.map(fr), four = f.some(x => near(x, .25) || near(x, .75)), three = f.some(x => near(x, 1 / 3)); l.forEach((n, i) => { const x = f[i]; n.up = four ? Math.round(x * 4) % 2 === 1 : three ? near(x, 1 / 3) : x > .3; }); }
    return notes;
  }
  const api = { full, twice, ladder, nameChords, chordPart, strokes }; if (typeof module !== 'undefined') module.exports = api; else root.Arrange = api;
})(this);
