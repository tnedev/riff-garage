// Famous songs, played along to the original record on YouTube. Only chord names and lengths are kept here:
// no recordings, words, melodies or tabs. loop: chord:beats. whole: the same loop runs through the entire song.
(function (root) {
  const isNode = typeof module !== 'undefined', Chords = isNode ? require('./chords.js') : root.Chords, Arrange = isNode ? require('./arrange.js') : root.Arrange, TIMED = isNode ? require('./timings.js') : root.TIMED;
  // Songs without exact timings. The player taps the beat once and the chords repeat.
  const L = [
    ['horse', 'A Horse with No Name', 'America', 'na47wMFfQCo', 123, 'Em:4 D:4', 1, 1],
    ['knockin', "Knockin' on Heaven's Door", 'Bob Dylan', 'rm9coqlk8fY', 70, 'G:2 D:2 Am:4 G:2 D:2 C:4', 1, 1],
    ['savetonight', 'Save Tonight', 'Eagle-Eye Cherry', 'Nntd2fgMUYw', 120, 'Am:2 F:2 C:2 G:2', 2, 1],
    ['wildthing', 'Wild Thing', 'The Troggs', 'bLJkrOYHNw8', 105, 'A:2 D:2 E:2 D:2', 1, 0],
    ['dreams', 'Dreams', 'Fleetwood Mac', 'O5ugW4-BstE', 120, 'F:4 G:4', 2, 1],
    ['chasing', 'Chasing Cars', 'Snow Patrol', 'GemKqzILV4w', 104, 'A:8 E:8 D:8 A:8', 1, 1],
    ['heyjoe', 'Hey Joe', 'The Jimi Hendrix Experience', 'rXwMrBb2x1Q', 83, 'C:2 G:2 D:2 A:2 E:8', 2, 1],
    ['passenger', 'The Passenger', 'Iggy Pop', '-fWw7FE9tTo', 136, 'Am:2 F:2 C:2 G:2 Am:2 F:2 C:2 E:2', 2, 1],
    ['freeworld', "Rockin' in the Free World", 'Neil Young', 'TnAgc1kgvLc', 133, 'Em:4 D:2 C:2', 1, 0],
    ['bornusa', 'Born in the U.S.A.', 'Bruce Springsteen', 'EPhWR4d3FJQ', 122, 'B:16 E:16', 2, 1],
    ['creep', 'Creep', 'Radiohead', 'XFkzRNyygfk', 92, 'G:8 B:8 C:8 Cm:8', 3, 1],
    ['whatsup', "What's Up?", '4 Non Blondes', '6NXnxTNIWkc', 67, 'A:4 Bm:4 D:4 A:4', 2, 1],
    ['radioactive', 'Radioactive', 'Imagine Dragons', 'ktvTqknDobU', 136, 'Bm:4 D:4 A:4 E:4', 2, 1],
    ['getlucky', 'Get Lucky', 'Daft Punk', '5NV6Rdv1a3I', 116, 'Bm:4 D:4 F#m:4 E:4', 3, 1],
    ['believin', "Don't Stop Believin'", 'Journey', '1k8craCGpgs', 119, 'E:4 B:4 C#m:4 A:4 E:4 B:4 G#m:4 A:4', 3, 0],
    ['mymind', 'Where Is My Mind?', 'Pixies', '49FB9hhoO6c', 81, 'E:2 C#m:2 G#:2 A:2', 3, 0],
  ];
  const chordHint = 'Play the chords along with the real record';
  // sync: { at: video time of the first chord, spb: seconds per beat, x: chord length factor }. secs: length of the video.
  function make(f, sync, secs) {
    const x = sync?.x || 1, spb = sync?.spb || 60 / f.bpm, bpb = f.bpb, loop = f.loop.map(c => ({ ...c, d: c.d * x })), len = loop.reduce((a, c) => a + c.d, 0), total = Math.max(len, Math.floor(((secs || 240) - (sync?.at || 0) - 1) / spb)), tl = [];
    for (let b = 0, i = 0; b < total - .01; i++) { const c = loop[i % loop.length], d = Math.min(c.d, total - b); tl.push({ b, d, name: c.name }); b += d; }
    const chords = Arrange.nameChords(tl);
    return { ...f, spb, bpb, bars: Math.ceil(total / bpb), length: total * spb, loopLen: len, chords, band: [], sections: [{ name: 'Song', bar: 0, bars: Math.ceil(total / bpb), play: true }], levels: [{ name: 'Chords', hint: chordHint, notes: Arrange.chordPart(chords, bpb, 60 / spb), chords: true, backing: true }] };
  }
  const LOOPS = L.map(([id, title, by, yt, bpm, loop, diff, whole, bpb = 4]) => ({ id: 'f-' + id, title, by, yt, bpm, diff, whole: !!whole, bpb, kind: 'Famous', loop: loop.split(' ').map(c => { const [name, d] = c.split(':'); Chords.chord(name); return { name, d: +d }; }) }));
  // Songs from timings.js: every chord has the time it starts on the record, so the notes follow the band even when it speeds up.
  function timed(s) {
    const T = [], B = [], chords = []; let b = s.pre; for (const [t, name, n] of s.c) { T.push(t); B.push(b); if (name) chords.push({ b, d: n, name }); b += n; } T.push(s.secs); B.push(b); const N = T.length - 1;
    const map = (X, Y) => x => { let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (X[m] <= x) lo = m; else hi = m - 1; } return Y[lo] + (x - X[lo]) * (Y[lo + 1] - Y[lo]) / (X[lo + 1] - X[lo]); };
    const at = map(B, T), beat = map(T, B), bars = Math.ceil(b / s.bpb - .01), sections = [], parts = Arrange.nameChords(chords), n = Math.max(1, Math.round(bars / 16));
    for (let i = 0; i < n; i++) { const from = i * 16, to = i === n - 1 ? bars : from + 16, t = Math.max(0, at(from * s.bpb)); sections.push({ name: `Bars ${from + 1} to ${to} (${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')})`, bar: from, bars: to - from, play: parts.some(c => c.b >= from * s.bpb && c.b < to * s.bpb) }); }
    return { id: 'f-' + s.id, title: s.title, by: s.by, yt: s.yt, bpm: s.bpm, spb: 60 / s.bpm, bpb: s.bpb, diff: s.diff, kind: 'Famous', timed: true, bars, length: s.secs, at, beat, chords: parts, band: [], sections, levels: [{ name: 'Chords', hint: chordHint, notes: Arrange.chordPart(parts, s.bpb, s.bpm), chords: true, backing: true }] };
  }
  // The player taps on a few chord changes: how far is the video from the timings? taps: video times. ct: chords with their times.
  function fitChanges(taps, ct) {
    const cost = o => taps.reduce((a, t) => a + Math.min(.4, Math.min(...ct.map(c => Math.abs(t - o - c.t)))), 0) / taps.length + .004 * Math.abs(o); let best = 0; for (let o = -6; o <= 6; o += .02) if (cost(o) < cost(best)) best = o;
    return { off: best, err: cost(best) - .004 * Math.abs(best) };
  }
  // Turns taps on the beat into a tempo and a starting point. taps: video times. bpm: the usual tempo of the record.
  function fitTaps(taps, bpm) {
    const gaps = taps.slice(1).map((t, i) => t - taps[i]).sort((a, b) => a - b), g = gaps[gaps.length >> 1], idx = [0]; for (let i = 1; i < taps.length; i++) idx.push(idx[i - 1] + Math.max(1, Math.round((taps[i] - taps[i - 1]) / g)));
    const n = taps.length, mi = idx.reduce((a, b) => a + b) / n, mt = taps.reduce((a, b) => a + b) / n, sxx = idx.reduce((a, i) => a + (i - mi) ** 2, 0); let spb = idx.reduce((a, i, k) => a + (i - mi) * (taps[k] - mt), 0) / sxx;
    const err = Math.sqrt(taps.reduce((a, t, k) => a + (t - mt - spb * (idx[k] - mi)) ** 2, 0) / n); let x = 1;
    for (const m of [1, .5, 2]) { const known = 60 / bpm * m; if (Math.abs(spb / known - 1) < .06) { const wT = sxx / Math.max(err, .012) ** 2, wK = 1 / (known * .006) ** 2; spb = (spb * wT + known * wK) / (wT + wK); x = m === 1 ? 1 : 1 / m; break; } }
    return { at: mt - mi * spb, spb: spb * x, err }; // tapping at half or double speed still gives the record's own beat
  }
  const FAMOUS = [...TIMED.map(timed), ...LOOPS], api = { FAMOUS, make, fitTaps, fitChanges }; if (isNode) module.exports = api; else root.Famous = api;
})(this);
