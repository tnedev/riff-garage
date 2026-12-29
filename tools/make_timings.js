// Builds timings.js from human chord annotations of the original records (ChoCo corpus, github.com/smashub/choco).
// Run: node tools/make_timings.js <folder with the annotation files> tools/songs.json
// Every chord keeps its real start time. Files without beats get them from the chord lengths and a rough tempo.
const fs = require('fs'), path = require('path'), C = require('../chords.js'), dir = process.argv[2], list = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const FL = { Cb: 'B', Fb: 'E', 'E#': 'F', 'B#': 'C' };
// Harte notation to a chord that is comfortable on guitar
let power = false; // songs built on power chords
function simple(h) {
  if (!h || /^(N|X|\*|&pause)/.test(h)) return ''; let [root, q = 'maj'] = h.split('/')[0].split(':'); if (/^\(/.test(q)) q = 'maj' + q; root = FL[root] || root; const b = q.replace(/\(.*$/, ''), inn = (q.match(/\((.*)\)/) || [])[1] || '', no3 = /\*b?3/.test(inn);
  const k = b === '5' || b === '1' || no3 ? '5' : /^(min|hdim|dim)/.test(b) ? 'm' : /^(7|9|11|13)/.test(b) ? '7' : /^sus/.test(b) && power ? '5' : ''; return C.nameOf(C.parse(root).root, k);
}
const join = l => { const o = []; for (const c of l) { const p = o[o.length - 1]; if (p && p.name === c.name) { p.z = c.z; if (c.n) p.n += c.n; } else o.push({ ...c }); } return o; };
// ---- one chord per line: start, end, chord
const lab = t => join(t.trim().split(/\r?\n/).map(l => l.trim().split(/\s+/)).filter(x => x.length >= 3 && +x[1] > +x[0]).map(([a, z, h]) => ({ t: +a, z: +z, name: simple(h) })));
// Counts the beats in each chord. The tempo may drift but not jump, and chords prefer to start on a bar, then on a beat.
function count(l, bpm, bpb) {
  const K = 41, P = bpb * 2, sp = [...Array(K)].map((_, i) => 60 / bpm * (.86 + .28 * i / (K - 1))), W = [...Array(P)].map((_, p) => p === 0 ? 0 : p % 2 ? .3 : p === bpb && bpb % 2 === 0 ? .06 : .14), back = []; let cost = [...Array(K * P)].map((_, x) => .02 * Math.abs((x / P | 0) - (K >> 1)) / K);
  for (const c of l) { const D = c.z - c.t, nc = new Array(K * P).fill(1e9), bk = new Array(K * P); for (let i = 0; i < K; i++) { const x = D / sp[i] * 2; for (const h of new Set([Math.floor(x), Math.ceil(x)])) { if (h < 1) continue; const e = Math.min(1, Math.abs(D - h * sp[i] / 2) / .12); for (let p = 0; p < P; p++) { const q = (p + h) % P; for (let d = -4; d <= 4; d++) { const a = i + d; if (a < 0 || a >= K) continue; const v = cost[a * P + p] + e + (c.name ? W[p] : W[p] / 3) + .03 * Math.abs(d); if (v < nc[i * P + q]) { nc[i * P + q] = v; bk[i * P + q] = [a * P + p, h / 2]; } } } } } cost = nc; back.push(bk); }
  let i = cost.indexOf(Math.min(...cost)); const total = cost[i]; for (let k = l.length - 1; k >= 0; k--) { const [a, n] = back[k][i]; l[k].n = n; i = a; } return total / l.length;
}
// ---- beats and chords both annotated
function jams(j, bpm, bpb) {
  const get = n => (j.annotations.find(a => a.namespace === n) || { data: [] }).data, ch = join(get('chord').map(c => ({ t: c.time, z: c.time + c.duration, name: simple(c.value) }))), bt = get('beat'); if (bt.length < 20) return { ch, res: count(ch, bpm, bpb) };
  const ts = bt.map(b => b.time), at = t => { let i = 0; while (i < ts.length - 2 && ts[i + 1] < t) i++; return i + (t - ts[i]) / (ts[i + 1] - ts[i]); }; let e = 0; const pos = t => { const p = at(t), r = Math.round(p * 2) / 2; e = Math.max(e, Math.abs(p - r)); return r; };
  for (const c of ch) c.n = Math.max(0, pos(c.z) - pos(c.t)); const one = bt.findIndex(b => +b.value === 1); return { ch: ch.filter(c => c.n > 0), res: e, first: pos(ch[0].t) - one };
}
// ---- bars written out line by line, each line with its time
function salami(t) {
  const ev = [], ls = t.split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')), out = []; let last = '';
  ls.forEach(([a, body = ''], i) => { const z = ls[i + 1] ? +ls[i + 1][0] : +a; if (z <= +a) return; const m = body.match(/\|.*\|/), rep = +(body.match(/\|\s*x(\d+)/) || [])[1] || 1; if (!m) return out.push({ t: +a, z, name: '' });
    let toks = []; for (const bar of m[0].split('|').map(x => x.trim()).filter(Boolean)) { const g = bar.match(/^\((\d+)\/(\d+)\)\s*/), n = g ? +g[1] * 4 / +g[2] : 4, cs = bar.replace(/^\(\d+\/\d+\)\s*/, '').split(/\s+/).filter(Boolean); cs.forEach(h => { if (h !== '.') last = simple(h); toks.push({ name: last, n: n / cs.length }); }); }
    toks = [...Array(rep)].flatMap(() => toks); const sum = toks.reduce((x, y) => x + y.n, 0); let p = 0; for (const k of toks) { out.push({ t: +a + (z - a) * p / sum, z: +a + (z - a) * (p + k.n) / sum, name: k.name, n: k.n }); p += k.n; } });
  const known = out.filter(c => c.n), spb = known.reduce((a, c) => a + c.z - c.t, 0) / known.reduce((a, c) => a + c.n, 0); for (const c of out) if (!c.n) c.n = Math.max(1, Math.round((c.z - c.t) / spb)); return { ch: join(out), res: 0 };
}
// ---- bar times with the chords given in songs.json, one or more to a bar
function bars(t, s) { const T = t.trim().split(/\r?\n/).map(l => +l.split(/\s+/)[0]), ch = [], seq = s.bars.split(' '); for (let i = 0; i + 1 < T.length; i++) { const h = i - (s.intro || 0) < 0 ? '' : seq[(i - (s.intro || 0)) % seq.length], q = h.split(','); q.forEach((n, k) => ch.push({ t: T[i] + (T[i + 1] - T[i]) * k / q.length, z: T[i] + (T[i + 1] - T[i]) * (k + 1) / q.length, name: n, n: s.bpb / q.length })); } return { ch: join(ch), res: 0 }; }

// 1 easy, 2 medium, 3 hard: how much of the song needs a finger across all strings, and how fast the chords change
const hard = l => { const all = l.reduce((a, c) => a + c.n, 0), bar = l.reduce((a, c) => a + (C.chord(c.name).barre ? c.n : 0), 0) / all, quick = (l[l.length - 1].z - l[0].t) / l.length, x = bar * 2 + (quick < 1.3 ? .7 : quick < 1.8 ? .35 : 0) + (new Set(l.map(c => c.name)).size > 8 ? .4 : 0); return x < .4 ? 1 : x < 1.1 ? 2 : 3; };
const out = [];
for (const s of list) {
  const f = path.join(dir, s.file), txt = fs.readFileSync(f, 'utf8'); power = !!s.power; let r; if (/\.lab$/.test(f)) { const ch = lab(txt); r = { ch, res: count(ch, s.bpm, s.bpb || 4) }; } else if (/\.jams$/.test(f)) r = jams(JSON.parse(txt), s.bpm, s.bpb || 4); else if (/\.tim$/.test(f)) r = bars(txt, s); else r = salami(txt);
  let { ch } = r; for (let i = 1, k = 0; i < ch.length; i++) if (ch[i].n < 1 && ch[i].name) { ch[k].z = ch[i].z; ch[k].n += ch[i].n; ch[i].n = 0; } else k = i; ch = join(ch.filter(c => c.n > 0)); // half a beat is too short to play
  { const t = ch.filter(c => c.name), q = 60 * t.reduce((a, c) => a + c.n, 0) / t.reduce((a, c) => a + c.z - c.t, 0); if (q > 165) for (const c of ch) c.n /= 2; }
  { // repairs: passages counted at half or double speed, and half a beat given to the wrong neighbour
    const sp = ch.filter(c => c.name).map(c => (c.z - c.t) / c.n).sort((x, y) => x - y), m = sp[sp.length >> 1], p = c => (c.z - c.t) / c.n / m;
    if (!/\.jams$/.test(f)) ch.forEach((c, i) => { if (!c.name || i === ch.length - 1) return; if (c.n >= 2 && p(c) < .6) c.n /= 2; else if (c.n >= 2 && p(c) > 1.9 && p(c) < 2.15) c.n *= 2; });
    for (let i = 0; i + 1 < ch.length; i++) for (const [x, y] of [[ch[i], ch[i + 1]], [ch[i + 1], ch[i]]]) if (x.n > 1 && p(x) < .75 && p(y) > 1.6) { x.n -= .5; y.n += .5; break; }
  }
  const bpb = s.bpb || 4; let b = 0, best = -1, ph = 0; const st = ch.map(c => { const x = b; b += c.n; return x; }); for (let p = 0; p < bpb; p += .5) { const v = ch.reduce((a, c, i) => a + (c.name && (st[i] + p) % bpb === 0 ? Math.min(8, c.n) : 0), 0); if (v > best) { best = v; ph = p; } }
  const played = ch.filter(c => c.name), sp = played.map(c => (c.z - c.t) / c.n), share = played.length ? best / played.reduce((a, c) => a + Math.min(8, c.n), 0) : 0, secs = ch.length ? ch[ch.length - 1].z : 0, tot = played.reduce((a, c) => a + c.n, 0), bpm = Math.round(60 * tot / played.reduce((a, c) => a + c.z - c.t, 0));
  const names = {}; for (const c of played) names[c.name] = (names[c.name] || 0) + c.n; const top = Object.entries(names).sort((a, b) => b[1] - a[1]);
  console.log(s.title.padEnd(30), String(Math.round(secs)).padStart(4) + ' s', String(bpm).padStart(4) + ' bpm', 'hard ' + hard(played), 'fit ' + r.res.toFixed(2), 'on bar ' + (100 * share).toFixed(0).padStart(3) + '%', 'pushed ' + st.filter((x, i) => (x + ph) % 1 && ch[i].name).length, `${played.length} chords:`, top.slice(0, 9).map(x => x[0]).join(' '), top.length > 9 ? `+${top.length - 9}` : '');
  out.push({ id: s.id, title: s.title, by: s.by, yt: s.yt || '', bpm, bpb, diff: s.diff || hard(played), secs: +secs.toFixed(1), src: /uspop/.test(s.file) ? 'uspop2002' : /isophonics/.test(s.file) ? 'isophonics' : /billboard/.test(s.file) ? 'billboard' : 'rock corpus', pre: ph, c: ch.map(c => [+c.t.toFixed(2), c.name, +c.n.toFixed(2)]) });
}
if (process.argv[4]) fs.writeFileSync(process.argv[4], '// Made by tools/make_timings.js. When every chord starts on the original record, from human annotations: McGill Billboard (CC0) and others through ChoCo (CC BY 4.0).\n// c: [seconds, chord, beats]. pre: beats before the first full bar. secs: length of the record.\n(function (root) { const TIMED = [\n' + out.map(o => JSON.stringify(o)).join(',\n') + "\n]; if (typeof module !== 'undefined') module.exports = TIMED; else root.TIMED = TIMED; })(this);\n");
