// Checks every chart's structure and prints each tune's notes so it can be read against the real melody. Run: node test_songs.js
const { SONGS, OPEN } = require('./songs.js'), D = require('./detector.js'); let bad = 0; const ids = new Set();
for (const s of SONGS) { if (ids.has(s.id)) { bad++; console.log('duplicate', s.id); } ids.add(s.id);
  for (const l of s.levels) { let end = -1; for (const e of l.notes) { if (e.b < end - .02 && !l.chords) { bad++; console.log('overlap', s.id, l.name, e.b); } end = e.b + e.d; if (e.b + e.d > s.bars * s.bpb + .02) { bad++; console.log('past end', s.id, l.name); } for (const n of e.n) if (!(n.s >= 0 && n.s < 6 && n.f >= 0 && n.f <= 12)) { bad++; console.log('bad note', s.id, e); } } }
  for (const l of s.levels) { // learning ladder: strings only ever get added, every section has something to play from level 1
    const inQ = (e, q) => e.b > q.bar * s.bpb - .01 && e.b < (q.bar + q.bars) * s.bpb - .01, qs = s.sections.filter(q => q.play), sh = [], st = [];
    if (l.chords) { let e0 = 0; for (const e of l.notes) { if (e.need < 1 || e.need > 6) bad++; e0 += e.need === 1; } if (!e0) { bad++; console.log('no easy chords', s.id); } continue; }
    for (let L = 1; L <= 6; L++) { const m = l.notes.filter(e => e.need <= L); sh.push(Math.round(100 * m.length / l.notes.length)); st.push(Math.max(...qs.map(q => new Set(m.filter(e => inQ(e, q)).map(e => e.n[0].s)).size))); }
    if (sh[5] !== 100 || st[0] > 1 || st[1] > 1 || st[2] > 2 || st[3] > 3) { bad++; console.log('ladder wrong', s.id, l.name, sh.join('/'), st.join('/')); }
    for (const q of qs) if (!l.notes.some(e => e.need === 1 && inQ(e, q))) { bad++; console.log('nothing to play at level 1', s.id, l.name, q.name); }
    if (process.argv[2] === 'ladder') console.log(s.id.padEnd(9), l.name.padEnd(16), 'notes % by level', sh.join(' / ').padEnd(32), 'strings', st.join(' / '));
  }
  { const have = new Set(s.band.map(e => e.k)); for (const k of ['kick', 'snare', 'bass', 'gtr']) if (!have.has(k) && !(k === 'gtr' && s.style === 'reggae')) { bad++; console.log('band is missing', k, s.id); } for (const e of s.band) if (!(e.b >= 0 && e.b < s.bars * s.bpb) || [e.m, e.d, e.v, ...(e.ms || []), ...(e.n || [])].some(x => x !== undefined && !Number.isFinite(x))) { bad++; console.log('bad band event', s.id, JSON.stringify(e)); break; } }
  const l = s.levels.find(l => !/Rhythm/.test(l.name)), done = new Set(); if (process.argv[2] && process.argv[2] !== 'ladder') console.log(`\n${s.title} | ${s.bpm} bpm, ${s.bars} bars, ${Math.round(s.length)} s | ${s.levels.map(l => l.name + ' ' + l.notes.length).join(', ')}`);
  if (process.argv[2] && (process.argv[2] === 'notes' || process.argv.slice(2).includes(s.id))) for (const q of s.sections.filter(q => q.play)) { const t = l.notes.filter(e => e.b >= q.bar * s.bpb - .01 && e.b < (q.bar + q.bars) * s.bpb - .01).map(e => D.name(OPEN[e.n[0].s] + e.n[0].f).replace(/\d/, '')).join(' '); if (!done.has(t)) console.log('  ' + q.name + ': ' + t); done.add(t); } }
console.log(bad ? `\n${bad} problems` : `\nAll ${SONGS.length} songs OK`); process.exitCode = bad ? 1 : 0;
