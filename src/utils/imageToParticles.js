/*
  Photo -> drone lattice (the "dot-matrix portrait" look of the reference).

  1. The portrait is a high-contrast monochrome image (see tools/prepare_portrait.py).
     Bright = lit skin / highlights, black = background & shadows.
  2. Empty margins are cropped, then the image is sampled on a REGULAR square lattice
     (every drone has its own fixed grid slot, like a real light show).
  3. Each lattice cell's average brightness becomes that drone's brightness. Black cells get no drone.
  4. The lattice resolution is chosen automatically so that the lit cells use ~all `count` drones,
     i.e. the densest possible portrait for this device.
  Lit drones come first in the arrays; unused drones are parked (brightness 0) and can be reused
  for other formations (e.g. the heart ring around the final portrait).
*/
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

function load(source) {
  if (typeof source !== 'string') return Promise.resolve(source)
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Cannot load ' + source)); i.src = source })
}

// Used automatically if a portrait file is missing, so the show never breaks.
export function placeholderPortrait() {
  const c = mk(400, 520), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 400, 520)
  const sh = g.createRadialGradient(200, 520, 20, 200, 520, 220); sh.addColorStop(0, '#ddd'); sh.addColorStop(1, '#333')
  g.fillStyle = sh; g.beginPath(); g.ellipse(200, 540, 190, 190, 0, 0, 7); g.fill(); g.fillStyle = '#aaa'; g.fillRect(172, 300, 56, 80)
  const hd = g.createRadialGradient(180, 190, 10, 200, 210, 120); hd.addColorStop(0, '#fff'); hd.addColorStop(1, '#777')
  g.fillStyle = hd; g.beginPath(); g.ellipse(200, 210, 100, 125, 0, 0, 7); g.fill()
  g.fillStyle = '#222'; g.beginPath(); g.ellipse(200, 120, 112, 70, 0, Math.PI, 0); g.fill(); return c
}

// Optional quick preparation for raw (unprocessed) photos: contrast stretch + local contrast + soft oval.
function autoPrepare(lum, w, h, o) {
  const { cx = 0.5, cy = 0.48, rx = 0.45, ry = 0.55 } = o
  const sorted = Float32Array.from(lum).sort(), lo = sorted[(sorted.length * 0.02) | 0], hi = sorted[(sorted.length * 0.98) | 0]
  const out = new Float32Array(lum.length)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r2 = ((x / w - cx) / rx) ** 2 + ((y / h - cy) / ry) ** 2
    out[y * w + x] = clamp((lum[y * w + x] - lo) / (hi - lo + 1e-6)) * Math.pow(clamp(1.6 - r2 * 1.2), 1.5)
  }
  return out
}

export async function imageToParticles(source, o = {}) {
  const { count = 6000, thr = 0.13, gamma = 0.85, prepared = true, seed = 1, maxCols = 260 } = o
  let img
  try { img = await load(source) } catch (e) { console.warn(e.message, '-> using placeholder'); img = placeholderPortrait() }
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height

  // --- pass 1: coarse look to find the bounding box and the fraction of lit area
  const PW = 200, PH = Math.round((PW * ih) / iw)
  const pc = mk(PW, PH), pg = pc.getContext('2d', { willReadFrequently: true }); pg.drawImage(img, 0, 0, PW, PH)
  const pd = pg.getImageData(0, 0, PW, PH).data
  let pl = new Float32Array(PW * PH)
  for (let i = 0; i < pl.length; i++) pl[i] = (0.299 * pd[i * 4] + 0.587 * pd[i * 4 + 1] + 0.114 * pd[i * 4 + 2]) / 255
  if (!prepared) pl = autoPrepare(pl, PW, PH, o)
  let x0 = PW, x1 = 0, y0 = PH, y1 = 0
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (pl[y * PW + x] > thr + 0.05) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = PW - 1; y1 = PH - 1 }
  const padx = 2, pady = 2
  x0 = Math.max(0, x0 - padx); y0 = Math.max(0, y0 - pady); x1 = Math.min(PW - 1, x1 + padx); y1 = Math.min(PH - 1, y1 + pady)
  let lit = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (pl[y * PW + x] > thr) lit++
  const frac = clamp(lit / ((x1 - x0 + 1) * (y1 - y0 + 1)), 0.15, 1)

  // source rectangle (in source pixels) and its aspect
  const sx = (x0 / PW) * iw, sy = (y0 / PH) * ih, sw = ((x1 - x0 + 1) / PW) * iw, sh = ((y1 - y0 + 1) / PH) * ih
  const aspect = sw / sh

  // --- pass 2: lattice sized so lit cells ~= drones available
  const cells = (count / frac) * 1.0
  let cols = Math.round(Math.sqrt(cells * aspect)); cols = Math.min(maxCols, Math.max(40, cols))
  const rows = Math.round(cols / aspect)
  const lc = mk(cols, rows), lg = lc.getContext('2d', { willReadFrequently: true })
  lg.imageSmoothingEnabled = true; lg.imageSmoothingQuality = 'high'
  lg.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows)
  const d = lg.getImageData(0, 0, cols, rows).data, n = cols * rows
  let lum = new Float32Array(n)
  for (let i = 0; i < n; i++) lum[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255
  if (!prepared) lum = autoPrepare(lum, cols, rows, o)

  // keep the `count` brightest lit cells
  let idx = []
  for (let i = 0; i < n; i++) if (lum[i] > thr) idx.push(i)
  if (idx.length > count) { idx.sort((a, b) => lum[b] - lum[a]); idx = idx.slice(0, count); idx.sort((a, b) => a - b) }
  const L = idx.length, rand = rng(seed)
  const pos = new Float32Array(count * 3), bright = new Float32Array(count)
  for (let k = 0; k < count; k++) {
    const real = k < L, i = idx[real ? k : (k * 7919) % L], gx = i % cols, gy = (i / cols) | 0
    const l = lum[i]
    pos[k * 3] = ((gx + 0.5) / cols - 0.5) * aspect + (real ? 0 : (rand() - 0.5) * 0.02)
    pos[k * 3 + 1] = -((gy + 0.5) / rows - 0.5)
    // gentle dome so the face has real depth when the camera moves; bright = slightly closer
    const dx = ((gx + 0.5) / cols - 0.5) * 2, dy = ((gy + 0.5) / rows - 0.5) * 2
    pos[k * 3 + 2] = (0.045 * (1 - 0.5 * (dx * dx + dy * dy)) + (l - 0.5) * 0.015)
    bright[k] = real ? clamp(0.10 + 0.90 * Math.pow(clamp((l - thr) / (1 - thr)), gamma)) : 0
  }
  return { pos, bright, aspect, lit: L, size: 1.55 / rows, cols, rows }
}
