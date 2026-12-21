import { useEffect, useRef } from 'react'

/*
  Procedural glowing lilies (inspired by the reference): stems grow, buds open petal by petal,
  petals + light dust float upward. Petals are projected from 3D directions (azimuth/elevation)
  so the bloom feels dimensional. Additive blending gives the neon-glow look.
*/
const PALETTE = [[255, 110, 185], [255, 235, 245], [226, 80, 196], [255, 160, 205], [255, 255, 255]]
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
const easeOut = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3
const rand = (a, b) => a + Math.random() * (b - a)

export default function FlowerCanvas({ duration = 17, onDone }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const dpr = Math.min(devicePixelRatio || 1, 1.75)
    let W = 0, H = 0, raf, flowers = [], petals = [], dust = [], done = false
    const mobile = innerWidth < 700
    const build = () => {
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = mobile ? 4 : 6
      const order = [2, 3, 1, 4, 0, 5]
      flowers = Array.from({ length: n }, (_, i) => {
        const slot = order[i] % n, fx = (0.14 + 0.72 * (n === 1 ? 0.5 : slot / (n - 1)))
        const h = H * rand(0.42, 0.7), lean = rand(-0.08, 0.08) * W
        return { x: fx * W + rand(-14, 14), base: H * 1.03, h, lean, bend: rand(-0.1, 0.1) * W, delay: 0.3 + i * 1.15,
          col: PALETTE[i % 3], R: Math.max(40, Math.min(mobile ? 72 : 112, h * 0.23)), rot: rand(-0.4, 0.4), az: rand(0, 6.28), spawn: 0,
          leaves: [0.28, 0.46, 0.63].map((t, k) => ({ t, side: k % 2 ? 1 : -1, len: h * rand(0.16, 0.24) })) }
      })
      dust = Array.from({ length: mobile ? 40 : 80 }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(1, 2.8), v: rand(5, 22), ph: rand(0, 6.28), c: Math.random() < 0.7 ? PALETTE[0] : PALETTE[1] }))
    }
    build(); addEventListener('resize', build)

    const stemPt = (f, t) => { // quadratic bezier of the stem
      const x0 = f.x, y0 = f.base, cx = f.x + f.lean + f.bend, cy = f.base - f.h * 0.55, x1 = f.x + f.lean, y1 = f.base - f.h
      const u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]
    }
    const lens = (x, y, ang, len, wid) => {
      const c = Math.cos(ang), s = Math.sin(ang), px = -s, py = c
      ctx.beginPath(); ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + c * len * 0.5 + px * wid, y + s * len * 0.5 + py * wid, x + c * len, y + s * len)
      ctx.quadraticCurveTo(x + c * len * 0.5 - px * wid, y + s * len * 0.5 - py * wid, x, y)
    }

    const drawFlower = (f, t) => {
      const g = easeOut((t - f.delay) / 3.6)
      if (g <= 0) return
      const [r, gr, b] = f.col
      // stem
      ctx.lineCap = 'round'
      const steps = 40, end = Math.floor(steps * g)
      for (const [lw, al] of [[7, 0.07], [2.2, 0.6]]) {
        ctx.strokeStyle = `rgba(200,240,215,${al})`; ctx.lineWidth = lw; ctx.beginPath()
        for (let i = 0; i <= end; i++) { const [x, y] = stemPt(f, i / steps); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }
        ctx.stroke()
      }
      // leaves
      for (const L of f.leaves) {
        const lg = ease((g - L.t) / 0.3); if (lg <= 0) continue
        const [x, y] = stemPt(f, L.t), ang = L.side < 0 ? -Math.PI * 0.78 : -Math.PI * 0.22
        lens(x, y, ang, L.len * lg, L.len * 0.2 * lg)
        ctx.fillStyle = 'rgba(190,240,215,.12)'; ctx.fill(); ctx.strokeStyle = 'rgba(210,250,225,.55)'; ctx.lineWidth = 1.2; ctx.stroke()
      }
      // bloom
      const [hx, hy] = stemPt(f, Math.min(1, g)); const bl = ease((t - f.delay - 2.7) / 3.8)
      const bud = ease((g - 0.85) / 0.15)
      if (bud <= 0) return
      const R = f.R * (0.3 + 0.7 * bud)
      const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, R * 2.6)
      halo.addColorStop(0, `rgba(${r},${gr},${b},${0.35 * (0.3 + bl)})`); halo.addColorStop(1, `rgba(${r},${gr},${b},0)`)
      ctx.fillStyle = halo; ctx.fillRect(hx - R * 3, hy - R * 3, R * 6, R * 6)
      // petals: 6, sorted back-to-front
      const tilt = 0.5, P = []
      for (let k = 0; k < 6; k++) {
        const az = f.az + k * (Math.PI / 3) + (k % 2) * 0.1
        const el = (0.12 + (k % 2 ? 0.55 : 0.85) * bl) * (1 + 0.1 * Math.sin(t * 0.8 + k))   // 0 = closed, ~1.2 = open
        const dx = Math.sin(el) * Math.cos(az), dy = Math.cos(el), dz = Math.sin(el) * Math.sin(az)
        P.push({ k, sx: dx, sy: -(dy * Math.cos(tilt) - dz * Math.sin(tilt)), z: dz * Math.cos(tilt) + dy * Math.sin(tilt) })
      }
      P.sort((a, c) => a.z - c.z)
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(f.rot * (1 - bl * 0.6))
      for (const p of P) {
        const ang = Math.atan2(p.sy, p.sx), L = R * (0.7 + 0.3 * Math.hypot(p.sx, p.sy) + 0.2 * (1 - bl)), W2 = L * (0.2 + 0.2 * bl)
        const pg = ctx.createLinearGradient(0, 0, p.sx * L, p.sy * L)
        pg.addColorStop(0, 'rgba(255,255,255,.55)'); pg.addColorStop(0.5, `rgba(${r},${gr},${b},.28)`); pg.addColorStop(1, `rgba(${r},${gr},${b},.08)`)
        lens(0, 0, ang, L, W2); ctx.fillStyle = pg; ctx.fill()
        ctx.strokeStyle = `rgba(${r},${gr},${b},.22)`; ctx.lineWidth = 5; ctx.stroke()
        ctx.strokeStyle = `rgba(255,${Math.min(255, gr + 60)},${Math.min(255, b + 50)},.9)`; ctx.lineWidth = 1.2; ctx.stroke()
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.8   // veins
        for (const o of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang + o * 0.35) * L * 0.85, Math.sin(ang + o * 0.35) * L * 0.85); ctx.stroke() }
      }
      // stamens
      ctx.strokeStyle = 'rgba(255,230,200,.7)'; ctx.lineWidth = 1
      for (let k = 0; k < 6; k++) {
        const a = -Math.PI / 2 + (k - 2.5) * 0.28 * (0.4 + bl), l = R * (0.5 + 0.35 * bl)
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.stroke()
        ctx.fillStyle = 'rgba(255,215,160,.95)'; ctx.beginPath(); ctx.arc(Math.cos(a) * l, Math.sin(a) * l, 2.2, 0, 6.28); ctx.fill()
      }
      ctx.restore()
      // release petals once open
      if (bl > 0.55 && petals.length < (mobile ? 45 : 90) && Math.random() < 0.05) {
        petals.push({ x: hx, y: hy, vx: rand(-14, 14), vy: rand(-30, -8), a: rand(0, 6.28), va: rand(-1, 1), s: rand(9, 18), life: 0, c: f.col })
      }
    }

    const t0 = performance.now(); let last = t0
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter'
      for (const d of dust) {
        d.y -= d.v * dt; d.ph += dt; if (d.y < -10) { d.y = H + 10; d.x = rand(0, W) }
        const a = 0.35 + 0.35 * Math.sin(d.ph * 2), rad = d.r * 5
        const gr = ctx.createRadialGradient(d.x + Math.sin(d.ph) * 10, d.y, 0, d.x + Math.sin(d.ph) * 10, d.y, rad)
        gr.addColorStop(0, `rgba(${d.c},${a})`.replace(/(\d+),(\d+),(\d+),/, '$1,$2,$3,')); gr.addColorStop(1, 'rgba(255,120,190,0)')
        ctx.fillStyle = gr; ctx.fillRect(d.x + Math.sin(d.ph) * 10 - rad, d.y - rad, rad * 2, rad * 2)
      }
      for (const f of flowers) drawFlower(f, t)
      for (let i = petals.length - 1; i >= 0; i--) {   // floating petals
        const p = petals[i]; p.life += dt; p.x += (p.vx + Math.sin(p.life * 1.5 + i) * 16) * dt; p.y += p.vy * dt; p.vy += 3 * dt; p.a += p.va * dt
        const al = Math.min(1, p.life) * Math.max(0, 1 - p.life / 11)
        if (al <= 0) { petals.splice(i, 1); continue }
        lens(p.x, p.y, p.a, p.s, p.s * 0.3); ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${al * 0.5})`; ctx.fill()
        ctx.strokeStyle = `rgba(255,255,255,${al * 0.7})`; ctx.lineWidth = 0.8; ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
      if (!done && t > duration) { done = true; onDone?.() }
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', build) }
  }, [duration, onDone])
  return <canvas ref={ref} className="fill-canvas" />
}
