// Song data. Beats are quarter notes from the first bar. Tab notation: "A4" = A string, fret 4; "A0+D2" = both.
(function (root) {
  const STR = { E: 0, A: 1, D: 2, G: 3, B: 4, e: 5 }, OPEN = [40, 45, 50, 55, 59, 64];
  const parse = s => s.split('+').map(x => ({ s: STR[x[0]], f: +x.slice(1) }));
  // "A4 A4 A5:.5 -:1" -> events; default length 1 beat, "-" is a rest
  function line(text, start, len = 1) {
    let b = start; const out = [];
    for (const w of text.trim().split(/\s+/)) { const [n, d] = w.split(':'), dur = d ? (d[0] === 't' ? +d.slice(1) / 3 : +d) : len; if (n !== '-') out.push({ b, d: dur, n: parse(n) }); b += dur; }
    return out;
  }
  const power = ev => ev.map(e => ({ ...e, n: [e.n[0], { s: e.n[0].s + 1, f: e.n[0].f + 2 }] }));
  const drums = [], add = (list, ...e) => list.push(...e);

  /* ---- Ode to Joy (Beethoven, public domain), hard rock arrangement ---- */
  function ode() {
    const A1 = 'A4 A4 A5 A7  A7 A5 A4 A2  A0 A0 A2 A4  A4:1.5 A2:.5 A2:2';
    const A2 = 'A4 A4 A5 A7  A7 A5 A4 A2  A0 A0 A2 A4  A2:1.5 A0:.5 A0:2';
    const B = 'A2 A2 A4 A0  A2 A4:.5 A5:.5 A4 A0  A2 A4:.5 A5:.5 A4 A2  A0 A2 E0:2';
    const plan = [['Intro', 2], ['Theme 1', 4, A1, 'A A E E A A A E'], ['Theme 2', 4, A2, 'A A E E A A E A'], ['Bridge', 4, B, 'E A E A E F# B E'], ['Theme 3', 4, A2, 'A A E E A A E A'],
      ['Bridge, fast drums', 4, B, 'E A E A E F# B E'], ['Finale', 4, A2, 'A A E E A A E A'], ['End', 1]];
    const mel = [], band = [], sections = []; let bar = 0;
    for (const [name, bars, tab, ch] of plan) {
      sections.push({ name, bar, bars, play: !!tab });
      if (tab) mel.push(...line(tab, bar * 4));
      if (name === 'End') { mel.push({ b: bar * 4, d: 4, n: parse('A0') }); add(band, { b: bar * 4, k: 'crash' }, { b: bar * 4, k: 'kick' }, { b: bar * 4, k: 'gtr', m: 45, d: 4 }, { b: bar * 4, k: 'bass', m: 33, d: 4 }); }
      else for (let i = 0; i < bars; i++) rock(band, (bar + i) * 4, i === 0, /fast|Finale/.test(name));
      if (name === 'Intro') for (let i = 0; i < 16; i++) band.push({ b: i / 2, k: 'bass', m: 33, d: .45 }), i % 8 || band.push({ b: i / 2, k: 'gtr', m: 45, d: 4 });
      if (ch) ch.split(' ').forEach((c, i) => { const m = { A: 45, E: 40, 'F#': 42, B: 47 }[c], b = bar * 4 + i * 2; band.push({ b, k: 'gtr', m, d: 1.95 }); for (let q = 0; q < 4; q++) band.push({ b: b + q / 2, k: 'bass', m: m - 12, d: .45 }); });
      bar += bars;
    }
    return { id: 'ode', title: 'Ode to Joy', by: 'Beethoven, turned up loud', kind: 'Classical', diff: 1, bpm: 138, bars: bar, sections, band,
      levels: [{ name: 'Melody', hint: 'Single notes on the A string', notes: mel }, { name: 'Power chords', hint: 'Every note becomes a two-string power chord', notes: power(mel) }] };
  }
  function rock(o, b, crash, fast) {
    if (crash) o.push({ b, k: 'crash' });
    for (let i = 0; i < 8; i++) o.push({ b: b + i / 2, k: 'hat', v: i % 2 ? .6 : 1 });
    if (fast) for (let i = 0; i < 4; i++) o.push({ b: b + i, k: 'kick' }, { b: b + i + .5, k: 'snare', v: .85 });
    else o.push({ b, k: 'kick' }, { b: b + 1, k: 'snare' }, { b: b + 2, k: 'kick' }, { b: b + 2.5, k: 'kick' }, { b: b + 3, k: 'snare' });
  }

  /* ---- 12-bar boogie in A (traditional pattern) ---- */
  function blues() {
    const form = ['A', 'A', 'A', 'A', 'D', 'D', 'A', 'A', 'E', 'D', 'A', 'E'], R = { A: 1, D: 2, E: 0 }, M = { A: 45, D: 50, E: 40 }, SW = 2 / 3;
    const walkUp = [[0, 0], [0, 4], [1, 2], [1, 4]], walkDn = [[1, 5], [1, 4], [1, 2], [0, 4]];
    const walk = [], dbl = [], shuf = [], band = [], sections = [];
    for (let c = 0; c < 2; c++) {
      const o = 1 + c * 12;
      sections.push({ name: `Round ${c + 1}: start on A`, bar: o, bars: 4, play: true }, { name: `Round ${c + 1}: to D and back`, bar: o + 4, bars: 4, play: true }, { name: `Round ${c + 1}: turnaround`, bar: o + 8, bars: 4, play: true });
      form.forEach((ch, i) => {
        const b = (o + i) * 4, s = R[ch], second = [1, 3, 5, 7].includes(i), pat = i === 11 ? [[0, 0], [0, 0], [0, 4], [1, 2]] : second ? walkDn : walkUp;
        pat.forEach(([ds, f], q) => {
          const n = [{ s: s + ds, f }];
          walk.push({ b: b + q, d: .95, n }); dbl.push({ b: b + q, d: SW, n }, { b: b + q + SW, d: 1 - SW, n });
          const dy = [{ s, f: 0 }, { s: s + 1, f: q % 2 ? 4 : 2 }]; shuf.push({ b: b + q, d: SW, n: dy }, { b: b + q + SW, d: 1 - SW, n: dy });
          band.push({ b: b + q, k: 'hat' }, { b: b + q + SW, k: 'hat', v: .5 }, { b: b + q, k: 'bass', m: M[ch] - 12 + (q > 1 ? 7 : 0), d: .85 }, { b: b + q, k: q % 2 ? 'snare' : 'kick' });
          if (q % 2) band.push({ b: b + q, k: 'keys', ms: [M[ch] + 16, M[ch] + 22], d: .35 });
        });
        if (i % 4 === 0) band.push({ b, k: 'crash', v: .5 });
      });
    }
    for (let q = 0; q < 4; q++) band.push({ b: q, k: 'hat' }, { b: q, k: q % 2 ? 'snare' : 'kick' });
    const end = 25 * 4; [walk, dbl, shuf].forEach((l, i) => l.push({ b: end, d: 4, n: parse(i === 2 ? 'A0+D2' : 'A0') }));
    band.push({ b: end, k: 'crash' }, { b: end, k: 'kick' }, { b: end, k: 'bass', m: 33, d: 4 }, { b: end, k: 'keys', ms: [61, 67], d: 3 });
    return { id: 'blues', title: 'Boogie in A', by: '12-bar blues', kind: 'Blues', diff: 1, bpm: 112, bars: 26, sections: [{ name: 'Intro', bar: 0, bars: 1 }, ...sections, { name: 'End', bar: 25, bars: 1 }], band,
      levels: [{ name: 'Walking line', hint: 'One note per beat', notes: walk }, { name: 'Double time', hint: 'Same line, two notes per beat with swing', notes: dbl }, { name: 'Shuffle', hint: 'Two strings together, the classic blues rhythm', notes: shuf }] };
  }

  /* ---- Original hard rock riff in E ---- */
  function riff() {
    const easy = 'E0 E3 A0 A1  A0 E3 E0:2', full = 'E0:.5 E0:.5 E3:.5 E0:.5 A0:.5 E0:.5 A1:.5 A0:.5  E3:1 E0:1.5 E0:.5 E3:.5 E0:.5';
    const chor = 'E0:2 E3:2 A0:2 A3:1 A2:1  E0:2 E3:2 A5:2 A2:2', chPow = 'E0+A2:2 E3+A5:2 A0+D2:2 A3+D5:1 A2+D4:1  E0+A2:2 E3+A5:2 A5+D7:2 A2+D4:2';
    const plan = [['Intro', 2], ['Riff 1', 4, 0], ['Riff 2', 4, 0], ['Chorus', 4, 1], ['Riff 3', 4, 0], ['Last chorus', 4, 1], ['End', 1]];
    const L1 = [], L2 = [], band = [], sections = []; let bar = 0;
    for (const [name, bars, ch] of plan) {
      const b = bar * 4; sections.push({ name, bar, bars, play: ch !== undefined });
      if (ch === 0) for (let i = 0; i < 2; i++) { L1.push(...line(easy, b + i * 8)); L2.push(...line(full, b + i * 8)); }
      if (ch === 1) { L1.push(...line(chor, b)); L2.push(...line(chPow, b)); for (const e of line(chor, b)) band.push({ b: e.b, k: 'gtr', m: OPEN[e.n[0].s] + e.n[0].f, d: e.d * .97 }); }
      if (name === 'End') { L1.push({ b, d: 4, n: parse('E0') }); L2.push({ b, d: 4, n: parse('E0+A2') }); band.push({ b, k: 'crash' }, { b, k: 'kick' }, { b, k: 'gtr', m: 40, d: 4 }, { b, k: 'bass', m: 28, d: 4 }); }
      else for (let i = 0; i < bars; i++) {
        rock(band, b + i * 4, i === 0, false);
        for (let q = 0; q < 8; q++) { const t = b + i * 4 + q / 2, e = ch === 1 ? line(chor, b).filter(x => x.b <= t).pop() : null; band.push({ b: t, k: 'bass', m: e ? OPEN[e.n[0].s] + e.n[0].f - 12 : 28, d: .45 }); }
      }
      bar += bars;
    }
    return { id: 'riff', title: 'Backroad Engine', by: 'Original riff in E', kind: 'Rock', diff: 1, bpm: 116, bars: bar, sections, band,
      levels: [{ name: 'Easy riff', hint: 'One note per beat on two strings', notes: L1 }, { name: 'Full riff', hint: 'Driving eighth notes, power chords in the chorus', notes: L2 }] };
  }

  /* ---- Song builder: lead part in tab, one or two chords per bar, and a drum style ---- */
  const ROOT = { E: 'E0', F: 'E1', 'F#': 'E2', G: 'E3', 'G#': 'E4', A: 'A0', 'A#': 'A1', B: 'A2', C: 'A3', 'C#': 'A4', D: 'D0', 'D#': 'D1' };
  const chordNotes = c => { const r = parse(ROOT[c])[0]; return [r, { s: r.s + 1, f: r.f + 2 }]; }, midiOf = n => OPEN[n.s] + n.f;
  // Melodies written as note names ("A3 C#4:.5"): finds the easiest place on the neck for each note, keeping the hand still where it can.
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function place(text) {
    const w = text.split('|').map(t => t.trim().split(/\s+/)), all = w.flat().filter(t => t[0] !== '-'); let prev = null; const back = [];
    for (const t of all) {
      const [, l, a, o] = t.match(/^([A-G])([#b]?)(\d)/), m = 12 * (+o + 1) + STEP[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0), c = OPEN.map((q, s) => ({ s, f: m - q })).filter(q => q.f >= 0 && q.f <= 12); if (!c.length) throw Error('out of range ' + t);
      for (const q of c) { q.cost = q.f * .06; if (!prev) continue; let best = 1e9; for (const p of prev) { const d = Math.abs(p.f - q.f), move = p.f && q.f ? (d > 3 ? d * .8 : d * .15) : Math.max(p.f, q.f) > 4 ? .8 : .2, k = p.cost + move + Math.abs(p.s - q.s) * .25; if (k < best) { best = k; q.from = p; } } q.cost += best; }
      back.push(c); prev = c;
    }
    let q = prev.reduce((a, b) => b.cost < a.cost ? b : a); const pos = []; while (q) { pos.unshift(q); q = q.from; } let i = 0;
    return w.map(b => b.map(t => t[0] === '-' ? t : 'EADGBe'[pos[i].s] + pos[i++].f + (t.includes(':') ? t.slice(t.indexOf(':')) : '')).join(' ')).join('|');
  }
  // parts: [name, tab (bars split by |) or null, chords per bar ("A" or "A,E")]
  function build({ names, len = 1, bpb = 4, style = 'rock', parts, lead = 'Lead', leadHint = 'The tune, one note at a time', key, ...info }) {
    const mel = [], chords = [], tl = [], sections = []; let bar = 0;
    for (const [name, tab, ch] of [...parts, ['End', null, key]]) {
      const cs = ch.trim().split(/\s+/), n = cs.length, b0 = bar * bpb, end = name === 'End', intro = /^Intro/.test(name);
      if (tab) {
        const bars = (names ? place(tab) : tab).split('|'); if (bars.length !== n) throw Error(`${info.id} ${name}: ${bars.length} bars of tab, ${n} of chords`);
        bars.forEach((t, i) => { const sum = t.trim().split(/\s+/).reduce((a, w) => { const d = w.split(':')[1]; return a + (d ? (d[0] === 't' ? +d.slice(1) / 3 : +d) : len); }, 0); if (Math.abs(sum - bpb) > .01) throw Error(`${info.id} ${name} bar ${i + 1}: ${sum} beats, needs ${bpb}`); mel.push(...line(t, b0 + i * bpb, len)); });
      }
      if (end) { const c = chordNotes(key); mel.push({ b: b0, d: bpb, n: [c[0]] }); chords.push({ b: b0, d: bpb, n: c }); }
      cs.forEach((c, i) => { const two = c.split(','), slot = bpb / two.length; two.forEach((x, j) => { const cn = chordNotes(x), t = b0 + i * bpb + j * slot; tl.push({ b: t, d: slot, m: midiOf(cn[0]) }); if (intro || end) return; let o = 0; for (const d of slot === 4 ? [2, 2] : slot === 3 ? [2, 1] : [slot]) { chords.push({ b: t + o, d, n: cn }); o += d; } }); });
      sections.push({ name, bar, bars: n, play: !!tab && !intro }); bar += n;
    }
    const quick = mel.filter(e => e.b % 1 > .01 && e.b % 1 < .99).length > mel.length * .18;
    return { ...info, quick, style, tl, bpb, bars: bar, sections, levels: [{ name: lead, hint: leadHint, notes: mel }, { name: 'Rhythm chords', hint: 'Two-string power chords under the tune', notes: chords, backing: true }] };
  }

  const x2 = t => t + '|' + t;

  /* ---- Public-domain tunes, arranged for rock guitar ---- */
  const KING = 'E0 E2 E3 A0 A2 E3 A2:1|A1 E2 A1:1 A0 E1 A0:1|E0 E2 E3 A0 A2 E3 A2 D2|D0 A2 E3 A2 D0:2', KING2 = 'A2 A4 D0 D2 D4 D0 D4:1|D3 A4 D3:1 D2 A3 D2:1|A2 A4 D0 D2 D4 D0 D4 G4|G2 D4 D0 D4 G2:2';
  const king = build({ id: 'king', title: 'Mountain King', by: 'Grieg, as metal', kind: 'Metal', diff: 2, bpm: 112, len: .5, style: 'metal', key: 'E', parts: [['Intro', null, 'E E'], ['Creeping up', x2(KING), 'E A#,A E G E A#,A E G'], ['Higher', x2(KING2), 'B F,E B D B F,E B D'], ['Chase', x2(KING), 'E A#,A E G E A#,A E G']] });
  const HRS = 'G2:2 B0|B1:2 e0|B3 G2:2|G2:2 e5|e5:2 e3|e0:2 e0|e0:3|-:2 e5|e5:2 e5|e3:2 e0|B3:2 B1|G2:2 G2|B1:2 G2|B0:2 G1|G2:3|', HC = 'A C D F A C E E A C D F A E A E';
  const sun = build({ id: 'sun', title: 'House of the Rising Sun', by: 'Traditional', kind: 'Rock', diff: 2, bpm: 116, bpb: 3, key: 'A', parts: [['Intro', '-:3|-:2 G2', 'A E'], ['Verse 1', HRS + '-:2 G2', HC], ['Verse 2', HRS + '-:3', HC]] });
  const KORO = 'e0 B0:.5 B1:.5 B3 B1:.5 B0:.5|G2 G2:.5 B1:.5 e0 B3:.5 B1:.5|B0:1.5 B1:.5 B3 e0|B1 G2 G2:2', KORO2 = '-:.5 B3 e1:.5 e5 e3:.5 e1:.5|e0:1.5 B1:.5 e0 B3:.5 B1:.5|B0 B0:.5 B1:.5 B3 e0|B1 G2 G2:2';
  const koro = build({ id: 'koro', title: 'Korobeiniki', by: 'Russian folk song', kind: 'Folk', diff: 2, bpm: 126, key: 'A', parts: [['Intro', null, 'A A'], ['Part 1', x2(KORO), 'E A E A E A E A'], ['Part 2', x2(KORO2), 'D C E A D C E A'], ['Part 1 again', x2(KORO), 'E A E A E A E A'], ['Part 2, last time', KORO2, 'D C E A']] });
  const FE = 'e0 B4 e0 B0 B3 B1|G2:1 - A3 D2 G2|B0:1 - D2 G1 B0|B1:1 - D2 e0 B4|e0 B4 e0 B0 B3 B1|G2:1 - A3 D2 G2|B0:1 - D2 B1 B0|';
  const elise = build({ id: 'elise', title: 'Für Elise', by: 'Beethoven, with drums', kind: 'Classical', diff: 3, bpm: 84, bpb: 3, len: .5, key: 'A', parts: [['Intro', '-:3|-:2 e0 B4', 'A A'], ['Theme', FE + 'G2:1 - - e0 B4', 'A A E A A A E A'], ['Theme again', FE + 'G2:1 - B0 B1 B3', 'A A E A A A E A'], ['Bridge', 'e0:1.5 G0 e1 e0|B3:1.5 D3 e0 B3|B1:1.5 D2 B3 B1|B0:1 - D2 e0 B4', 'C G A E'], ['Last theme', FE + 'G2:3', 'A A E A A A E A']] });
  const fifth = build({ id: 'fifth', title: "Beethoven's Fifth", by: 'Beethoven, as metal', kind: 'Metal', diff: 2, bpm: 108, len: .5, key: 'E', parts: [['Intro', null, 'E E'], ['Fate knocks', x2('- A2 A2 A2 E3:2|- A0 A0 A0 E2:2'), 'E B E B'], ['Building', x2('- A2 A2 A2 E3 A3 A3 A3|A2 D5 D5 D5 D2:2|- A2 A2 A2 E2 A3 A3 A3|A2 G2 G2 G2 D4:2'), 'E E B B E E B B'], ['Storm', '- G4 G4 G2 D5 G4 G4 G2|D5 G4 G4 G2 D5:2|- D2 D2 D2 A3:2|- D2 D2 D2 A2:2', 'E E C B'], ['Fate again', x2('- A2 A2 A2 E3:2|- A0 A0 A0 E2:2'), 'E B E B']] });
  const T1 = 'A2 A2 A2:.5 A2 A2 A2:.5 A2 A2 D2:.5 D4:.5 G1:.5', T2 = 'A2 A2 A2:.5 A2 A2 D2:.5 G1 G1 D4:.5 D1:.5 A2:.5', T3 = 'D2 G1 G4:1 G2 G1 D4:.5 D2:.5 G1:.5 D2:.5', TELL = [T1, T2, T1, T3].join('|');
  const tell = build({ id: 'tell', title: 'William Tell Gallop', by: 'Rossini, at full speed', kind: 'Classical', diff: 3, bpm: 100, len: .25, style: 'punk', key: 'E', parts: [['Intro', null, 'E E'], ['Gallop 1', TELL, 'E B E B,E'], ['Gallop 2', TELL, 'E B E B,E'], ['Gallop 3', TELL, 'E B E B,E'], ['Gallop 4', TELL, 'E B E B,E']] });
  const GR = 'G0:2 B0:.5 G0:.5|B0:2 G2|G0:2 D2|D0:2 D0|G0:2 B0:.5 G0:.5|B0:2 G2|B3:3|B3:2 B0|B3:2 B0:.5 G0:.5|B0:2 G2|G0:2 D2|D0:2 D0|G0:2 B0:.5 G0:.5|B0:2 G2|G0:3|', GC = 'G G C G G G D D G G C G G D G G';
  const grace = build({ id: 'grace', title: 'Amazing Grace', by: 'Traditional power ballad', kind: 'Folk', diff: 1, bpm: 84, bpb: 3, style: 'slow', key: 'G', parts: [['Intro', '-:3|-:2 D0', 'G G'], ['Verse 1', GR + 'G0:2 D0', GC], ['Verse 2', GR + 'G0:3', GC]] });
  const ST = 'D2:4|- A0 A4 A5|D2:4|- A0 A4 A5|D2:2 A4:2|A0:2 A4:2|A2:4|- A4 A4 A2|A0:3 A0|A4:2 D2 D2|A5:4|-:2 A4 A5|D2:2 A4:2|A0:2 A2:2|A0:4|', SC = 'A A A A A A E E A A D D A E A A';
  const saints = build({ id: 'saints', title: 'When the Saints', by: 'Traditional', kind: 'Rock', diff: 1, bpm: 144, key: 'A', parts: [['Intro', '-:4|- A0 A4 A5', 'A A'], ['Verse 1', ST + '- A0 A4 A5', SC], ['Verse 2', ST + '-:4', SC]] });
  const DS = 'D2 D2:.5 D2:.5 D2 D2:.5 D2:.5|D2 A0 A3 D2|D0 D0:.5 D0:.5 D0 D0:.5 D0:.5|D0 E3 A2 D0|D2 D2:.5 D2:.5 D2 D2:.5 D2:.5|D2 D4 D5 G2|D5 D2 D0 A2|A0:2 A0:2', DR = 'D2:2 D2:1.5 D2:.5|D2 A0 A3 D2|D0:2 D0:1.5 D0:.5|D0 E3 A2 D0|D2:2 D2:1.5 D2:.5|D2 D4 D5 G2|D5 D2 D0 A2|A0:2 A0:2', DC = 'A A G G A A G A';
  const sailor = build({ id: 'sailor', title: 'Drunken Sailor', by: 'Sea shanty, as punk', kind: 'Folk', diff: 1, bpm: 132, style: 'punk', key: 'A', parts: [['Intro', null, 'A A'], ['Verse 1', DS, DC], ['Chorus 1', DR, DC], ['Verse 2', DS, DC], ['Chorus 2', DR, DC]] });
  const G1 = 'B1:2 B3|e0:1.5 e1:.5 e0|B3:2 B0|G0:1.5 G2:.5 B0|B1:2 G2|G2:1.5 G1:.5 G2|B0:2 G1|D2:2 G2|B1:2 B3|e0:1.5 e1:.5 e0|B3:2 B0|G0:1.5 G2:.5 B0|B1:1.5 B0:.5 G2|G1:1.5 D4:.5 G1|G2:3|G2:3', G2 = 'e3:3|e3:1.5 e2:.5 e0|B3:2 B0|G0:1.5 G2:.5 B0|B1:2 G2|G2:1.5 G1:.5 G2|B0:2 G1|D2:3|e3:3|e3:1.5 e2:.5 e0|B3:2 B0|G0:1.5 G2:.5 B0|B1:1.5 B0:.5 G2|G1:1.5 D4:.5 G1|G2:3|G2:3';
  const green = build({ id: 'green', title: 'Greensleeves', by: 'Traditional', kind: 'Folk', diff: 2, bpm: 120, bpb: 3, key: 'A', parts: [['Intro', '-:3|-:2 G2', 'A A'], ['Verse', G1, 'A A G G A A E E A A G G A E A A'], ['Chorus', G2, 'C C G G A A E E C C G G A E A A']] });
  const JB = 'A4 A4 A4:2|A4 A4 A4:2|A4 D2 A0:1.5 A2:.5|A4:4|A5 A5 A5:1.5 A5:.5|A5 A4 A4 A4:.5 A4:.5|', J1 = JB + 'A4 A2 A2 A4|A2:2 D2:2', J2 = JB + 'D2 D2 A5 A2|A0:4';
  const jingle = build({ id: 'jingle', title: 'Jingle Bells', by: 'Pierpont, as punk', kind: 'Holiday', diff: 1, bpm: 152, style: 'punk', key: 'A', parts: [['Intro', null, 'A A'], ['Chorus 1', J1, 'A A A A D A B E'], ['Chorus 2', J2, 'A A A A D A E A'], ['Chorus 3', J1, 'A A A A D A B E'], ['Chorus 4', J2, 'A A A A D A E A']] });
  const AV = 'G0:1.5 G0:.5 G0 B0|G2:1.5 G0:.5 G2 B0|G0:1.5 G0:.5 B0 B3|e0:3 e0|B3:1.5 B0:.5 B0 G0|G2:1.5 G0:.5 G2 B0|G0:1.5 D2:.5 D2 D0|G0:3 e0', AR = 'B3:1.5 B0:.5 B0 G0|G2:1.5 G0:.5 G2 e0|B3:1.5 B0:.5 B0 B3|e0:3 e0|B3:1.5 B0:.5 B0 G0|G2:1.5 G0:.5 G2 B0|G0:1.5 D2:.5 D2 D0|G0:4', AC = 'G D G C G D C G';
  const auld = build({ id: 'auld', title: 'Auld Lang Syne', by: "Traditional, for New Year's Eve", kind: 'Holiday', diff: 1, bpm: 120, key: 'G', parts: [['Intro', '-:4|-:3 D0', 'G G'], ['Verse', AV, AC], ['Chorus', AR, AC]] });
  const canon = build({ id: 'canon', title: 'Canon in D', by: 'Pachelbel, with a rock band', kind: 'Classical', diff: 2, bpm: 96, key: 'D', parts: [['Intro', null, 'D,A B,F# G,D G,A'], ['Long notes', 'e2:2 e0:2|B3:2 B2:2|B0:2 G2:2|B0:2 B2:2', 'D,A B,F# G,D G,A'], ['Answer', 'B3:2 B2:2|B0:2 G2:2|G0:2 D4:2|G0:2 D2:2', 'D,A B,F# G,D G,A'], ['Climbing', x2('B3 e2 e5 e3|e2 B3 e2 e0|B3 B0 B3 e5|e3 e7 e5 e3'), 'D,A B,F# G,D G,A D,A B,F# G,D G,A'], ['Long notes again', 'e2:2 e0:2|B3:2 B2:2|B0:2 G2:2|B0:2 B2:2', 'D,A B,F# G,D G,A']] });

  /* ---- Originals ---- */
  const IG = 'E0:.5 E0 E0 E0:.5 E0 E0 E3:.5 E0:.5 A0:.5 E0:.5|E0:.5 E0 E0 E0:.5 E0 E0 A1:.5 A0:.5 E3:1', IC = 'E0:2 E3:2|A3:2 A2:2|E0:2 E3:2|A5:2 A2:2';
  const gallop = build({ id: 'gallop', title: 'Iron Gallop', by: 'Original metal riff', kind: 'Metal', diff: 3, bpm: 118, len: .25, style: 'metal', key: 'E', lead: 'Full riff', leadHint: 'Fast galloping picking on the low string', parts: [['Intro', null, 'E E'], ['Gallop 1', x2(IG), 'E E E E'], ['Chorus 1', IC, 'E,G C,B E,G D,B'], ['Gallop 2', x2(IG), 'E E E E'], ['Chorus 2', x2(IC), 'E,G C,B E,G D,B E,G C,B E,G D,B']] });
  const PH = 'A7 A7:.5 A5:.5 A4 A0|A7 A7:.5 A5:.5 A4:2|D7 D7:.5 D4:.5 D2 D0|D2:2 D2:2', PC = 'A A D E';
  const punk = build({ id: 'punk', title: 'Three Chord Riot', by: 'Original punk', kind: 'Rock', diff: 1, bpm: 160, style: 'punk', key: 'A', parts: [['Intro', null, 'A A'], ['Verse 1', x2(PH), PC + ' ' + PC], ['Shout', 'A0:2 A4:2|D2:4|A5:2 A4:2|A2:4', 'A A D E'], ['Verse 2', x2(PH), PC + ' ' + PC], ['Last shout', 'A0:2 A4:2|D2:4|A5:2 A2:2|A0:4', 'A A E A']] });
  const L1 = 'e3 e0:t2 B3:t1 B0 G2|G0:t2 G2:t1 G0 D2:2', LA = 'e3 e0:t2 B3:t1 e0:2|B3:t2 B0:t1 G2 B0:2', LB = 'A2 D1:t2 D4:t1 A2:2', LAt = 'A0 A4:t2 D2:t1 A0:2', LT = 'G0:t2 G2:t1 G0 D2 D0|D2 - A2:2';
  const slow = build({ id: 'slow', title: 'Slow Burn', by: 'Original 12-bar blues in E', kind: 'Blues', diff: 2, bpm: 76, style: 'shuffle', key: 'E', lead: 'Lead licks', leadHint: 'Bluesy phrases with a swing feel', parts: [['Intro', null, 'E B'], ['Round 1: opening', x2(L1), 'E E E E'], ['Round 1: to A', LA + '|' + L1, 'A A E E'], ['Round 1: turnaround', LB + '|' + LAt + '|' + LT, 'B A E B'], ['Round 2: opening', x2(L1), 'E E E E'], ['Round 2: to A', LA + '|' + L1, 'A A E E'], ['Round 2: turnaround', LB + '|' + LAt + '|' + LT, 'B A E B']] });
  const DV = 'E0:1.5 E3:.5 A0 A1:.5 A0:.5|E3 E0:3|E0:1.5 E3:.5 A0 D0|A2 E0:3';
  const desert = build({ id: 'desert', title: 'Desert Road', by: 'Original stoner rock', kind: 'Rock', diff: 1, bpm: 92, style: 'half', key: 'E', lead: 'Riff', leadHint: 'Slow and heavy, lots of space', parts: [['Intro', null, 'E E'], ['Riff 1', x2(DV), 'E E E E E E E E'], ['Open road', 'A3:2 A2:2|A0:4|E3:2 A0:2|A2:4', 'C A G B'], ['Riff 2', x2(DV), 'E E E E E E E E'], ['Last road', 'A3:2 A2:2|A0:4|E3:2 A0:2|E0:4', 'C A G E']] });
  const S1 = 'G7 B5 B8 B5|G7:2 G5 G7|B5:2 G7 G5|D7:4', S2 = 'e5 B8 B5 B8|e5:2 e8:2|e5 B8 B5 G7|B5 G7:3', S3 = 'e8 e5 B8 B5|G7 B5:3|G7 G5 D7 G5|G7:4';
  const solo = build({ id: 'solo', title: 'My First Solo', by: 'Original, A minor pentatonic', kind: 'Rock', diff: 2, bpm: 96, key: 'A', lead: 'Solo', leadHint: 'The classic rock solo shape at fret 5', parts: [['Intro', null, 'A G'], ['Warm up', S1, 'A F C G'], ['Climb', S2, 'A F C G'], ['Peak', S3, 'A F G A'], ['Warm up again', S1, 'A F C G'], ['Climb again', S2, 'A F C G'], ['Finish', S3, 'A F G A']] });
  const W1 = 'E0 E0 E1 E1 E4 E4 E1 E1|E0 E0 E4 E4 A0 A0 E4:1|A0 A0 E4 E4 E1 E1 E4 E4|E1 E1 E0 E0 E0:2', W2 = 'A0 A0 A3 A3 D2 D2 A3 A3|A0:1 A3:1 A0:2|A2 A2 D1 D1 A2 A2 A0 A0|E4:1 E1:1 E0:2';
  const surf = build({ id: 'surf', title: 'Wave Rider', by: 'Original surf rock', kind: 'Rock', diff: 3, bpm: 124, len: .5, key: 'E', lead: 'Surf line', leadHint: 'Pick every note twice, down and up', parts: [['Intro', null, 'E E'], ['Wave 1', x2(W1), 'E E E E E E E E'], ['Deep water', W2, 'A A B E'], ['Wave 2', x2(W1), 'E E E E E E E E'], ['Shore', W2, 'A A B E']] });
  const RV = 'E0:1.5 E0:.5 E3 E0|A0:1.5 A0:.5 A3 A2', RC = 'E0:2 E0 E3|A0:2 A0 A2|A3:2 A3 A2|A0:2 E3:2';
  const rust = build({ id: 'rust', title: 'Rust Belt', by: 'Original grunge', kind: 'Rock', diff: 1, bpm: 112, key: 'E', lead: 'Riff', leadHint: 'Low riff with a big chorus', parts: [['Intro', null, 'E A'], ['Verse 1', x2(RV), 'E A E A'], ['Chorus 1', x2(RC), 'E A C A,G E A C A,G'], ['Verse 2', x2(RV), 'E A E A'], ['Chorus 2', x2(RC), 'E A C A,G E A C A,G']] });

  /* ---- More public-domain tunes, written as note names ---- */
  const N = o => build({ names: true, ...o });
  const BC = '-:2.5 E3 A3 B3|C4:1 A3:1.5 E3 A3 B3|C4:1 A3:1.5 E3 A3 B3|C4:1 B3 A3 C4:1 B3 A3|E4:1 E4:1 E4 E4 D4 E4|F4:1 F4:1.5 F4 E4 D4|F4:1 E4:1.5 E4 D4 C4|B3:1 E4:1 B3:1 C4:1|A3:4';
  const bella = N({ id: 'bella', title: 'Bella Ciao', by: 'Italian folk song, as punk', kind: 'Folk', diff: 2, bpm: 126, len: .5, style: 'punk', key: 'A', parts: [['Intro', null, 'A A'], ['Verse 1', BC, 'A A A A A D A E A'], ['Verse 2', BC, 'A A A A A D A E A'], ['Verse 3', BC, 'A A A A A D A E A']] });
  const SW1 = 'B3:2 E3 F#3 G3 A3|B3:1.5 G3 B3:1.5 G3|B3:1.5 E3 G3 E3 C3 G3|', SW2 = 'B4:2 E4 F#4 G4 A4|B4:1.5 G4 B4:1.5 G4|B4:1.5 E4 G4 E4 C4 G4|';
  const swan = N({ id: 'swan', title: 'Swan Lake', by: 'Tchaikovsky, as metal', kind: 'Metal', diff: 2, bpm: 96, len: .5, style: 'metal', key: 'E', parts: [['Intro', null, 'E E'], ['Theme 1', SW1 + 'E3:2.5 A3 G3 F#3', 'E E C E'], ['Theme 2', SW1 + 'E3:4', 'E E C E'], ['High theme', SW2 + 'E4:2.5 A4 G4 F#4', 'E E C E'], ['High theme again', SW2 + 'E4:4', 'E E C E'], ['Low and heavy', SW1 + 'E3:4', 'E E C E']] });
  const DI = 'G3 F#3 G3 E3|F#3 D3 E3:2|G3 A3 G3 F#3|E3 D3 F#3 G3|F#3:2 E3:2', DIF = 'G3 G3 F#3 F#3 G3 G3 E3 E3|F#3 F#3 D3 D3 E3:2|G3 G3 A3 A3 G3 G3 F#3 F#3|E3 E3 D3 D3 F#3 F#3 G3 G3|F#3:1 F#3:1 E3:2';
  const dies = N({ id: 'dies', title: 'Dies Irae', by: 'Medieval chant, as doom metal', kind: 'Metal', diff: 1, bpm: 92, style: 'half', key: 'E', parts: [['Intro', null, 'E E'], ['Chant 1', DI, 'E D,E G D B,E'], ['Chant 2', DI, 'E D,E G D B,E'], ['Double picked', DIF.replace(/([A-G]#?3)(?= |\||$)/g, '$1:.5'), 'E D,E G D B,E'], ['Last chant', DI, 'E D,E G D B,E']] });
  const VK = 'B3:.5 F#3:t.5 B3:t1 D4 B3|D4:.5 B3:t.5 D4:t1 F#4 D4|F#4:.5 D4:t.5 F#4:t1 A4 A3|D4:.5 A3:t.5 D4:t1 F#4:2|D4:.5 A3:t.5 D4:t1 F#4 D4|F#4:.5 D4:t.5 F#4:t1 A4 F#4|A4:.5 F#4:t.5 A4:t1 C#5 C#4|F#4:.5 C#4:t.5 F#4:t1 A#4:2';
  const valk = N({ id: 'valk', title: 'Ride of the Valkyries', by: 'Wagner, as metal', kind: 'Metal', diff: 3, bpm: 84, bpb: 3, key: 'B', parts: [['Intro', null, 'B B'], ['Ride 1', VK, 'B B D D D D F# F#'], ['Ride 2', VK, 'B B D D D D F# F#'], ['Ride 3', VK, 'B B D D D D F# F#']] });
  const CB = o => `G${o}:1 F#${o} G${o} E${o}:1`, CB4 = o => [1, 2, 3, 4].map(() => CB(o)).join('|');
  const carol = N({ id: 'carol', title: 'Carol of the Bells', by: 'Leontovych, as metal', kind: 'Holiday', diff: 2, bpm: 132, bpb: 3, len: .5, key: 'E', parts: [['Intro', null, 'E E'], ['Bells, low', x2(CB4(3)), 'E D C B E D C B'], ['Bells, high', x2(CB4(4)), 'E D C B E D C B'], ['Bells above', [1, 2, 3, 4].map(() => 'B4:1 A4 B4 G4:1').join('|'), 'E D C B'], ['Climb', x2('B3 C#4 D#4 E4 F#4 G4|F#4:1 E4:2'), 'B E B E'], ['Bells, low again', x2(CB4(3)), 'E D C B E D C B']] });
  const GO = '-:3 E3|E3 B3 B3 A3|G3 F#3 E3 D3|E3 F#3 G3 A3|B3:3 E3|E3 B3 B3 A3|G3 F#3 E3 D3|E3 F#3 G3 A3|B3:3 B3', GT = 'C4 A3 B3 C4|D4 E4 B3 A3|G3 E3 F#3 G3|A3:2 G3 A3|B3:2 C4 B3|B3 A3 G3 F#3|E3:2 G3:.5 F#3:.5 E3|A3:2 G3 A3|B3 C4 D4 E4|B3 A3 G3 F#3|E3:4';
  const godrest = N({ id: 'godrest', title: 'God Rest Ye Merry', by: 'Traditional, as metal', kind: 'Holiday', diff: 1, bpm: 144, style: 'metal', key: 'E', parts: [['Intro', null, 'E'], ['Verse 1', GO, 'E E E C B E E C B'], ['Tidings 1', GT, 'A G E D G B E D G B E'], ['Verse 2', GO, 'E E E C B E E C B'], ['Tidings 2', GT, 'A G E D G B E D G B E']] });
  const CC = 'D3:2 E3 G3 F#3 E3|A3:1 A3:1 A3 B3 F#3 G3|E3:1 E3:1 E3 G3 F#3 E3|', CCH = CC.replace(/3(?=[ :|])/g, '4');
  const cancan = N({ id: 'cancan', title: 'Can-Can', by: 'Offenbach, as punk', kind: 'Classical', diff: 2, bpm: 126, len: .5, style: 'punk', key: 'D', parts: [['Intro', null, 'D D'], ['Dance 1', CC + 'D3 D4 C#4 B3 A3 G3 F#3 E3|' + CC + 'D3 A3 E3 F#3 D3:2', 'D D A D D D A D'], ['Dance 2, high', CCH + 'D4 D5 C#5 B4 A4 G4 F#4 E4|' + CCH + 'D4 A4 E4 F#4 D4:2', 'D D A D D D A D'], ['Dance 3', CC + 'D3 D4 C#4 B3 A3 G3 F#3 E3|' + CC + 'D3 A3 E3 F#3 D3:2', 'D D A D D D A D']] });
  const TK = 'C4:.5 -:.5 D4 C4 B3 C4 E4:.5 -:.5 F4 E4 D#4 E4|B4 A4 G#4 A4 B4 A4 G#4 A4 C5:1 A4:.5 C5:.5|B4:.5 A4:.5 G4:.5 A4:.5 B4:.5 A4:.5 G4:.5 A4:.5|B4:.5 A4:.5 G4:.5 F#4:.5 E4:1 ', TB = 'G4:.5 G4:.5 A4 G4 F4 E4 D4:1 E4:.5 F4:.5|G4:.5 G4:.5 A4 G4 F4 E4 D4:1 C4:.5 D4:.5|E4:.5 E4:.5 F4 E4 D4 C4 B3:1 C4:.5 D4:.5|E4:.5 E4:.5 F4 E4 D4 C4 B3:1 B3 A3 G#3 A3';
  const turk = N({ id: 'turk', title: 'Turkish March', by: 'Mozart, at rock speed', kind: 'Classical', diff: 3, bpm: 84, len: .25, key: 'A', parts: [['Intro', '-:4|-:3 B3 A3 G#3 A3', 'A A'], ['March 1', TK + 'B3 A3 G#3 A3', 'A A E E'], ['March 2', TK + 'E4:.5 F4:.5', 'A A E E'], ['Middle', TB, 'C G A E'], ['March 3', TK + 'B3 A3 G#3 A3', 'A A E E'], ['March 4', TK + '-:1', 'A A E E']] });
  const NM = 'G3:1 - D3 G3:1 - D3|G3 D3 G3 B3 D4:1 -:1|C4:1 - A3 C4:1 - A3|C4 A3 F#3 A3 D3:1 -:1', NH = NM.replace(/([A-G]#?)(\d)/g, (_, a, o) => a + (+o + 1));
  const nacht = N({ id: 'nacht', title: 'A Little Night Music', by: 'Mozart, with a rock band', kind: 'Classical', diff: 1, bpm: 120, len: .5, key: 'G', parts: [['Intro', null, 'G G'], ['Fanfare 1', x2(NM), 'G G D D G G D D'], ['Fanfare, high', x2(NH), 'G G D D G G D D'], ['Fanfare 2', x2(NM), 'G G D D G G D D']] });
  const PEDAL = 'A4 G4 A4 F4 A4 E4 A4 D4 A4 C#4 A4 D4 A4 E4 A4 F4', PEDL = PEDAL.replace(/4/g, '3');
  const toccata = N({ id: 'toccata', title: 'Toccata in D minor', by: 'Bach, for haunted amplifiers', kind: 'Metal', diff: 3, bpm: 72, len: .25, style: 'metal', key: 'D', parts: [['Intro', null, 'D'], ['Opening', 'A4 G4 A4:3.5|G4 F4 E4 D4 C#4:1 D4:2|A3 G3 A3:3.5|E3:.5 F3:.5 C#3:1 D3:2', 'D A,D D A,D'], ['Fugue', x2(PEDAL), 'D,A D,A D,A D,A'.split(' ').slice(0, 2).join(' ')], ['Fugue, low', x2(PEDL), 'D,A D,A'], ['Opening again', 'A4 G4 A4:3.5|G4 F4 E4 D4 C#4:1 D4:2|A3 G3 A3:3.5|E3:.5 F3:.5 C#3:1 D3:2', 'D A,D D A,D'], ['Last fugue', x2(PEDAL), 'D,A D,A']] });
  const SF = 'A3:2 A3|E4:2 E4|B3:1.5 C4:.5 B3|A3:3|- E4 G4|A4:2 G4|E4 F#4 D4|E4:3|-:2 A4|A4:2 A4|G4:2 E4|E4 D4 C4|B3 G3:2|A3:2 E4|D4 C4 B3|A3 G3:2|A3:3|-:3', SFC = 'A A G A A A D A A A C C G A G G A A';
  const scarb = N({ id: 'scarb', title: 'Scarborough Fair', by: 'Traditional', kind: 'Folk', diff: 1, bpm: 120, bpb: 3, key: 'A', parts: [['Intro', null, 'A A'], ['Verse 1', SF, SFC], ['Verse 2', SF, SFC]] });
  const SB1 = 'E3 G#3 B3|E4:2 G#4:.75 F#4:.25|E4 G#3 A#3|B3:2 B3:.5 B3:.5|G#4:1.5 F#4:.5 E4|D#4:2 C#4:.5 D#4:.5|E4 E4 B3|G#3 E3 ', SBC = 'E E B B E B E E';
  const banner = N({ id: 'banner', title: 'Star-Spangled Banner', by: 'Traditional, stadium rock', kind: 'Rock', diff: 2, bpm: 92, bpb: 3, style: 'slow', key: 'E', parts: [['Intro', '-:3|-:2 B3:.75 G#3:.25', 'E E'], ['Oh say can you see', SB1 + 'B3:.75 G#3:.25', SBC], ['Whose broad stripes', SB1 + 'G#4:.5 G#4:.5', SBC], ['Rockets', 'G#4 A4 B4|B4:2 A4:.5 G#4:.5|F#4 G#4 A4|A4:2 A4|G#4:1.5 F#4:.5 E4|D#4:2 C#4:.5 D#4:.5|E4 G#3 A#3|B3:2 B3', 'E E B B E B F# B'], ['Oh say does that', 'E4 E4 E4:.5 D#4:.5|C#4 C#4 C#4|F#4 A4:.5 G#4:.5 F#4:.5 E4:.5|E4 D#4 B3:.5 B3:.5|E4:1.5 F#4:.5 G#4:.5 A4:.5|B4:2 E4:.5 F#4:.5|G#4:1.5 A4:.5 F#4|E4:3', 'E A F# B E E B E']] });
  const OS = 'C#4 E4 E4:1.5 F#4:.5|E4 C#4 A3:1.5 B3:.5|C#4 C#4 B3 A3|B3:3 A3:.5 B3:.5|C#4 E4 E4:1.5 F#4:.5|E4 C#4 A3:1.5 B3:.5|C#4 C#4 B3 B3|', OSC = 'D4:2 D4:2|F#4 F#4:2 F#4|E4 E4 C#4 A3|B3:3 A3:.5 B3:.5|C#4 E4 E4:1.5 F#4:.5|E4 C#4 A3:1.5 B3:.5|C#4 C#4 B3 B3|';
  const susanna = N({ id: 'susanna', title: 'Oh! Susanna', by: 'Foster, country rock', kind: 'Folk', diff: 1, bpm: 144, key: 'A', parts: [['Intro', '-:4|-:3 A3:.5 B3:.5', 'A A'], ['Verse 1', OS + 'A3:3 A3:.5 B3:.5', 'A A A E A A A,E A'], ['Verse 2', OS + 'A3:4', 'A A A E A A A,E A'], ['Chorus', OSC + 'A3:4', 'D D A E A A A,E A']] });
  const SK = 'A3 A3 B3:2|A3 A3 B3:2|A3 B3 C4 B3|A3 B3:.5 A3:.5 F3:2|E3 C3 E3 F3|E3 E3:.5 C3:.5 B2:2|A3 B3 C4 B3|A3 B3:.5 A3:.5 F3:2|E3 C3 E3 F3|E3 E3:.5 C3:.5 B2:2|A3 A3 B3:2|A3 A3 B3:2|E3 F3 B3:.5 A3:.5 F3|E3:4';
  const sakura = N({ id: 'sakura', minor: true, title: 'Sakura', by: 'Japanese folk song, slow and heavy', kind: 'Folk', diff: 1, bpm: 88, style: 'half', key: 'E', parts: [['Intro', null, 'E E'], ['Verse 1', SK, 'A A A F C E A F C E A A F E'], ['Verse 2', SK, 'A A A F C E A F C E A A F E']] });
  const FM = 'A2 A2:.75 A2:.25 A2:2|C3:.75 B2:.25 B2:.75 A2:.25 A2:.75 G#2:.25 A2', FMH = FM.replace(/([A-G]#?)(\d)/g, (_, a, o) => a + (+o + 1));
  const march = N({ id: 'march', title: 'Funeral March', by: 'Chopin, as doom metal', kind: 'Metal', diff: 1, bpm: 72, style: 'half', key: 'A', parts: [['Intro', null, 'A A'], ['March 1', x2(FM), 'A F,A A F,A'], ['Heavier', 'A2:2 F2:2|G2:2 E2:2|A2:2 C3:2|B2:2 A2:2', 'A,F G,E A,C E,A'], ['March, high', x2(FMH), 'A F,A A F,A'], ['March 2', x2(FM), 'A F,A A F,A']] });
  const EN1 = 'E3 C4:1 E3 C4:1 E3 C4|-:2.5 C4 D4 D#4|E4 C4 D4 E4:1 B3 D4:1|', RAG = EN1 + 'C4:3 D3 D#3|E3 C4:1 E3 C4:1 E3 C4|-:2.5 A3 G3 F#3|A3 C4 E4:1 D4 C4 A3:1|D4:3 D3 D#3|' + EN1 + 'C4:3 C4 D4|E4 C4 D4 E4:1 C4 D4 C4|E4 C4 D4 E4:1 C4 D4 C4|E4 C4 D4 E4:1 B3 D4:1|';
  const rag = N({ id: 'rag', title: 'The Entertainer', by: 'Joplin, with loud drums', kind: 'Classical', diff: 3, bpm: 116, len: .5, key: 'C', parts: [['Intro', '-:4|-:3 D3 D#3', 'C G'], ['Rag 1', RAG + 'C4:3 D3 D#3', 'C C C,G C C C D G C C C,G C C F C,G C'], ['Rag 2', RAG + 'C4:4', 'C C C,G C C C D G C C C,G C C F C,G C']] });
  const MN = 'D4:1 G3 A3 B3 C4|D4:1 G3:1 G3:1|E4:1 C4 D4 E4 F#4|G4:1 G3:1 G3:1|C4:1 D4 C4 B3 A3|B3:1 C4 B3 A3 G3|', MNC = 'G G C G A G D D G G C G A G D G';
  const minuet = N({ id: 'minuet', title: 'Minuet in G', by: 'Petzold (long credited to Bach)', kind: 'Classical', diff: 2, bpm: 116, bpb: 3, len: .5, key: 'G', parts: [['Intro', null, 'G G'], ['Dance 1', MN + 'F#3:1 G3 A3 B3 G3|A3:3|' + MN + 'A3:1 B3 A3 G3 F#3|G3:3', MNC], ['Dance 2', MN + 'F#3:1 G3 A3 B3 G3|A3:3|' + MN + 'A3:1 B3 A3 G3 F#3|G3:3', MNC]] });
  const BB = 'E4 D#4 D4 C#4 C4 F4 E4 D#4 E4 D#4 D4 C#4 C4 C#4 D4 D#4', BL = BB.replace(/4(?= |$)/g, '3'), FALL = 'E5 D#5 D5 C#5 D5 C#5 C5 B4 C5 B4 A#4 A4 G#4 G4 F#4 F4|E4 D#4 D4 C#4 D4 C#4 C4 B3 C4 B3 A#3 A3 G#3 G3 F#3 F3';
  const bee = N({ id: 'bee', minor: true, title: 'Flight of the Bumblebee', by: 'Rimsky-Korsakov, for brave fingers', kind: 'Metal', diff: 3, bpm: 66, len: .25, style: 'metal', key: 'A', parts: [['Intro', null, 'E'], ['Dive', FALL, 'E E'], ['Buzz', x2(BB), 'A A'], ['Low buzz', x2(BL), 'A A'], ['Dive again', FALL, 'E E'], ['Last buzz', x2(BB), 'A A']] });

  /* ---- More originals ---- */
  const FV = 'E0:2 E0:2|E3:2 E3:2|A0:2 A0:2|A2:2 E3:2', FC = 'E0 E0 E3:2|A0 A0 A2:2|A3:2 A2:2|A0:2 E0:2';
  const first = build({ id: 'first', title: 'First Night', by: 'Original, the easiest one here', kind: 'Rock', diff: 1, bpm: 88, key: 'E', lead: 'Riff', leadHint: 'Two strings, frets 0, 2 and 3', parts: [['Intro', null, 'E E'], ['Verse 1', x2(FV), 'E G A B,G E G A B,G'], ['Chorus 1', FC, 'E,G A,B C,B A,E'], ['Verse 2', x2(FV), 'E G A B,G E G A B,G'], ['Chorus 2', FC, 'E,G A,B C,B A,E']] });
  const BT = 'E0:3 E1|E0:2 A1:2|E0:3 E3|A1 A0 E3 E1', BT2 = 'A0:2 A3:2|A1:2 A0:2|E3:2 E1:2|E0:4';
  const tar = build({ id: 'tar', title: 'Black Tar', by: 'Original doom riff', kind: 'Metal', diff: 1, bpm: 70, style: 'half', key: 'E', lead: 'Riff', leadHint: 'Very slow, very heavy', parts: [['Intro', null, 'E E'], ['Riff 1', x2(BT), 'E E,A# E A,F E E,A# E A,F'], ['Sinking', BT2, 'A,C A#,A G,F E'], ['Riff 2', BT, 'E E,A# E A,F'], ['Sinking again', BT2, 'A,C A#,A G,F E']] });
  const HD = 'D0:.5 D0:.5 D2:.5 D0:.5 A3 A0:.5 A3:.5|A3:.5 A3:.5 A0:.5 A3:.5 E3 A0:.5 A2:.5|E3:.5 E3:.5 A0:.5 A2:.5 A3 A2:.5 A0:.5|D0:2 A0:.5 A3:.5 D0', HL = 'B3 B1 G2:2|G0 G2 B1:2|D5 G2 B0:2|G2:4';
  const dust = build({ id: 'dust', title: 'Highway Dust', by: 'Original southern rock', kind: 'Rock', diff: 2, bpm: 104, key: 'D', lead: 'Riff and lead', leadHint: 'A rolling riff, then a singing lead line', parts: [['Intro', null, 'D D'], ['Riff 1', x2(HD), 'D C G D D C G D'], ['Lead 1', HL, 'D C G D'], ['Riff 2', x2(HD), 'D C G D D C G D'], ['Lead 2', x2(HL), 'D C G D D C G D']] });
  const AR4 = t => t + ' ' + t, SKV = [AR4('D7 G6 B5 G6'), AR4('D7 G7 B7 G7'), AR4('D4 G6 B5 G6'), AR4('D6 G4 B5 G4')].join('|'), SKC = 'B5:1.5 B7 B5:2|B7:1.5 B5 G7:2|G6:1.5 B5 G6:2|G4:4';
  const stat = build({ id: 'static', title: 'Static Kiss', by: 'Original indie rock', kind: 'Rock', diff: 2, bpm: 120, len: .5, key: 'A', lead: 'Picked chords', leadHint: 'Let the notes ring into each other', parts: [['Intro', null, 'A A'], ['Verse 1', x2(SKV), 'A D F# E A D F# E'], ['Chorus 1', SKC, 'A D F# E'], ['Verse 2', x2(SKV), 'A D F# E A D F# E'], ['Chorus 2', x2(SKC), 'A D F# E A D F# E']] });
  const F1 = 'E0:.5 E0 - -:.5 D0 D2 -:.5 A2 D0 E3:.5 E0:.5|E0:.5 E0 - -:.5 D0 D2 -:.5 A0 A1 A2:.5 E3:.5', F2 = 'A0:.5 A0 - -:.5 D2 D0 A3:.5 A0:.5 -:1|A2:.5 A2 - -:.5 D4 D2 A5:.5 A2:.5 -:1';
  const pocket = build({ id: 'pocket', title: 'Pocket Change', by: 'Original funk rock', kind: 'Rock', diff: 3, bpm: 96, len: .25, style: 'funk', key: 'E', lead: 'Funk riff', leadHint: 'Short notes, with silence between them', parts: [['Intro', null, 'E E'], ['Groove 1', x2(F1), 'E E E E'], ['Lift 1', F2, 'A B'], ['Groove 2', x2(F1), 'E E E E'], ['Lift 2', x2(F2), 'A B A B'], ['Groove 3', x2(F1), 'E E E E']] });
  const NA = 'D7 G5:t2 D7:t1 D5 D7|G5 D7:t2 D5:t1 D7:2', ND = 'D7 G5:t2 D7:t1 G7 G5|D7:t2 D5:t1 A7 D7:2', NT = 'B5 G8:t2 G7:t1 G5:2|G5 D7:t2 D5:t1 D7:2|D7:t2 D5:t1 A7 D5 D7|A7:2 A7:2';
  const night = build({ id: 'night', title: 'Night Train Blues', by: 'Original minor blues in A', kind: 'Blues', diff: 2, bpm: 92, style: 'shuffle', key: 'A', lead: 'Lead licks', leadHint: 'Hand stays around fret 5 the whole time', parts: [['Intro', null, 'A E'], ['Round 1: opening', x2(NA), 'A A A A'], ['Round 1: to D', ND + '|' + NA, 'D D A A'], ['Round 1: turnaround', NT, 'E D A E'], ['Round 2: opening', x2(NA), 'A A A A'], ['Round 2: to D', ND + '|' + NA, 'D D A A'], ['Round 2: turnaround', NT, 'E D A E']] });
  const T5 = 'E0 E0 E0 E0 E1:.5 E0 E0 E0 E0 E3:.5 E0 E0 E1:.5|E0 E0 E0 E0 A1:.5 E0 E0 A0:.5 E3:.5 E1:1', T6 = 'A0:1.5 A0:.5 A3:2|E3:1.5 E3:.5 A2:2|A1:1.5 A1:.5 A0:2|E1:2 E0:2';
  const tin = build({ id: 'tin', title: 'Tin Soldiers', by: 'Original thrash metal', kind: 'Metal', diff: 3, bpm: 108, len: .25, style: 'metal', key: 'E', lead: 'Full riff', leadHint: 'Fast picking on the low string', parts: [['Intro', null, 'E E'], ['Charge 1', x2(T5), 'E E E E'], ['Chorus 1', T6, 'A,C G,B A#,A F,E'], ['Charge 2', x2(T5), 'E E E E'], ['Chorus 2', x2(T6), 'A,C G,B A#,A F,E A,C G,B A#,A F,E']] });
  const RA = '- G2 B1 e0|B1:1.5 G2:.5 G2:2|- G0 B0 B3|B0:1.5 G0:.5 G2:2', RB = 'e0 e0 B3 B1|B0:2 G2:2|G0 G2 B0 B1|G2:4';
  const tide = build({ id: 'tide', title: 'Slow Tide', by: 'Original reggae rock', kind: 'Rock', diff: 1, bpm: 84, style: 'reggae', key: 'A', parts: [['Intro', null, 'A A'], ['Verse 1', x2(RA), 'A A G A A A G A'], ['Chorus 1', RB, 'C G E A'], ['Verse 2', RA, 'A A G A'], ['Chorus 2', x2(RB), 'C G E A C G E A']] });
  const HA = 'B3:2 B0:2|G2:3 G0|G0:2 B0:2|B1:3 B0', HB = 'e3:2 e2:2|e0 B3 B0:2|B1:2 e0:2|e2:4';
  const harbour = build({ id: 'harbour', title: 'Harbour Lights', by: 'Original power ballad', kind: 'Rock', diff: 1, bpm: 76, style: 'half', key: 'G', parts: [['Intro', null, 'G D'], ['Verse 1', x2(HA), 'G D E C G D E C'], ['Chorus 1', HB, 'G E C D'], ['Verse 2', HA, 'G D E C'], ['Chorus 2', x2(HB), 'G E C D G E C D']] });

  const SONGS = [first, riff(), rust, desert, punk, tide, harbour, tar, dies, march, blues(), sun, solo, dust, stat, banner, slow, night, swan, king, fifth, surf, pocket, gallop, tin, valk, toccata, bee, ode(), nacht, canon, minuet, cancan, elise, tell, turk, rag, saints, sailor, susanna, grace, scarb, sakura, koro, bella, green, auld, jingle, godrest, carol];
  const A = typeof module !== 'undefined' ? require('./arrange.js') : root.Arrange;
  for (const s of SONGS) {
    s.bpb = s.bpb || 4; s.spb = 60 / s.bpm;
    if (!s.tl) { // the three oldest songs carry their chords inside their first, simple backing
      const g = s.band.filter(e => e.k === 'gtr').sort((a, b) => a.b - b.b), form = [45, 45, 45, 45, 50, 50, 45, 45, 40, 50, 45, 40]; s.style = s.id === 'blues' ? 'shuffle' : 'rock'; s.leadPart = s.id === 'riff' ? 1 : 0; s.tl = [];
      for (let bar = 0; bar < s.bars; bar++) {
        const b = bar * 4, here = g.filter(e => e.b > b - .01 && e.b < b + 3.99);
        if (s.id === 'blues') s.tl.push({ b, d: 4, m: form[bar === 0 || bar > 24 ? 0 : (bar - 1) % 12] });
        else if (!here.length || here[0].b > b + .1) s.tl.push({ b, d: 4, m: s.id === 'riff' ? 40 : 45 });
        else here.forEach((e, i) => s.tl.push({ b: e.b, d: (here[i + 1] ? here[i + 1].b : b + 4) - e.b, m: e.m }));
      }
    }
    for (const l of s.levels) l.notes.sort((a, b) => a.b - b.b);
    if (s.bars * s.bpb * s.spb < 80) A.twice(s);
    A.full(s); for (const l of s.levels) A.ladder(l.notes, s);
    s.chords = A.nameChords(s.tl, s.kind === 'Blues'); s.levels.push({ name: 'Chords', hint: 'Real chords with the song on top', notes: A.chordPart(s.chords, s.bpb, s.bpm), backing: true, chords: true });
    s.length = s.bars * s.bpb * s.spb;
  }
  const api = { SONGS, OPEN, STR };
  if (typeof module !== 'undefined') module.exports = api; else root.Songs = api;
})(this);
