// Sends raw guitar audio to the page, and passes a copy to the amp through a gate that also stops feedback.
// The gate opens only on a pick attack. A plucked string always fades, so sound that holds steady or
// grows without a new pick is the speaker feeding back: it is cut, and the signal is turned down a little.
class Capture extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'gateDb', defaultValue: -82, minValue: -120, maxValue: -30, automationRate: 'k-rate' }, { name: 'guard', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' }]; }
  constructor() {
    super(); this.b = new Float32Array(512); this.n = 0; this.prev = 0; this.env = 0; this.edge = 0; this.g = 0; this.open = false; this.age = 1e9; this.low = 0; this.quiet = 0; this.duck = 0; this.dg = 1; this.peak = 0; this.told = true; this.since = 1e9; this.firm = 0; this.hi = 0; this.lo = 1e9;
    this.edges = new Float32Array(24); this.envs = new Float32Array(24); this.hist = new Float32Array(80); this.k = 0; // edge every 64 samples, level every 480
    this.port.onmessage = e => { if (e.data === 'reset') this.duck = 0; };
  }
  howl() { // coming straight back means the loop is still strong: turn down harder
    this.open = false; this.age = 0; this.duck = Math.min(36, this.duck + (this.since < 3 * sampleRate ? 10 : 5)); this.since = 0; this.firm = 0; this.port.postMessage({ howl: this.duck }); }
  process(inputs, outputs, params) {
    const x = inputs[0][0], y = outputs[0] && outputs[0][0]; if (!x) return true;
    const on = Math.pow(10, params.gateDb[0] / 20), guard = params.guard[0] > .5, want = Math.pow(10, -this.duck / 20);
    for (let i = 0; i < x.length; i++) {
      const v = x[i], a = Math.abs(v), d = Math.abs(v - this.prev); this.prev = v; this.age++; this.k++; this.since++; this.firm++;
      this.env = a > this.env ? a : this.env * .99965; this.edge = d > this.edge ? d : this.edge * .9983;
      if (this.k % 64 === 0) {
        const past = (this.edges[11] + this.edges[13] + this.edges[15]) / 3; this.edges.copyWithin(1, 0); this.edges[0] = this.edge;
        const was = (this.envs[11] + this.envs[13] + this.envs[15]) / 3; this.envs.copyWithin(1, 0); this.envs[0] = this.env;
        const jump = Math.max(this.edge / (past + 1e-9), this.env / (was + 1e-9)); // how much louder than 15 ms ago
        if (this.env > on && jump > (this.open ? 1.3 : 1.8) && this.age > (this.open ? 2900 : 1500)) { if (jump > 1.8 || !this.open) { this.firm = 0; this.hi = 0; this.lo = 1e9; } this.open = true; this.age = 0; this.low = 1e9; this.peak = 0; this.told = false; this.hist.fill(1e9); }
      }
      if (this.age < 4800) this.peak = Math.max(this.peak, a); else if (!this.told) { this.told = true; this.duck = Math.max(0, this.duck - .25); this.port.postMessage({ pick: this.peak }); }
      if (this.open) {
        this.quiet = this.env < on * .6 ? this.quiet + 1 : 0; if (this.quiet > 2400) this.open = false;
        if (guard && this.k % 480 === 0 && this.firm > 4800) { // backstop: 2 s nearly flat without a firm pick
          this.hi = Math.max(this.hi, this.env); this.lo = Math.min(this.lo, this.env);
          if (this.hi > 2.2 * this.lo) { this.hi = this.lo = this.env; this.firm = 4801; } else if (this.firm > 96000 && this.env > on) this.howl();
        }
        if (this.open && guard && this.k % 480 === 0 && this.age > 9600) {
          this.low = Math.min(this.low, this.env); const then = this.hist[79]; this.hist.copyWithin(1, 0); this.hist[0] = this.env;
          if (this.env > on && (this.env > 1.8 * this.low || (then < 1e8 && this.env > .84 * then))) this.howl();
        }
      } else if (!guard && this.env > on) this.open = true;
      this.g += ((this.open ? 1 : 0) - this.g) * (this.open ? .02 : .0009); this.dg += (want - this.dg) * .001;
      if (y) y[i] = v * this.g * this.dg;
      this.b[this.n++] = v;
      if (this.n === 512) { this.port.postMessage({ b: this.b.slice(), t: (currentFrame + i + 1) / sampleRate }); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('capture', Capture);
