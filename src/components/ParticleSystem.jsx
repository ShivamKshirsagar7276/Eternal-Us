import { useEffect, useRef } from 'react'

// Ambient floating light: soft glowing dust or tiny hearts. Cheap 2D canvas, additive blending.
export default function ParticleSystem({ kind = 'dust', count = 60 }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const dpr = Math.min(devicePixelRatio || 1, 1.75)
    let W = 0, H = 0, raf, last = performance.now(), mx = 0
    const resize = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    resize(); addEventListener('resize', resize)
    const onMove = (e) => { mx = (e.clientX / innerWidth - 0.5) * 2 }
    addEventListener('pointermove', onMove)
    const n = innerWidth < 700 ? Math.round(count * 0.6) : count
    const mk = () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * (kind === 'hearts' ? 7 : 2.6), vy: 6 + Math.random() * 18,
      ph: Math.random() * 6.28, a: 0.25 + Math.random() * 0.6, hue: Math.random() < 0.6 ? [255, 120, 180] : [255, 235, 245], rot: Math.random() - 0.5 })
    const ps = Array.from({ length: n }, mk)
    const heart = (s) => { ctx.beginPath(); ctx.moveTo(0, s * 0.35); ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s, 0, -s * 0.45); ctx.bezierCurveTo(s * 0.5, -s, s, -s * 0.3, 0, s * 0.35); ctx.fill() }
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter'
      for (const p of ps) {
        p.y -= p.vy * dt; p.ph += dt; p.x += Math.sin(p.ph) * 8 * dt + mx * 6 * dt
        if (p.y < -20) { p.y = H + 20; p.x = Math.random() * W }
        const tw = 0.6 + 0.4 * Math.sin(p.ph * 2)
        const [r, g, b] = p.hue
        if (kind === 'hearts') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.ph) * p.rot); ctx.fillStyle = `rgba(${r},${g},${b},${p.a * tw * 0.55})`
          ctx.shadowColor = 'rgba(255,79,154,.8)'; ctx.shadowBlur = 10; heart(p.r * 1.6); ctx.restore()
        } else {
          const rad = p.r * 5, gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad)
          gr.addColorStop(0, `rgba(${r},${g},${b},${p.a * tw})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`)
          ctx.fillStyle = gr; ctx.fillRect(p.x - rad, p.y - rad, rad * 2, rad * 2)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove) }
  }, [kind, count])
  return <canvas ref={ref} className="fill-canvas" />
}
