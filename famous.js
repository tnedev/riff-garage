// Famous songs, played along to the artist's own video on YouTube. Only chord names and lengths are kept here:
// no recordings, words, melodies or tabs. loop: chord:beats. whole: the same loop runs through the entire song.
(function (root) {
  const isNode = typeof module !== 'undefined', Chords = isNode ? require('./chords.js') : root.Chords, Arrange = isNode ? require('./arrange.js') : root.Arrange;
  const L = [
    ['zombie', 'Zombie', 'The Cranberries', '6Ejga4kJUts', 83, 'Em:4 C:4 G:4 D:4', 1, 1],
    ['withor', 'With or Without You', 'U2', 'ujNeHIo7oTE', 110, 'D:4 A:4 Bm:4 G:4', 2, 1],
    ['horse', 'A Horse with No Name', 'America', 'na47wMFfQCo', 123, 'Em:4 D:4', 1, 1],
    ['knockin', "Knockin' on Heaven's Door", 'Bob Dylan', 'rm9coqlk8fY', 70, 'G:2 D:2 Am:4 G:2 D:2 C:4', 1, 1],
    ['sweethome', 'Sweet Home Alabama', 'Lynyrd Skynyrd', '-p8GXZcdrIk', 98, 'D:2 C:2 G:4', 1, 1],
    ['savetonight', 'Save Tonight', 'Eagle-Eye Cherry', 'Nntd2fgMUYw', 120, 'Am:2 F:2 C:2 G:2', 2, 1],
    ['wildthing', 'Wild Thing', 'The Troggs', 'bLJkrOYHNw8', 105, 'A:2 D:2 E:2 D:2', 1, 0],
    ['twist', 'Twist and Shout', 'The Beatles', '2RicaUqd9Hg', 125, 'D:2 G:2 A:4', 1, 1],
    ['standbyme', 'Stand by Me', 'Ben E. King', 'pKtLNYNWbBw', 118, 'A:8 F#m:8 D:4 E:4 A:8', 2, 1],
    ['dreams', 'Dreams', 'Fleetwood Mac', 'O5ugW4-BstE', 120, 'F:4 G:4', 2, 1],
    ['risingsun', 'House of the Rising Sun', 'The Animals', 'VixdIglCZXk', 78, 'Am:2 C:2 D:2 F:2 Am:2 C:2 E:4 Am:2 C:2 D:2 F:2 Am:2 E:2 Am:2 E:2', 2, 1, 2],
    ['chasing', 'Chasing Cars', 'Snow Patrol', 'GemKqzILV4w', 104, 'A:8 E:8 D:8 A:8', 1, 1],
    ['heyjoe', 'Hey Joe', 'The Jimi Hendrix Experience', 'rXwMrBb2x1Q', 83, 'C:2 G:2 D:2 A:2 E:8', 2, 1],
    ['letitbe', 'Let It Be', 'The Beatles', 'QDYfEBY9NM4', 71, 'C:2 G:2 Am:2 F:2 C:2 G:2 F:2 C:2', 2, 0],
    ['island', 'Island in the Sun', 'Weezer', 'erG5rgNYSdk', 115, 'Em:2 Am:2 D:2 G:2', 1, 0],
    ['passenger', 'The Passenger', 'Iggy Pop', '-fWw7FE9tTo', 136, 'Am:2 F:2 C:2 G:2 Am:2 F:2 C:2 E:2', 2, 1],
    ['freeworld', "Rockin' in the Free World", 'Neil Young', 'TnAgc1kgvLc', 133, 'Em:4 D:2 C:2', 1, 0],
    ['bornusa', 'Born in the U.S.A.', 'Bruce Springsteen', 'EPhWR4d3FJQ', 122, 'B:16 E:16', 2, 1],
    ['teenspirit', 'Smells Like Teen Spirit', 'Nirvana', 'hTWKbfoikeg', 117, 'F5:2 Bb5:2 Ab5:2 C#5:2', 2, 1],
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
  const FAMOUS = L.map(([id, title, by, yt, bpm, loop, diff, whole, bpb = 4]) => ({ id: 'f-' + id, title, by, yt, bpm, diff, whole: !!whole, bpb, kind: 'Famous', loop: loop.split(' ').map(c => { const [name, d] = c.split(':'); Chords.chord(name); return { name, d: +d }; }) }));
  // Turns taps on the beat into a tempo and a starting point. taps: video times. bpm: the usual tempo of the record.
  function fitTaps(taps, bpm) {
    const gaps = taps.slice(1).map((t, i) => t - taps[i]).sort((a, b) => a - b), g = gaps[gaps.length >> 1], idx = [0]; for (let i = 1; i < taps.length; i++) idx.push(idx[i - 1] + Math.max(1, Math.round((taps[i] - taps[i - 1]) / g)));
    const n = taps.length, mi = idx.reduce((a, b) => a + b) / n, mt = taps.reduce((a, b) => a + b) / n, sxx = idx.reduce((a, i) => a + (i - mi) ** 2, 0); let spb = idx.reduce((a, i, k) => a + (i - mi) * (taps[k] - mt), 0) / sxx;
    const err = Math.sqrt(taps.reduce((a, t, k) => a + (t - mt - spb * (idx[k] - mi)) ** 2, 0) / n); let x = 1;
    for (const m of [1, .5, 2]) { const known = 60 / bpm * m; if (Math.abs(spb / known - 1) < .06) { const wT = sxx / Math.max(err, .012) ** 2, wK = 1 / (known * .006) ** 2; spb = (spb * wT + known * wK) / (wT + wK); x = m === 1 ? 1 : 1 / m; break; } }
    return { at: mt - mi * spb, spb: spb * x, err }; // tapping at half or double speed still gives the record's own beat
  }
  const api = { FAMOUS, make, fitTaps }; if (isNode) module.exports = api; else root.Famous = api;
})(this);
