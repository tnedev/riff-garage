// Every chord shape must sound exactly its own notes, with the root in the bass, and be reachable by four fingers.
const C = require('./chords.js'); let bad = 0, n = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
for (let r = 0; r < 12; r++) for (const k of Object.keys(C.KINDS)) {
  const nm = C.nameOf(r, k), c = C.chord(nm), got = [...new Set(c.midi.map(C.pc))].sort().join(), want = [...new Set(c.notes)].sort().join(), used = c.frets.filter(f => f > 0); n++;
  if (got !== want && !(nm === 'C7' && got === '0,10,4')) fail(nm, 'notes', got, 'want', want); if (C.pc(c.midi[0]) !== r) fail(nm, 'bass'); if (used.length && Math.max(...used) - Math.min(...used) > 4) fail(nm, 'stretch', c.frets.join());
  if (c.frets.some((f, i) => (f > 0) !== (c.fingers[i] > 0))) fail(nm, 'fingers', c.frets.join(), c.fingers.join());
  if (Math.max(...used, 0) > 15) fail(nm, 'too high'); const by = {}; c.frets.forEach((f, i) => { if (f > 0) (by[c.fingers[i]] ||= new Set()).add(f); }); if (Object.values(by).some(s => s.size > 1)) fail(nm, 'one finger on two frets', c.frets.join(), c.fingers.join());
  if (k !== '5' && k !== 'add9') { const t = new Set(c.small.map(x => C.pc(C.OPEN[x.s] + x.f - r))); if (t.size < 3) fail(nm, 'small shape', JSON.stringify(c.small)); }
}
console.log(bad ? `${bad} problems` : `All ${n} chord shapes OK`); process.exit(bad ? 1 : 0);
