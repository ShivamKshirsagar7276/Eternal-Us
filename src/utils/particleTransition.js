/*
  Morphs N particles from their current positions to a new formation.
  Each particle has its own start delay and a small curl offset, so formations
  flow together like a swarm rather than sliding linearly.
*/
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

export class ParticleMorph {
  constructor(n) {
    this.n = n
    this.pos = new Float32Array(n * 3); this.from = new Float32Array(n * 3); this.to = new Float32Array(n * 3)
    this.bright = new Float32Array(n); this.fromB = new Float32Array(n); this.toB = new Float32Array(n)
    this.delay = Float32Array.from({ length: n }, Math.random)
    this.curl = Float32Array.from({ length: n * 3 }, () => Math.random() - 0.5)
    this.size = 0.012; this.fromS = 0.012; this.toS = 0.012
    this.t = 0; this.dur = 1; this.active = false; this.stagger = 0.45; this.amp = 1; this.resolve = null
  }
  snap(l) { this.pos.set(l.pos); this.bright.set(l.bright); this.size = l.size; this.active = false }
  go(l, dur, { stagger = 0.45, amp = 1 } = {}) {
    this.from.set(this.pos); this.fromB.set(this.bright); this.to = l.pos; this.toB = l.bright
    this.fromS = this.size; this.toS = l.size; this.t = 0; this.dur = dur; this.stagger = stagger; this.amp = amp; this.active = true
    return new Promise((r) => { this.resolve = r })
  }
  update(dt) {
    if (!this.active) return false
    this.t += dt
    const e = this.t / this.dur, s = this.stagger, n = this.n
    for (let i = 0; i < n; i++) {
      const u = Math.min(1, Math.max(0, (e - this.delay[i] * s) / (1 - s))), k = ease(u), c = Math.sin(Math.PI * u) * 0.25 * this.amp, j = i * 3
      this.pos[j] = this.from[j] + (this.to[j] - this.from[j]) * k + this.curl[j] * c
      this.pos[j + 1] = this.from[j + 1] + (this.to[j + 1] - this.from[j + 1]) * k + this.curl[j + 1] * c
      this.pos[j + 2] = this.from[j + 2] + (this.to[j + 2] - this.from[j + 2]) * k + this.curl[j + 2] * c
      this.bright[i] = this.fromB[i] + (this.toB[i] - this.fromB[i]) * k
    }
    this.size = this.fromS + (this.toS - this.fromS) * ease(Math.min(1, e))
    if (e >= 1) { this.pos.set(this.to); this.bright.set(this.toB); this.size = this.toS; this.active = false; this.resolve?.() }
    return true
  }
}
