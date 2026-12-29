const $ = id => document.getElementById(id), D = Detector, SR = 48000, NAMES6 = ['E', 'A', 'D', 'G', 'B', 'e'], WHOLE = ['Low E', 'A', 'D', 'G', 'B', 'High e'];
const DEF = { song: 'riff', level: 0, speed: 100, preset: 'rock', knobs: { ...PRESETS.rock }, monitor: true, auto: true, guard: true, boost: 45, gate: -82, guitar: 80, band: 60, guide: 35, flip: false, view: 'easy', mode: 'play', grow: true, lv: {}, mast: {}, top: {}, xp: 0, light: 0, input: '', sync: {}, off: {}, help: false, school: {}, cents: [null, null, null, null, null, null], out: '' };
let saved = {}; try { saved = JSON.parse(localStorage.garage || '{}'); } catch {}
const S = { ...DEF, ...saved }, _ = S.boost > 56 && S.auto && (S.boost = 50), save = () => { try { localStorage.garage = JSON.stringify(S); } catch {} };
if (S.v !== 3) { // songs now start at full speed and ease in through levels; older best scores become stars
  S.v = 3; S.speed = 100; S.level = 0; for (const [k, a] of Object.entries(S.best || {})) { const m = k.match(/^(.*)-(\d)$/), s = m && Songs.SONGS.find(q => q.id === m[1]), i = s ? +m[2] - (s.quick ? 1 : 0) : -1; if (i >= 0 && s.levels[i]) S.mast[`${s.id}-${i}`] = a / 100; } delete S.best; delete S.wait;
}
let ctx, stream, cap, amp, band, master, inLag = 0, view = 'play', level = 0;
let song, events = [], scorer, T = null, timer, ending = false; // T = running transport
const road = new Highway($('road'), $('tab')), reader = new Reader(road);

/* ---------- controls ---------- */
const pct = v => Math.round(v) + '%', signed = v => (v > 0 ? '+' : '') + v;
function knob(box, key, label, min, max, step, show, hint, get, set) {
  const el = document.createElement('label'); el.className = 'kn'; el.innerHTML = `<span>${label}<output></output></span><input type="range" min="${min}" max="${max}" step="${step}"><small>${hint || ''}</small>`;
  const i = el.querySelector('input'), o = el.querySelector('output'), sync = () => { i.value = get(); o.textContent = show(+i.value); }; i.oninput = () => { set(+i.value); o.textContent = show(+i.value); apply(); save(); }; el.sync = sync; el.dataset.key = key; sync(); $(box).append(el); return el;
}
const all = [], K = (box, key, label, hint) => all.push(knob(box, key, label, 0, 100, 1, v => v, hint, () => S.knobs[key], v => { S.knobs[key] = v; S.preset = ''; marks(); }));
K('knobs', 'gain', 'Gain', 'More distortion and longer notes'); K('knobs', 'bass', 'Bass'); K('knobs', 'mid', 'Middle', 'Lower for metal, higher for solos'); K('knobs', 'treble', 'Treble'); K('knobs', 'delay', 'Echo'); K('knobs', 'reverb', 'Reverb', 'Room sound');
all.push(knob('knobs', 'guitar', 'Guitar volume', 0, 100, 1, pct, '', () => S.guitar, v => S.guitar = v));
all.push(knob('sig', 'boost', 'Input boost', 0, 70, 1, v => signed(v) + ' dB', 'Your guitar arrives quietly, so it needs a lot of boost', () => S.boost, v => { S.boost = v; S.auto = false; $('auto').checked = false; calm(); }));
all.push(knob('sig', 'gate', 'Noise gate', -100, -50, 1, v => v + ' dB', 'Raise it if you hear hiss between notes', () => S.gate, v => S.gate = v));
all.push(knob('mix', 'guitar', 'My guitar', 0, 100, 1, pct, '', () => S.guitar, v => { S.guitar = v; }), knob('mix', 'band', 'Backing band', 0, 100, 1, pct, '', () => S.band, v => S.band = v), knob('mix', 'guide', 'Example guitar', 0, 100, 1, pct, 'Plays the correct part. Turn it down as you improve', () => S.guide, v => S.guide = v));
$('mix').insertAdjacentHTML('beforeend', '<label class="check"><input type="checkbox" id="flip"> Thick E string on top</label>');
for (const [k, f] of [['flip'], ['monitor'], ['auto'], ['guard'], ['grow']]) { $(k).checked = S[k]; $(k).onchange = e => { S[k] = e.target.checked; apply(); save(); draw(); }; }
$('presets').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button class="opt" data-p="${k}">${p.name}</button>`).join('');
$('quick').innerHTML = '<option value="" hidden>Custom</option>' + Object.entries(PRESETS).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('');
const preset = k => { S.preset = k; S.knobs = { ...PRESETS[k] }; apply(); marks(); save(); };
$('presets').onclick = e => { const k = e.target.dataset.p; if (k) preset(k); }; $('quick').onchange = e => preset(e.target.value);
function marks() { document.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === S.preset)); $('quick').value = S.preset; all.forEach(k => k.sync()); }
function apply() {
  all.forEach(k => { if (k.dataset.key === 'guitar') k.sync(); }); if (!ctx) return; const t = ctx.currentTime, set = (p, v) => p.setTargetAtTime(v, t, .02);
  amp.set(S.knobs); amp.setBoost(S.boost); set(amp.volume.gain, Math.pow(S.guitar / 100, 1.6)); set(amp.on.gain, S.monitor ? 1 : 0); set(band.band.gain, Math.pow(S.band / 100, 1.6)); set(band.guide.gain, Math.pow(S.guide / 100, 1.6)); if (cap) { cap.parameters.get('gateDb').value = S.gate; cap.parameters.get('guard').value = S.guard && S.monitor ? 1 : 0; }
}
document.querySelector('nav').onclick = e => { const v = e.target.dataset.view; if (v) show(v); };
function show(v) { if (v !== 'play' && T) stop(); view = v; if (window.School && v !== 'school') School.leave(); for (const k of ['play', 'school', 'tuner', 'amp']) $('view-' + k).hidden = k !== v; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v)); if (v === 'play') draw(); if (v === 'school') School.open(); }

/* ---------- audio ---------- */
let engineOn; const engine = () => ctx && engineOn ? engineOn.then(() => ctx.resume()) : engineOn = powerUp();
async function powerUp() {
  ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: SR });
  const lim = ctx.createWaveShaper(), lc = new Float32Array(4097); for (let i = 0; i < 4097; i++) lc[i] = .97 * Math.tanh((i / 2048 - 1) * 3); lim.curve = lc; // soft limit so the full mix never clips
  master = ctx.createGain(); master.gain.value = .62 / 3; master.connect(lim); lim.connect(ctx.destination); master.tap = lim; amp = new Amp(ctx); amp.output.connect(master); band = new Band(ctx, master); apply(); await Promise.race([band.load().catch(() => {}), new Promise(r => setTimeout(r, 4000))]); return ctx.resume();
}
const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }, devs = k => navigator.mediaDevices.enumerateDevices().then(l => l.filter(d => d.kind === k));
async function attach(node) { // node: any audio node carrying the guitar
  if (!cap) { await ctx.audioWorklet.addModule('capture-worklet.js'); cap = new AudioWorkletNode(ctx, 'capture', { outputChannelCount: [1] }); cap.port.onmessage = e => fromWorklet(e.data); cap.connect(amp.input); apply(); }
  node.connect(cap);
}
async function connect() {
  notice(''); try {
    await engine(); if (stream) return; const find = async () => (await devs('audioinput')).find(d => S.input ? d.deviceId === S.input : /rocksmith/i.test(d.label)), get = id => navigator.mediaDevices.getUserMedia({ audio: { ...RAW, ...(id ? { deviceId: { exact: id } } : {}) } });
    let d = await find(), s = await get(d && d.deviceId); if (!d && (d = await find()) && s.getAudioTracks()[0].getSettings().deviceId !== d.deviceId) { s.getTracks().forEach(t => t.stop()); s = await get(d.deviceId); }
    await inputs(); if (!d) { s.getTracks().forEach(t => t.stop()); return notice('The Rocksmith cable was not found. Plug it in and press Connect guitar. Using another interface? Choose it under Amp, Guitar input.'); }
    stream = s; const tr = s.getAudioTracks()[0]; inLag = tr.getSettings().latency || .005; tr.onended = () => { stream = null; $('status').textContent = 'Guitar disconnected'; $('connect').hidden = false; notice('The cable was unplugged. Plug it in, then press Connect guitar.'); };
    await attach(ctx.createMediaStreamSource(s)); $('status').textContent = 'Guitar connected'; $('connect').hidden = true; await outputs(); if (!T) card();
  } catch (e) { notice(e.name === 'NotAllowedError' ? 'Chrome was not allowed to use the guitar input. Click the icon next to the address, allow the microphone, and press Connect guitar.' : 'Could not open the guitar: ' + e.message); }
}
$('connect').onclick = connect; const notice = t => { $('notice').textContent = t; $('notice').hidden = !t; };
async function inputs() { const l = (await devs('audioinput')).filter(d => d.label && d.deviceId !== 'default'); $('in').replaceChildren(new Option('Rocksmith cable (automatic)', ''), ...l.map(d => new Option(d.label, d.deviceId))); $('in').value = l.some(d => d.deviceId === S.input) ? S.input : ''; }
$('in').onchange = async e => { S.input = e.target.value; if (/built-?in|macbook|internal|microphone/i.test(e.target.selectedOptions[0].text) && S.monitor) { S.monitor = $('monitor').checked = false; apply(); notice('Using a microphone, so the amp sound is off to avoid feedback.'); } save(); if (stream) { stop(); stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); stream = null; } await connect(); };
async function outputs() {
  const l = await devs('audiooutput'); $('out').replaceChildren(...l.map(d => new Option(d.label || 'Default', d.deviceId === 'default' ? '' : d.deviceId))); if (l.some(d => d.deviceId === S.out)) { $('out').value = S.out; await ctx?.setSinkId?.(S.out).catch(() => {}); }
}
$('out').onchange = async e => { S.out = e.target.value; save(); if (!ctx) return; try { await ctx.setSinkId(S.out); calm(); } catch (x) { notice('Could not switch the sound output: ' + x.message); } };
const lag = () => inLag + (ctx.baseLatency || 0) + (ctx.outputLatency || 0);

/* ---------- listening to the guitar ---------- */
const ring = new Float32Array(4096); let tick = 0, lastM = null, same = 0, heardAt = 0, peaks = [], learned = 0, howlAt = -1e9, warned = 0, tun = [];
function fromWorklet(m) { if (m.b) feed(m.b, m.t); else if (m.pick) learn(20 * Math.log10(m.pick + 1e-9)); else if (m.howl) howled(m.howl); }
// Automatic boost learns from picked notes only, so silence or feedback can never push it up.
function learn(db) {
  if (!S.auto || performance.now() - howlAt < 3000 || db < -78) return; peaks.push(db); if (peaks.length > 12) peaks.shift(); if (peaks.length < 4) return;
  const m = [...peaks].sort((a, b) => a - b)[peaks.length >> 1], w = Math.max(0, Math.min(56, Math.round(-9 - m))), up = learned++ < 8 ? 6 : 1; if (Math.abs(w - S.boost) < 3) return;
  S.boost = Math.min(w, S.boost + up); apply(); all.forEach(k => k.dataset.key === 'boost' && k.sync()); save();
}
function howled(db) {
  howlAt = performance.now(); $('ducked').textContent = `Feedback caught. Your guitar is turned down ${Math.round(db)} dB to stop it. This eases off as you play.`;
  if (warned++ < 2) { const t = 'Feedback caught and muted. Turn the guitar away from the speakers, lower the volume, or use wired headphones.'; notice(t); setTimeout(() => { if ($('notice').textContent === t) notice(''); }, 9000); }
}
const calm = () => cap && cap.port.postMessage('reset');
function feed(b, t) {
  ring.copyWithin(0, b.length); ring.set(b, ring.length - b.length); level = D.rms(ring.subarray(4096 - 1024)); const db = 20 * Math.log10(level + 1e-9);
  if (view === 'school') School.hear(b, t); else if (T && T.paused) ; else if (T && T.wait) waitHeard(b, t); else if (T && T.deck && !T.deck.clock.run) ; else if (T && scorer && !T.listen && !T.tapping) { const now = posNow() + (t - ctx.currentTime - lag()) * T.rate; if (take.length < 9000) take.push({ b, t: +now.toFixed(3) }); for (const n of scorer.feed(b, now, T.rate)) if (T) judged(n); }
  if (++tick % 3 || db < -86) return; const p = D.pitch(ring.subarray(4096 - 2048), SR); if (!p) { same = 0; return; } same = p.midi === lastM ? same + 1 : 1; lastM = p.midi;
  if (same > 1) { $('heard').textContent = p.name; heardAt = performance.now(); } if (view === 'tuner' && p.clarity > .93) tune(p, db);
}
function tune(p) {
  const m = D.midi(p.freq), s = D.OPEN.reduce((a, o, i) => Math.abs(o - m) < Math.abs(D.OPEN[a] - m) ? i : a, 0), c = (m - D.OPEN[s]) * 100; if (Math.abs(c) > 200) return;
  tun.push({ s, c }); tun = tun.filter(x => x.s === s).slice(-7); if (tun.length < 4) return; const v = Math.round(tun.map(x => x.c).sort((a, b) => a - b)[tun.length >> 1]), ok = Math.abs(v) <= 5;
  $('tnote').textContent = NAMES6[s]; $('tnote').className = ok ? 'ok' : ''; $('needle').style.left = 50 + Math.max(-50, Math.min(50, v)) + '%'; $('ttext').textContent = ok ? `${WHOLE[s]} string is in tune` : `${WHOLE[s]} string: ${Math.abs(v)} cents ${v < 0 ? 'flat, tighten it' : 'sharp, loosen it'}`; if (Math.abs(v) <= 90) { S.cents[s] = v; save(); } strings();
}
function strings() { $('strings').innerHTML = NAMES6.map((n, i) => { const c = S.cents[i]; return `<div class="st ${c === null ? '' : Math.abs(c) <= 5 ? 'ok' : 'off'}" style="--c:${STRING_COLORS[i]}"><b>${n}</b><small>${c === null ? 'not checked' : Math.abs(c) <= 5 ? 'in tune' : `${Math.abs(c)} cents ${c < 0 ? 'flat' : 'sharp'}`}</small></div>`; }).join(''); }

/* ---------- songs, levels and progress ---------- */
const HARD = ['', 'Easy', 'Medium', 'Hard'], LINE = ['', 'a few notes on one string', 'more notes, still one string', 'two strings', 'three strings', 'every string', 'every note'], CHORD = ['', 'one note for each chord', 'the same note, more often', 'power chords on two strings', 'small chords on three strings', 'full chords', 'full chords, strumming down and up'], levels = () => song && song.levels[S.level].chords ? CHORD : LINE, NEED = [0, 3, 4, 6, 8, 10], STARS = [.1, .25, .5, .75, .92];
const RANKS = [[0, 'Bedroom player'], [10000, 'Garage band'], [40000, 'Bar gig'], [100000, 'Local hero'], [220000, 'Support act'], [450000, 'Headliner'], [900000, 'Arena star'], [2000000, 'Legend']], PRIZE = ['', 'the Surf amp', 'blue stage lights', 'the Fuzz amp', 'red stage lights', 'the Doom amp', 'violet stage lights', 'gold stage lights'];
const LIGHTS = [['Amber', '#3a2413', 0], ['Blue', '#12304f', 2], ['Red', '#4d1512', 4], ['Violet', '#38184f', 6], ['Gold', '#5c4508', 7]], rankOf = xp => RANKS.reduce((a, r, i) => xp >= r[0] ? i : a, 0), num = n => Math.round(n).toLocaleString('en');
const starsOf = m => STARS.filter(x => m >= x - 1e-9).length, starText = n => '★'.repeat(n) + '☆'.repeat(5 - n), key = (id = song.id, p = S.level) => `${id}-${p}`, startLevel = () => S.lv[key()] || 1; let kind = 'Famous'; const OWN = [], ALL = () => [...Famous.FAMOUS, ...OWN, ...Songs.SONGS];
function ranks() {
  const r = rankOf(S.xp), a = RANKS[r][0], b = RANKS[r + 1]?.[0]; $('rankname').textContent = RANKS[r][1]; $('rankbar').style.width = (b ? 100 * (S.xp - a) / (b - a) : 100) + '%'; $('rank').title = b ? `${num(b - S.xp)} points to ${RANKS[r + 1][1]}` : 'Top rank';
  document.querySelectorAll('[data-p]').forEach(e => { const p = PRESETS[e.dataset.p]; e.disabled = p.rank > r; e.innerHTML = p.name + (p.rank > r ? `<small> at ${RANKS[p.rank][1]}</small>` : ''); }); [...$('quick').options].forEach(o => { if (o.value) o.disabled = o.hidden = PRESETS[o.value].rank > r; });
  $('lights').innerHTML = LIGHTS.map((l, i) => `<option value="${i}" ${l[2] > r ? 'disabled' : ''}>${l[0]}${l[2] > r ? ` (at ${RANKS[l[2]][1]})` : ''}</option>`).join(''); $('lights').value = S.light; document.querySelector('.stage').style.setProperty('--light', LIGHTS[S.light][1]);
  $('ranklist').innerHTML = RANKS.map((q, i) => `<li class="${i <= r ? 'got' : ''}"><b>${q[1]}</b><span>${num(q[0])} points</span><small>${PRIZE[i] ? (i <= r ? 'Unlocked: ' : 'Unlocks ') + PRIZE[i] : ''}</small></li>`).join(''); $('rankxp').textContent = `You have ${num(S.xp)} points.`;
}
$('rank').onclick = () => { stop(); ranks(); $('ranks').showModal(); }; $('rshut').onclick = () => $('ranks').close(); $('lights').onchange = e => { S.light = +e.target.value; save(); ranks(); };
const LEAD = { Famous: '<p class="dim">You play along to the original record. The video comes from YouTube, so this needs the internet. </p>' };
function list() {
  $('kinds').innerHTML = ['Famous', 'My music', 'All', ...new Set(Songs.SONGS.map(s => s.kind))].map(k => `<button class="opt" data-k="${k}" aria-pressed="${k === kind}">${k}</button>`).join('');
  $('mine').hidden = kind !== 'My music'; $('songs').innerHTML = (LEAD[kind] || '') + [1, 2, 3].map(d => { const l = ALL().filter(s => s.diff === d && (kind === 'All' || s.kind === kind)); return l.length ? `<h3>${HARD[d]}</h3><div class="cards">` + l.map(s => { const m = Math.max(0, ...(s.levels || [0]).map((_, i) => S.mast[key(s.id, i)] || 0)), n = starsOf(m); return `<button class="opt" data-s="${s.id}" aria-pressed="${s.id === S.song}"><b>${s.title}</b><small>${s.by}${s.yt && !s.timed ? '. You tap the beat first' : ''}</small><small class="stars" aria-label="${n} of 5 stars">${starText(n)}</small></button>`; }).join('') + '</div>' : ''; }).join('');
}
$('kinds').onclick = e => { if (e.target.dataset.k) { kind = e.target.dataset.k; list(); } }; $('choose').onclick = $('choose2').onclick = () => { stop(); list(); $('list').showModal(); }; $('shut').onclick = () => $('list').close(); for (const d of ['list', 'ranks', 'set']) $(d).onclick = e => { if (e.target === $(d)) $(d).close(); };
const pick = id => { stop(); S.song = id; S.level = 0; load(); };
$('songs').onclick = e => { const b = e.target.closest('button'); if (b) { pick(b.dataset.s); $('list').close(); } }; $('levels').onclick = e => { const b = e.target.closest('button'); if (b) { stop(); S.level = +b.dataset.l; load(); } };
$('ladder').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.lv[key()] = +b.dataset.v; save(); const on = T; if (on) { S.grow && (on.lv = +b.dataset.v); stop(); } refresh(); if (on) play(); };
function load() {
  song = ALL().find(s => s.id === S.song) || Songs.SONGS[0]; if (song.yt) song = record(song); else if (song.own) song = { ...song, rec: true }; song.at ||= b => b * song.spb; song.beat ||= t => t / song.spb; song.ct = song.chords.map(c => ({ t: song.at(c.b), z: song.at(c.b + c.d), name: c.name })); song.levels.forEach(l => Arrange.strokes(l.notes, song.bpb)); side(); S.level = Math.min(S.level, song.levels.length - 1); save(); $('levels').innerHTML = song.levels.map((l, i) => `<button class="opt" data-l="${i}" aria-pressed="${i === S.level}" title="${l.hint}">${l.name}</button>`).join('');
  $('title').textContent = song.title; $('sub').textContent = `${song.by}. ${HARD[song.diff]}, ${song.bpm} bpm`; $('loop').innerHTML = '<option value="">Whole song</option>' + song.sections.map((s, i) => s.play ? `<option value="${i}">${s.name}</option>` : '').join('');
  refresh(); modes();
}
function refresh() { scorer = null; events = notesAt(startLevel()); pips(startLevel()); hud(); card(); draw(); }
// The part at one level: notes above it stay with the band (state "ghost"). Up to level 4 a chord is just its lowest note.
const shape = (e, L) => { Object.assign(e, e.ch ? Chords.atLevel(e.ch, L, e.up) : { n: L >= 5 ? e.full : [e.full[0]] }); e.state = e.need <= L ? 'wait' : 'ghost'; }, inRange = e => { const [a, z] = range(); return e.t >= a - .01 && e.t < z - .01; };
function notesAt(L) { const ev = song.levels[S.level].notes.map(n => { const e = { t: song.at(n.b), d: song.at(n.b + n.d) - song.at(n.b), full: n.n, need: n.need, ch: n.ch, up: n.up }; shape(e, L); return e; }); for (const e of ev) if (!inRange(e)) e.state = 'skip'; tidy(ev); return ev; }
// Works out fingers, and lets a chord ring only until the next one.
function tidy(ev) { const w = ev.filter(e => e.state === 'wait'); fingering(w); w.forEach((e, i) => { if (!e.ch) return; e.long ??= e.d; e.d = w[i + 1] ? Math.min(e.long, w[i + 1].t - e.t) : e.long; }); }
function pips(L) { $('ladder').innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<button data-v="${i}" class="${i <= L ? 'on' : ''}" aria-label="Level ${i}: ${levels()[i]}" aria-pressed="${i === L}" title="${levels()[i]}">${i}</button>`).join(''); }
const range = () => { const s = song.sections[$('loop').value]; return s && $('loop').value !== '' ? [song.at(s.bar * song.bpb), song.at((s.bar + s.bars) * song.bpb)] : [0, song.length]; };

/* ---------- playing ---------- */
const multOf = n => n >= 30 ? 4 : n >= 20 ? 3 : n >= 10 ? 2 : 1;
function modes() { $('go').hidden = $('again').hidden = $('pause').hidden = !T; $('choose2').hidden = !!T; $('levels').hidden = !!T || !song || song.levels.length < 2; $('pause').textContent = T && T.paused ? 'Resume' : 'Pause'; if (!(T && T.paused) && $('call').textContent === 'Paused') say('', '', 1); }
async function start(m) { if (T) stop(); S.mode = m; save(); await play(); } // m: listen, wait or play
async function play() {
  if (T) return stop(); if (S.mode === 'listen') { await engine(); return begin(); } if (!stream && !window.TESTING) await connect(); if (!ctx || (!stream && !window.TESTING)) return; begin();
}
// Pause freezes the song, the score and the streak. Resume goes back one bar, so there is time to get the hands ready.
function pause() {
  if (!T || T.paused) return; if (!T.wait && !T.deck) T.pos = posNow(); T.paused = performance.now(); T.deck?.pause(); band.stop(); modes(); say('Paused', '#ffb054', 0);
}
function resume(back = true) {
  if (!T || !T.paused) return; const bar = back && !T.tapping ? song.bpb * song.spb : 0; T.paused = 0; take = []; if (scorer) scorer.onsets = []; say('', '', 1);
  if (T.wait) T.last = performance.now(); else if (T.deck) { if (bar) T.deck.seek(Math.max(0, T.deck.now() - bar)); if (T.tapping) { taps = []; sync(); } else fillRec(); if (back) T.deck.play(); } else { T.pos = Math.max(T.a - bar, T.pos - bar); T.at = ctx.currentTime + .15; T.next = T.list.findIndex(e => e.b * song.spb >= T.pos - .001); if (T.next < 0) T.next = T.list.length; } modes();
}
// The video has its own pause button, and headphones have one too.
const watch = d => { d.onstate = s => { if (!T || T.deck !== d) return; if (s === 2) setTimeout(() => { if (T && T.deck === d && d.halted) pause(); }, 300); else if (s === 1 && T.paused && performance.now() - T.paused > 500) resume(false); }; return d; };
const midis = n => n.map(x => Songs.OPEN[x.s] + x.f);
function begin() {
  const [a, z] = range(), rate = S.speed / 100, spb = song.spb, bpb = song.bpb, listen = S.mode === 'listen', L = T && T.lv ? T.lv : startLevel(); if (T) band.stop(); clearInterval(timer); take = [];
  const ev = notesAt(L); scorer = listen ? null : new Scorer(ev, { cents: S.cents.map(c => c || 0), from: a - .01, to: z - .01 }); $('card').hidden = true; if (S.mode === 'wait') return beginWait(a, song.rec ? Math.min(z, song.at((song.loopLen || 16) * 2)) : z, rate, L); if (song.rec) return beginRec(a, z, L, ev, listen);
  T = { pos: a - (listen ? .3 : bpb * spb), at: ctx.currentTime + .15, rate, a, z, next: 0, lv: L, pts: 0, run: 0, last: [], hold: -1e9, ev: scorer ? scorer.ev : ev, listen };
  const lead = T.ev.map(e => ({ b: e.t / spb, d: e.d / spb, e })), tune = song.levels[S.level].backing ? song.levels[song.leadPart || 0].notes.map(n => ({ b: n.b, d: n.d, k: 'tune', n: midis(n.n) })) : [], count = listen ? [] : [...Array(bpb).keys()].map(i => ({ b: a / spb - bpb + i, k: 'click', hi: i === 0 }));
  T.list = [...count, ...[...song.band, ...lead, ...tune].filter(e => e.b * spb >= a - .01 && e.b * spb < z - .01)].sort((x, y) => x.b - y.b); pips(L); hud(); modes();
  const pump = () => {
    if (!T || T.paused) return; const lim = posNow() + .18 * T.rate;
    while (T.next < T.list.length && T.list[T.next].b * spb < lim) { let e = T.list[T.next++]; const at = Math.max(ctx.currentTime, T.at + (e.b * spb - T.pos) / T.rate); if (e.e) { if (song.levels[S.level].backing && e.e.state === 'ghost') continue; e = { d: e.d, k: T.listen || e.e.state === 'ghost' ? 'tune' : 'guide', up: e.e.up, n: midis(T.listen ? e.e.full : e.e.state === 'ghost' ? e.e.full : e.e.n) }; } band.play(e, at, spb / T.rate); } // the band plays every note that is not yours yet
    if (posNow() > T.z + .45 * T.rate) finish();
  }; pump(); timer = setInterval(pump, 25); loopDraw();
}
// Right notes in a row add notes and strings; a rough patch takes some away. Changes start a few seconds ahead, so nothing jumps under your fingers.
function grow(hit) {
  if (!S.grow || T.lv === undefined) return; T.last.push(hit); if (T.last.length > 6) T.last.shift(); T.run = hit ? T.run + 1 : 0; const up = T.lv < 6 && T.run >= NEED[T.lv], down = T.lv > 1 && T.last.length === 6 && T.last.filter(x => !x).length >= 4; if (!up && !down) return;
  const had = T.lv; T.lv += up ? 1 : -1; T.run = 0; T.last = []; const bar = song.bpb * song.spb, from = T.hold = Math.ceil((posSeen() + 3.2 * T.rate) / bar) * bar - .01; for (const e of T.ev) if (e.t >= from && (e.state === 'wait' || e.state === 'ghost')) shape(e, T.lv); tidy(T.ev); pips(T.lv); say(up ? `Level ${T.lv}: ${levels()[T.lv]}` : 'Easing off', up ? '#7be08f' : '#b3a28f', 1400);
}
function judged(n) {
  const hit = n.state === 'hit'; road.flash(n, hit); if (hit) { const good = scorer.sure && Math.abs(n.err) < .05; T.pts += (100 * n.n.length * multOf(scorer.streak) + (good ? 50 : 0)) * Math.min(1, T.rate); }
  hud(); if (hit) { const k = scorer.streak; if (k === 10 || k === 20 || k === 30) say(`${multOf(k)}x points`, '#ffb054', 900); else if (k && k % 50 === 0) say(`${k} in a row`, '#ffb054', 900); else if (scorer.sure && n.err > .09) say('late', '#b3a28f'); else if (scorer.sure && n.err < -.09) say('early', '#b3a28f'); }
  if (hit) follow(); if (n.t >= T.hold) grow(hit);
}
function hud() {
  const k = scorer ? scorer.streak : 0; $('streak').textContent = k; $('mult').textContent = multOf(k) + 'x'; $('mult').className = 'm' + multOf(k);
  if (T && T.wait) { const p = T.ev.filter(e => e.state === 'hit' || e.state === 'wait'); $('acc').textContent = `${p.filter(e => e.state === 'hit').length}/${p.length}`; $('accl').textContent = 'notes played'; } else { $('acc').textContent = num(T ? T.pts : 0); $('accl').textContent = 'points'; }
}
// Wait for me: the song stands still on each note until it is played.
const nextWait = i => { while (i < T.ev.length && T.ev[i].state !== 'wait') i++; return i; };
function beginWait(a, z, rate, L) {
  for (const e of scorer.ev) if (e.t >= z - .01) e.state = 'skip';
  T = { wait: true, rate, a, z, lv: L, pts: 0, ev: scorer.ev, last: performance.now(), sung: -1, g: 0 }; T.i = nextWait(0); if (T.i >= T.ev.length) { T = null; return; } T.pos = Math.max(a, T.ev[T.i].t - 1.5 * song.spb); T.g = T.ev.findIndex(e => e.t >= T.pos - .01); pips(L); hud(); modes(); loopDraw();
}
function waitStep() {
  const t = performance.now(), dt = Math.min(.1, (t - T.last) / 1000), n = T.ev[T.i], sing = (e, k) => band.play({ k, d: Math.min(e.d / song.spb, 1.5), n: midis(k === 'tune' ? e.full : e.n) }, ctx.currentTime + .01, song.spb); T.last = t; if (!n) return; T.pos = Math.min(n.t, T.pos + dt * T.rate);
  for (; T.g < T.i && T.ev[T.g].t <= T.pos; T.g++) if (T.ev[T.g].state === 'ghost') sing(T.ev[T.g], 'tune'); if (T.pos >= n.t && T.sung !== T.i) { T.sung = T.i; sing(n, 'guide'); }
}
function waitHeard(b, t) {
  const n = T.ev[T.i], near = n && n.t - T.pos < .35 * T.rate; if (!scorer.waitFor(b, t, near ? n : null)) return;
  n.state = 'hit'; road.flash(n, true); scorer.streak++; T.pts += 20 * n.n.length; T.i = nextWait(T.i + 1); hud(); if (T.i < T.ev.length) return;
  if ($('loop').value !== '') { earn(T.pts); return begin(); } const p = T.pts; T = null; band.stop(); const up = earn(p); done(`<h1>You played every note</h1><p>${num(p)} points. Now play it in time with the band.</p>${up}`, [['Play', () => start('play')], ['Wait for me again', () => start('wait')]]);
}
const posNow = () => T.deck ? T.deck.now() - zero() : T.paused ? T.pos : T.pos + (ctx.currentTime - T.at) * T.rate, posSeen = () => T.deck || T.paused ? posNow() : T.pos + (ctx.currentTime - (ctx.outputLatency || 0) - T.at) * T.rate;

/* ---------- playing along to a recording ---------- */
let deck, tube, tape, tubeId = '', taps = null, fixing = false; const moved = () => S.off[song.id] ||= [0, 0], lined = () => song.timed || S.sync[song.id], zero = () => !song.yt ? 0 : song.timed ? (S.off[song.id] || [0, 0])[0] + (S.off[song.id] || [0, 0])[1] : S.sync[song.id]?.at || 0; // moved: [set by the player, found while playing]
const record = f => f.timed ? { ...f, rec: true } : { ...Famous.make(f, S.sync[f.id], S.sync[f.id]?.secs), rec: true };
// The panel next to the notes: the video in its own player, and the controls that line the notes up with it.
function side() {
  const on = !!song.rec; $('side').hidden = !on; document.querySelector('.duo').classList.toggle('two', on); $('tube').hidden = !song.yt; taps = null; if (!song.yt && tube && tubeId) { tube.pause(); $('tube').replaceChildren(); tubeId = ''; tube = null; } if (on) sync(); if (song.yt && tubeId !== song.yt) $('tube').innerHTML = '<p class="dim">The video opens here when you press Play.</p>';
}
function sync() {
  if (song.timed) return syncTimed(); const y = song.yt && S.sync[song.id], names = [...new Set(song.chords.map(c => c.name))].slice(0, 8).join('  ');
  $('sync').innerHTML = `<h2>Chords: ${names}</h2>` + (!song.yt ? '<p class="dim">These chords were found by listening to your file. They are a good guess, not a perfect one.</p><button id="drop">Remove from the list</button>' : (song.whole ? '' : '<p class="dim">These chords cover most of the song. One section differs.</p>') + (taps ? `<p><b>Tap the beat.</b> Start on the first chord (${song.loop[0].name}) and keep tapping evenly.</p><button id="tap" class="hot big">${taps.length ? `${taps.length} of 8` : 'Tap here or press T'}</button>` : y ? `<details id="fix" ${fixing ? 'open' : ''}><summary>Notes not lined up?</summary><div class="row"><button data-y="one">First chord is now</button><button data-y="-1">◀ One beat</button><button data-y="1">One beat ▶</button><button data-y="tap">Tap again</button></div><label>Each chord lasts <select id="ylen"><option value=".5">half as long</option><option value="1">normal</option><option value="2">twice as long</option></select></label></details>` : '<p class="dim">Press Play. When the first chord starts, tap along with the beat 8 times.</p>')) + '<label class="check"><input type="checkbox" id="help"> Play the chords quietly for me</label>';
  if ($('fix')) $('fix').ontoggle = e => fixing = e.target.open;
  if ($('ylen')) { $('ylen').value = y.x || 1; $('ylen').onchange = e => { S.sync[song.id].x = +e.target.value; resync(); }; } $('help').checked = S.help; $('help').onchange = e => { S.help = e.target.checked; save(); if (T && T.deck) fillRec(); };
}
// Songs with exact timings only need moving when the video starts a little earlier or later than the record.
function syncTimed() {
  $('sync').innerHTML = `<h2>Chords: ${[...new Set(song.chords.map(c => c.name))].slice(0, 8).join('  ')}</h2>` + (taps ? `<p><b>Listen, and tap each time the chord changes.</b></p><button id="tap" class="hot big">${taps.length ? `${taps.length} of 5` : 'Tap here or press T'}</button><button data-y="stop">Cancel</button>` : `<p class="dim">Every chord comes at the moment it has on the record.</p><details id="fix" ${fixing ? 'open' : ''}><summary>Notes not lined up?</summary><div class="row"><button data-y="-1">Notes sooner</button><button data-y="1">Notes later</button><button data-y="tap">Tap the chord changes</button></div><p class="dim">${Math.abs(zero()) < .02 ? 'Not moved.' : `Moved ${Math.abs(zero()).toFixed(1)} seconds ${zero() > 0 ? 'later' : 'sooner'}.`}</p></details>`) + '<label class="check"><input type="checkbox" id="help"> Play the chords quietly for me</label>';
  if ($('fix')) $('fix').ontoggle = e => fixing = e.target.open; $('help').checked = S.help; $('help').onchange = e => { S.help = e.target.checked; save(); if (T && T.deck) fillRec(); };
}
$('sync').onpointerdown = e => { if (e.target.id === 'tap') tap(); };
$('sync').onclick = e => { const k = e.target.dataset.y; if (e.target.id === 'drop') { stop(); const id = song.id; Own.remove(id).then(() => { OWN.splice(OWN.findIndex(o => o.id === id), 1); pick('riff'); }); return; } if (!k) return; if (song.timed) { if (k === 'stop') { taps = null; return sync(); } if (k === 'tap') { if (!T) start('listen').then(() => { taps = []; sync(); }); else { taps = []; if (T.paused) resume(false), T.deck.play(); sync(); } return; } S.off[song.id] = [Math.round((zero() + k * .1) * 100) / 100, 0]; return resync(); } const y = S.sync[song.id], loop = song.loopLen * y.spb; if (k === 'tap') { taps = []; if (!T) return start('play'); const held = T.paused; beginTap(); if (held) resume(); return; } if (!T || !T.deck) return; if (k === 'one') { const now = T.deck.now() - .12, n = Math.round((now - y.at) / loop); y.at = now - n * loop; while (y.at < -.05) y.at += loop; } else y.at += k * y.spb; if (y.at < 0) y.at += loop; resync(); };
// The notes move but the record keeps playing. Everything already behind stays scored.
function resync() { save(); const was = T, L = S.level; if (was) { keepLevel(was); song = record(ALL().find(s => s.id === song.id)); prepare(); S.level = L; joinRec(was); } else load(); sync(); }
const prepare = () => { song.levels.forEach(l => Arrange.strokes(l.notes, song.bpb)); if (!song.timed) { song.at = b => b * song.spb; song.beat = t => t / song.spb; } song.ct = song.chords.map(c => ({ t: song.at(c.b), z: song.at(c.b + c.d), name: c.name })); };
function joinRec(was) { const from = was.deck.now() - zero() + .6, ev = notesAt(was.lv); for (const e of ev) if (e.t < from) e.state = 'skip'; scorer = was.listen ? null : new Scorer(ev, { cents: S.cents.map(c => c || 0), from }); T = { ...was, a: 0, z: song.length, ev: scorer ? scorer.ev : ev, base: undefined, tapping: false, last: [], run: 0 }; fillRec(); pips(T.lv); loopDraw(); }
const fillRec = () => { const p = posNow(); T.list = S.help || (T.listen && song.own) ? T.ev.filter(e => e.need <= 2).map(e => ({ t: e.t, d: e.d, up: e.up, n: midis(e.full) })) : []; T.next = T.list.findIndex(e => e.t > p); if (T.next < 0) T.next = T.list.length; };
async function beginRec(a, z, L, ev, listen) {
  notice(''); $('card').hidden = false; $('card').innerHTML = `<h1>${song.title}</h1><p>Opening the ${song.yt ? 'video' : 'file'}…</p>`; const id = song.id;
  try {
    if (song.yt) { tube ||= watch(new Tube($('tube'))); deck = tube; if (tubeId !== song.yt) { tubeId = ''; await deck.load(song.yt); tubeId = song.yt; } }
    else { tape ||= watch(new Tape(ctx, master)); deck = tape; if (deck.id !== song.id) { await deck.load(song.blob); deck.id = song.id; } }
  } catch (e) { modes(); notice(`${e.message} Pick another song, or play one of the built-in songs.`); return card(); }
  if (song.id !== id) return; const y = lined(); if (song.yt && !song.timed && y && Math.abs((y.secs || 0) - deck.secs) > 2 && deck.secs) { y.secs = deck.secs; save(); song = record(ALL().find(s => s.id === id)); prepare(); [a, z] = range(); ev = notesAt(L); scorer = listen ? null : new Scorer(ev, { cents: S.cents.map(c => c || 0) }); }
  $('card').hidden = true; T = { deck, rate: 1, a, z, lv: L, pts: 0, run: 0, last: [], hold: -1e9, ev: scorer ? scorer.ev : ev, listen, list: [], next: 0 };
  deck.volume(Math.pow(S.band / 100, song.yt ? 1 : 1.6)); deck.speed(S.speed / 100); deck.seek(song.yt && !y ? 0 : Math.max(0, a + zero() - 6 * song.spb)); await deck.play(); if (song.yt && !y) beginTap(); pips(L); hud(); modes(); if (y || song.own) fillRec();
  clearInterval(timer); timer = setInterval(() => {
    if (!T || !T.deck || T.paused) return; T.rate = T.deck.clock.rate || 1; const p = posNow(); if (T.deck.clock.run && !T.tapping) while (T.next < T.list.length && T.list[T.next].t < p + .15 * T.rate) { const e = T.list[T.next++]; if (e.t > p - .1) band.play({ k: 'guide', d: Math.min(2, e.d / song.spb), up: e.up, n: e.n }, ctx.currentTime + Math.max(0, (e.t - p) / T.rate), song.spb / T.rate); }
    if (!T.tapping && (p > T.z + .45 || T.deck.ended)) finish();
  }, 25); loopDraw();
}
function beginTap() { taps = []; T.tapping = true; $('call').textContent = ''; sync(); say('Tap the beat from the first chord', '#ffb054', 2500); }
function tap() {
  if (!taps || !T || !T.deck || !T.deck.clock.run) return; const t = T.deck.now(); if (song.timed) return tapTimed(t); if (taps.length && t - taps[taps.length - 1] > 3) taps = []; taps.push(t); if (taps.length < 8) return sync();
  const f = Famous.fitTaps(taps, song.bpm), was = T; taps = null; if (f.err > .09) { say('A bit uneven. Try once more', '#ff7a66', 1500); return beginTap(); } S.sync[song.id] = { at: Math.max(0, f.at), spb: f.spb, x: S.sync[song.id]?.x || 1, secs: was.deck.secs }; T = null; resyncFrom(was); say(`Got it: ${Math.round(60 / f.spb)} beats a minute`, '#7be08f', 1400);
}
function tapTimed(t) {
  if (taps.length && t - taps[taps.length - 1] < .25) return; taps.push(t); if (taps.length < 5) return sync(); const f = Famous.fitChanges(taps, song.ct); taps = null;
  if (f.err > .18) { say('That did not fit the chords. Try once more', '#ff7a66', 1800); taps = []; return sync(); } S.off[song.id] = [Math.round(f.off * 100) / 100, 0]; resync(); say('Lined up', '#7be08f', 1400);
}
function resyncFrom(was) { save(); song = record(ALL().find(s => s.id === song.id)); prepare(); joinRec(was); sync(); }
// Live bands speed up and slow down. Once the player is locked in, the notes follow the way they play.
// With exact timings only a small constant gap is possible, so that is moved once the player is locked in, by a third of a second at most.
function follow() {
  if (!T.deck || !song.yt || !scorer.sure || scorer.hits < 6) return;
  if (song.timed) { const d = scorer.shift, m = moved(), to = Math.max(-.35, Math.min(.35, m[1] + d * .5)), by = to - m[1]; if (Math.abs(d) < .04 || Math.abs(by) < .005) return; m[1] = to; scorer.shift -= by; scorer.off = scorer.off.map(x => x - by); return; }
  if (T.base === undefined) return T.base = scorer.shift; const d = scorer.shift - T.base; if (Math.abs(d) < .02) return; S.sync[song.id].at += d * .5; scorer.shift -= d * .5;
}
// Adds points to the total and says what they unlocked.
function earn(p) { const a = rankOf(S.xp); S.xp += Math.round(p); const b = rankOf(S.xp); save(); ranks(); return b > a ? `<p class="rankup">New rank: ${RANKS[b][1]}. You unlocked ${PRIZE.slice(a + 1, b + 1).join(', ')}.</p>` : ''; }
function done(html, buttons) { modes(); const c = $('card'); c.hidden = false; c.innerHTML = html + '<div class="row"></div>'; buttons.forEach(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; if (!i) b.className = 'hot'; b.onclick = f; c.lastChild.append(b); }); draw(); }
const keepLevel = t => { if (!t.listen && !t.wait && S.grow && t.lv) S.lv[key()] = t.lv; };
function stop() { if (!T) return; const t = T; t.deck?.pause(); taps = null; T = null; if (song.rec) setTimeout(sync); keepLevel(t); if (!t.listen) earn(t.pts); report(); clearInterval(timer); band.stop(); refresh(); modes(); }
function finish() {
  const s = scorer, t = T, loop = $('loop').value !== ''; if (t.listen) { if (loop) return begin(); t.deck?.pause(); T = null; clearInterval(timer); return done(`<h1>That's ${song.title}</h1><p>Your turn. Start with ${levels()[startLevel()]}, and the band plays the rest.</p>`, [['Play', () => start('play')], ['Wait for me', () => start('wait')], ['Listen again', () => start('listen')]]); }
  if (loop) { say(`${pct(s.accuracy * 100)}`, '#ffb054', 900); keepLevel(t); earn(t.pts); return begin(); }
  t.deck?.pause(); T = null; keepLevel(t); report(); clearInterval(timer); const all = t.ev.filter(e => e.state !== 'skip'), m = all.reduce((x, e) => x + (e.state === 'hit' ? (e.whole || e.n).length / e.full.length : 0), 0) / Math.max(1, all.length), k = key(), n = starsOf(m), record = t.pts > (S.top[k] || 0) && S.top[k]; S.top[k] = Math.max(S.top[k] || 0, Math.round(t.pts)); S.mast[k] = Math.max(S.mast[k] || 0, m); const up = earn(t.pts), i = ALL().findIndex(q => q.id === song.id), next = ALL()[(i + 1) % ALL().length], to = STARS[n];
  pips(t.lv); done(`<div class="bigstars" aria-label="${n} of 5 stars">${[...starText(n)].map((x, i) => `<i style="animation-delay:${i * .14}s">${x}</i>`).join('')}</div><h1>${num(t.pts)} points</h1><p>You hit ${pct(s.accuracy * 100)} of your notes and played ${pct(m * 100)} of the whole part. Longest streak: ${s.best}.${record ? ' New best score.' : ''}</p><p>${to ? `Next star at ${pct(to * 100)} of the part.` : 'All five stars.'} ${t.lv < 6 ? `You start at level ${S.lv[k] || t.lv} next time.` : ''}</p>${up}`, [['Play again', () => start('play')], [`Next: ${next.title}`, () => pick(next.id)]]);
}
// Saves what the game heard in the last play (local file only), so missed notes can be investigated.
let take = [];
function report() {
  if (!scorer || !scorer.log.length || S.mode !== 'play' || window.TESTING || !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return; const s = scorer, bufs = take; take = [];
  const r = { song: song.id, level: S.level, ladder: S.lv[key()], speed: S.speed, lagMs: Math.round(lag() * 1000), shiftMs: Math.round(s.shift * 1000), sure: s.sure, hits: s.hits, misses: s.misses, cents: S.cents, audioStart: bufs.length ? bufs[0].t : 0, notes: s.ev.filter(n => n.state === 'hit' || n.state === 'miss').map(n => [+n.t.toFixed(3), n.state, Math.round(n.err * 1000), n.n]), onsets: s.log };
  fetch('/save/play', { method: 'POST', body: JSON.stringify(r) }).catch(() => {}); if (!bufs.length) return;
  const a = new Int16Array(bufs.length * 512); bufs.forEach((x, i) => { for (let k = 0; k < 512; k++) a[i * 512 + k] = Math.max(-1, Math.min(1, x.b[k])) * 32767; }); fetch('/save/playaudio', { method: 'POST', body: a.buffer }).catch(() => {});
}
function card() {
  if (!song || T) return; const l = song.levels[S.level], k = key(), off = S.cents.filter(x => x !== null && Math.abs(x) > 40).length, un = S.cents.every(x => x === null), L = startLevel();
  done(`<h1>${song.title}</h1><p>${l.name}. ${l.hint}.</p><p>You start with ${levels()[L]}. ${S.grow && L < 6 ? 'More comes in as you hit them.' : ''}</p>${S.top[k] ? `<p><span class="stars">${starText(starsOf(S.mast[k] || 0))}</span> Best: ${num(S.top[k])} points.</p>` : ''}${un ? '<p>Check your tuning first, so the game knows your strings.</p>' : off ? `<p>${off} string${off > 1 ? 's are' : ' is'} well out of tune.</p>` : ''}`,
    [['Play', () => start('play')], ['Listen first', () => start('listen')], ['Wait for me', () => start('wait')], ...(un || off ? [['Open tuner', async () => { show('tuner'); if (!stream) await connect(); }]] : [])]);
}
let sayT; function say(t, col, ms = 350) { const c = $('call'); c.textContent = t; c.style.color = col; c.style.transition = 'none'; c.style.opacity = 1; clearTimeout(sayT); if (ms) sayT = setTimeout(() => { c.style.transition = 'opacity .35s'; c.style.opacity = 0; }, ms); }
// Settings pause the song. Closing them carries on, or starts again if the speed or the section changed.
let redo = false, held = false; $('tools').onclick = () => { redo = false; held = !!T && !T.paused; pause(); $('set').showModal(); }; $('setshut').onclick = () => $('set').close(); $('set').onclose = () => { if (T && redo) $('again').onclick(); else if (held) resume(); held = false; };
$('go').onclick = play; $('pause').onclick = () => T && T.paused ? resume() : pause(); $('again').onclick = () => { if (T) { const t = T; keepLevel(t); if (!t.listen) earn(t.pts); T = null; band.stop(); begin(); } else play(); }; $('speed').value = S.speed; $('speedv').textContent = S.speed + '%'; $('speed').oninput = e => { S.speed = +e.target.value; $('speedv').textContent = S.speed + '%'; save(); }; $('speed').onchange = () => { redo = true; }; $('loop').onchange = () => { if (T) redo = true; else { events = notesAt(startLevel()); draw(); } };
addEventListener('keydown', e => { if (e.code === 'KeyT' && taps && !e.repeat) { e.preventDefault(); return tap(); } if (e.code === 'Space' && !/INPUT|SELECT|BUTTON|SUMMARY/.test(e.target.tagName) && view === 'play' && !document.querySelector('dialog[open]')) { e.preventDefault(); T ? $('pause').onclick() : play(); } });
// A clicked button gives the space bar back to Pause.
addEventListener('click', e => { if (e.detail && view === 'play') e.target.closest?.('button')?.blur(); });
function draw() {
  if (view !== 'play') return; const easy = S.view === 'easy', ev = T ? T.ev : events, first = events.find(e => e.state === 'wait'), p = T ? (T.wait ? T.pos : posSeen()) : first ? first.t - song.spb : 0; $('tab').hidden = easy; $('road').className = easy ? 'easy' : '';
  const cn = song.ct.find(c => c.z > p + .02), cx = song.ct[song.ct.indexOf(cn) + 1]; $('chordbox').hidden = easy; if (!easy) { $('chord').textContent = cn ? cn.name : ''; $('chordnext').textContent = cx ? 'then ' + cx.name : 'chord'; } const rt = T && T.deck ? T.rate : S.speed / 100;
  if (easy) reader.draw($('road'), T && T.tapping ? [] : ev, T && T.tapping ? 0 : p, rt, song, S.flip, T && T.wait); else road.draw(ev, p, S.speed / 100, song.spb, S.flip, song.bpb);
}
$('look').value = S.view; $('look').onchange = e => { S.view = e.target.value; save(); draw(); };
function loopDraw() { if (!T) return; const me = T; if (T.wait && !T.paused) waitStep(); draw(); requestAnimationFrame(() => { if (T === me) loopDraw(); }); }
setInterval(() => { $('lvl').style.width = Math.max(0, Math.min(100, (20 * Math.log10(level + 1e-9) + 90) * 1.7)) + '%'; if (performance.now() - heardAt > 900) $('heard').textContent = '–'; if (ctx && view === 'amp') $('delay').textContent = `Delay from string to speaker: about ${Math.round(lag() * 1000)} ms. Wired headphones or the Mac speakers are best. Bluetooth is too slow to play along with.`; }, 80);
// The player's own files
$('addown').onclick = () => $('ownfile').click(); $('ownfile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('addown').disabled = true; $('addsay').textContent = 'Reading the file…';
  try { const s = await Own.add(f, p => $('addsay').textContent = `Finding the beat and the chords: ${pct(p * 100)}`), i = OWN.findIndex(o => o.id === s.id); if (i >= 0) OWN[i] = s; else OWN.push(s); $('addsay').textContent = ''; pick(s.id); $('list').close(); } catch (x) { $('addsay').textContent = x.message; } $('addown').disabled = false;
};
Own.all().then(l => { OWN.push(...l); if (l.some(s => s.id === S.song)) load(); }).catch(() => {});
addEventListener('resize', draw); strings(); marks(); ranks(); load(); modes(); inputs(); outputs();
