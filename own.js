// The player's own music files. They are analysed and kept in this browser only; nothing is uploaded.
(function (root) {
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('garage', 1); r.onupgradeneeded = () => r.result.createObjectStore('music', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('music', mode), q = f(t.objectStore('music')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); };
  // Turns the analysis into a song. Beat 0 is the first bar line; real beat times are kept, so a live band that speeds up still fits.
  function song(r) {
    const { a } = r, o = a.one, n = a.beats.length, at = b => { const i = b + o, k = Math.max(0, Math.min(n - 2, Math.floor(i))); return a.beats[k] + (i - k) * (a.beats[k + 1] - a.beats[k]); }, beat = t => { let lo = 0, hi = n - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a.beats[m] <= t) lo = m; else hi = m - 1; } return lo - o + (t - a.beats[lo]) / (a.beats[lo + 1] - a.beats[lo]); };
    const chords = a.chords.map(c => ({ b: c.b - o, d: c.d, name: c.name })).map(c => c.b < 0 ? { ...c, d: c.d + c.b, b: 0 } : c).filter(c => c.d > .01), bars = Math.max(1, Math.floor((n - 1 - o) / 4)), hard = new Set(chords.map(c => c.name)), diff = Math.min(3, 1 + [...hard].filter(c => Chords.chord(c).barre).length), sections = [];
    for (let b = 0; b < bars; b += 16) { const t = Math.max(0, at(b * 4)), m = Math.min(16, bars - b); sections.push({ name: `Bars ${b + 1} to ${b + m} (${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')})`, bar: b, bars: m, play: true }); }
    return { id: r.id, own: true, title: r.title, by: 'Your file', kind: 'My music', diff: Math.min(3, diff), bpm: Math.round(a.bpm), spb: a.spb, bpb: 4, bars, length: at(bars * 4), chords, at, beat, blob: r.blob, band: [], sections, levels: [{ name: 'Chords', hint: 'Play the chords along with your own record', notes: Arrange.chordPart(chords, 4, a.bpm), chords: true, backing: true }] };
  }
  async function add(file, tell) {
    const buf = await file.arrayBuffer(), c = new OfflineAudioContext(1, 1, 44100); let x; try { x = await c.decodeAudioData(buf); } catch { throw new Error(`"${file.name}" is not a music file this browser can read. Try MP3, M4A, WAV, FLAC or OGG.`); } if (x.duration < 10) throw new Error('This file is too short to find chords in.'); if (x.duration > 900) throw new Error('This file is longer than 15 minutes. Pick a single song.');
    const m = x.getChannelData(0).slice(); for (let k = 1; k < x.numberOfChannels; k++) { const y = x.getChannelData(k); for (let i = 0; i < m.length; i++) m[i] += y[i]; }
    const w = new Worker('analyse-worker.js'), a = await new Promise((ok, no) => { w.onmessage = e => e.data.done ? ok(e.data.done) : tell(e.data.at); w.onerror = e => no(new Error('The song could not be analysed: ' + e.message)); w.postMessage({ x: m, sr: x.sampleRate }, [m.buffer]); }).finally(() => w.terminate());
    const r = { id: 'my-' + file.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) + '-' + file.size, title: file.name.replace(/\.[^.]+$/, '').replace(/^\d+[\s.\-_]+/, '').slice(0, 80), blob: file, a }; await tx('readwrite', s => s.put(r)); return song(r);
  }
  root.Own = { add, song, all: async () => (await tx('readonly', s => s.getAll())).map(song), remove: id => tx('readwrite', s => s.delete(id)) };
})(window);
