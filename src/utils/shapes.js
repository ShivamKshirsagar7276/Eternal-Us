// Procedural formations. All shapes are normalised: height ~ 1, centred on the origin.
const rand = (a, b) => a + Math.random() * (b - a)
const inHeart = (X, Y) => (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0
const toUnit = (X, Y) => [X / 2.2, (Y - 0.12) / 2.2]

export function heartShape(N) {
  // jittered lattice inside the heart -> looks like a real drone grid
  const area = (() => { let c = 0; const g = 0.02; for (let X = -1.3; X < 1.3; X += g) for (let Y = -1.1; Y < 1.4; Y += g) if (inHeart(X, Y)) c++; return c * g * g })()
  const g = Math.sqrt(area / N), pts = []
  for (let X = -1.3; X < 1.3; X += g) for (let Y = -1.1; Y < 1.4; Y += g) { const x = X + rand(-0.3, 0.3) * g, y = Y + rand(-0.3, 0.3) * g; if (inHeart(x, y)) pts.push([x, y]) }
  while (pts.length < N) { const x = rand(-1.3, 1.3), y = rand(-1.1, 1.4); if (inHeart(x, y)) pts.push([x, y]) }
  pts.sort(() => Math.random() - 0.5); pts.length = N
  const pos = new Float32Array(N * 3), bright = new Float32Array(N)
  pts.forEach(([X, Y], i) => {
    const [x, y] = toUnit(X, Y), r = Math.hypot(X, Y - 0.2)
    pos.set([x, y, (1 - Math.min(1, r / 1.3)) * 0.08 + rand(-0.01, 0.01)], i * 3)
    bright[i] = 0.55 + 0.45 * Math.min(1, r / 1.2) + rand(-0.05, 0.05)    // glowing rim
  })
  return { pos, bright, aspect: 1.1, size: 1.55 * g / 2.2, pulse: true }
}

// Drones hovering on the ground, ready to launch.
export function groundShape(N) {
  const pos = new Float32Array(N * 3), bright = new Float32Array(N)
  for (let i = 0; i < N; i++) { pos.set([rand(-0.9, 0.9), rand(-0.78, -0.7), rand(-0.3, 0.3)], i * 3); bright[i] = 0.25 }
  return { pos, bright, aspect: 1.8, size: 0.01 }
}
// Loose scattered swarm high in the sky.
export function swarmShape(N) {
  const pos = new Float32Array(N * 3), bright = new Float32Array(N)
  for (let i = 0; i < N; i++) { pos.set([rand(-0.9, 0.9), rand(-0.45, 0.55), rand(-0.5, 0.5)], i * 3); bright[i] = rand(0.35, 0.8) }
  return { pos, bright, aspect: 1.8, size: 0.011 }
}
// Dissolve: from the current layout, drift outward into glowing dust.
export function dissolveFrom(cur, N) {
  const pos = new Float32Array(N * 3), bright = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const a = rand(0, 6.283), r = rand(0.1, 0.45)
    pos[i * 3] = cur[i * 3] + Math.cos(a) * r; pos[i * 3 + 1] = cur[i * 3 + 1] + Math.sin(a) * r * 0.8 + 0.1; pos[i * 3 + 2] = cur[i * 3 + 2] + rand(-0.4, 0.4); bright[i] = rand(0.5, 1)
  }
  return { pos, bright, size: 0.009, world: true }
}

// Parametric heart outline (height 1, centred) -> used as the glowing ring around the final portrait.
function heartCurve(t) {
  const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
  return [x / 29, (y + 2.5) / 29]          // y spans about -17..12 -> centred, height ~1
}
/*
  Final formation: the best portrait shrunk to sit inside a glowing multi-layer heart.
  Lit portrait drones keep their indices; the parked (brightness 0) drones become the heart ring,
  so during the morph they fly out of the portrait and light up around it.
*/
export function composeFinal(portrait, N) {
  const asp = portrait.aspect, s = Math.min(0.72 / asp, 0.6), dy = 0.09
  const pos = new Float32Array(N * 3), bright = new Float32Array(N)
  const L = portrait.lit
  for (let i = 0; i < L; i++) { pos[i * 3] = portrait.pos[i * 3] * s; pos[i * 3 + 1] = portrait.pos[i * 3 + 1] * s + dy; pos[i * 3 + 2] = portrait.pos[i * 3 + 2] * s; bright[i] = portrait.bright[i] }
  const M = N - L, perim = 3.9, sp = 0.0072, perLayer = perim / sp, layers = Math.max(1, Math.ceil(M / perLayer))
  for (let k = 0; k < M; k++) {
    const layer = k % layers, t = ((Math.floor(k / layers) + (layer % 2) * 0.5) / Math.ceil(M / layers)) * Math.PI * 2
    const [x, y] = heartCurve(t), sc = 1 - layer * 0.0125, i = L + k
    pos[i * 3] = x * sc; pos[i * 3 + 1] = y * sc; pos[i * 3 + 2] = (Math.random() - 0.5) * 0.01
    bright[i] = 1 - layer * 0.08
  }
  return { pos, bright, aspect: 1.12, size: 1.7 * s / portrait.rows, pulse: true }
}
