// Chords: names, notes, finger shapes and diagrams. Runs in the browser and in Node tests.
(function (root) {
  const OPEN = [40, 45, 50, 55, 59, 64], SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const COMMON = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; // the spelling guitarists usually write
  const KINDS = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 4, 7, 14] };
  const SAY = { '': 'major', m: 'minor', 5: 'power chord', 7: 'seventh', m7: 'minor seventh', maj7: 'major seventh', sus2: 'sus2', sus4: 'sus4', add9: 'add9' };
  // Low E to high e. x = do not play. Second value: fingers (1 index to 4 little).
  const SHAPES = {
    C: ['x32010', '032010'], A: ['x02220', '001230'], G: ['320003', '210003'], E: ['022100', '023100'], D: ['xx0232', '000132'], F: ['133211', '134211'], B: ['x24442', '012341'],
    Am: ['x02210', '002310'], Em: ['022000', '023000'], Dm: ['xx0231', '000231'], Bm: ['x24432', '013421'],
    A7: ['x02020', '002030'], E7: ['020100', '020100'], D7: ['xx0212', '000213'], G7: ['320001', '320001'], C7: ['x32310', '032410'], B7: ['x21202', '021304'],
    Am7: ['x02010', '002010'], Em7: ['022030', '023040'], Dm7: ['xx0211', '000211'], Cmaj7: ['x32000', '032000'], Fmaj7: ['xx3210', '003210'], Amaj7: ['x02120', '002130'], Dmaj7: ['xx0222', '000111'], Gmaj7: ['320002', '320001'],
    Dsus4: ['xx0233', '000134'], Dsus2: ['xx0230', '000130'], Asus4: ['x02230', '002340'], Asus2: ['x02200', '002300'], Esus4: ['022200', '023400'], Cadd9: ['x32030', '032040'],
  };
  // Movable shapes, written as if the root were open: [on the low E string, on the A string]
  const MOVE = { '': ['022100', 'x02220', '134211', '013331'], m: ['022000', 'x02210', '134111', '013421'], 5: ['022xxx', 'x022xx', '134000', '013400'], 7: ['020100', 'x02020', '131211', '013141'], m7: ['020000', 'x02010', '131111', '013121'], maj7: ['021100', 'x02120', '132411', '013241'], sus4: ['022200', 'x02230', '134411', '013341'], sus2: [null, 'x02200', null, '013411'], add9: [null, 'x02420', null, '013241'] };
  const pc = m => ((m % 12) + 12) % 12, cache = {};
  function parse(name) { const m = /^([A-G])([#b]?)(maj7|m7|sus2|sus4|add9|m|7|5)?$/.exec(name); if (!m) throw new Error('Unknown chord ' + name); const r = pc(SHARP.indexOf(m[1]) + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)); return { root: r, kind: m[3] || '' }; }
  const nameOf = (r, kind = '') => COMMON[pc(r)] + kind;
  // Everything about one chord: frets, fingers, the notes to play and easier versions of it.
  function chord(name) {
    if (cache[name]) return cache[name]; const { root: r, kind } = parse(name), nm = nameOf(r, kind); let fr, fi, barre = 0;
    if (SHAPES[name] || SHAPES[nm]) { const [a, b] = SHAPES[name] || SHAPES[nm]; fr = [...a].map(x => x === 'x' ? -1 : +x); fi = [...b].map(Number); if (/^(F|B|Bm)$/.test(nm)) barre = nm === 'F' ? 1 : 2; }
    else { const [e, a, ef, af] = MOVE[kind], fe = pc(r - 4), fa = pc(r - 9), onA = !e || fa < fe && !(kind === '5' && fe < 5), base = onA ? fa : fe, s = onA ? a : e; fr = [...s].map(x => x === 'x' ? -1 : +x + base); fi = [...(onA ? af : ef)].map(Number); if (base && kind !== '5') barre = base; if (!base) fi = fi.map((f, i) => fr[i] > 0 ? Math.max(1, f - 1) : 0); }
    const n = fr.map((f, s) => ({ s, f })).filter(x => x.f >= 0), notes = KINDS[kind].map(i => pc(r + i)), midi = n.map(x => OPEN[x.s] + x.f);
    const fing = q => q.map(x => fi[x.s]);
    // easier versions: just the root, a two-string power chord, and three neighbouring strings that still spell the chord
    const lowE = pc(r - 4), lowA = pc(r - 9), useA = lowA < lowE, rs = useA ? 1 : 0, rf = useA ? lowA : lowE, power = [{ s: rs, f: rf }, { s: rs + 1, f: rf + 2 }]; let small = n.slice(-3);
    for (const st of [3, 2, 1]) { const t = n.filter(x => x.s >= st && x.s < st + 3); if (t.length === 3 && KINDS[kind].slice(0, 3).every(i => t.some(x => pc(OPEN[x.s] + x.f - r - i) === 0))) { small = t; break; } }
    if (kind === '5') small = power;
    return cache[name] = { name, root: r, kind, say: `${name.replace(/(maj7|m7|sus2|sus4|add9|m|7|5)$/, '')} ${SAY[kind]}`, frets: fr, fingers: fi, barre, n, notes, midi, power, small, fing, rootNote: power[0] };
  }
  // How a chord is played at each level: 1-2 root note, 3 power chord, 4 three strings, 5-6 the full shape. An up strum catches the four thinnest strings.
  const atLevel = (name, L, up) => { const c = chord(name); return { whole: L >= 5 ? c.n : L === 4 ? c.small : null, n: L >= 5 ? (up && c.kind !== '5' ? c.n.slice(-4) : c.n) : L === 4 ? c.small : L === 3 ? c.power : [c.rootNote], strum: L >= 4 && c.kind !== '5', root: c.root }; };
  const noteName = (m, flat) => (flat ? FLAT : SHARP)[pc(m)];
  // Chord box, drawn at x, y in a w by h area. lit: {s} strings to highlight.
  function draw(c, x, y, w, h, ch, { col = '#f2e6d3', dim = '#b3a28f', dot = '#ffb054', title = true } = {}) {
    const size = Math.min(w / 6.6, h / (title ? 8.6 : 6.8)), gx = x + (w - size * 5) / 2, ty = y + (title ? size * 2.1 : size * .4), gy = ty + size * .9, used = ch.frets.filter(f => f > 0), hi = Math.max(...used, 0), base = hi <= 4 ? 1 : Math.min(...used), X = s => gx + s * size, T = (t, a, b, f, k, al = 'center') => { c.font = f; c.fillStyle = k; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, a, b); };
    if (title) T(ch.name, gx + size * 2.5, y + size * .95, `800 ${Math.round(size * 1.7)}px system-ui`, col);
    c.strokeStyle = dim; c.lineWidth = 1.5; for (let s = 0; s < 6; s++) { c.beginPath(); c.moveTo(X(s), gy); c.lineTo(X(s), gy + size * 5); c.stroke(); } for (let f = 0; f <= 5; f++) { c.beginPath(); c.moveTo(X(0), gy + f * size); c.lineTo(X(5), gy + f * size); c.stroke(); }
    if (base === 1) { c.fillStyle = col; c.fillRect(X(0) - 1, gy - 4, size * 5 + 2, 5); } else T(base, gx - size * .62, gy + size * .5, `700 ${Math.round(size * .72)}px system-ui`, col, 'right');
    if (ch.barre) { const l = ch.frets.findIndex(f => f === ch.barre), r = ch.frets.lastIndexOf(ch.barre), by = gy + (ch.barre - base + .5) * size; if (r > l) { c.fillStyle = dot; c.beginPath(); c.roundRect(X(l) - size * .36, by - size * .3, (r - l) * size + size * .72, size * .6, size * .3); c.fill(); } }
    ch.frets.forEach((f, s) => { if (f <= 0) return T(f < 0 ? '×' : '○', X(s), ty + size * .3, `700 ${Math.round(size * .72)}px system-ui`, f < 0 ? dim : col); const yy = gy + (f - base + .5) * size; c.fillStyle = dot; c.beginPath(); c.arc(X(s), yy, size * .4, 0, 7); c.fill(); if (ch.fingers[s]) T(ch.fingers[s], X(s), yy + 1, `800 ${Math.round(size * .56)}px system-ui`, '#231300'); });
  }
  const api = { atLevel, chord, parse, nameOf, noteName, draw, pc, KINDS, SAY, OPEN, SHARP, FLAT };
  if (typeof module !== 'undefined') module.exports = api; else root.Chords = api;
})(this);
