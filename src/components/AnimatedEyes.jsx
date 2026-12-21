import { useEffect, useRef } from 'react'

/*
  ASCII-halftone eyes, inspired by the reference video.
  1) Two expressive eyes are painted procedurally into a hidden canvas (grayscale).
  2) That canvas is shrunk to a character grid; each cell's brightness picks a glyph.
  3) Glyphs "draw in" from noise, then the eyes look around (or follow the pointer) and blink.
*/
const RAMP = ' .`:-=+*#%@'
const CELL_ASPECT = 1.9   // glyph cell height / width
const STRIP = 3.1         // strip width / height

export default function AnimatedEyes() {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const cols = innerWidth < 700 ? 96 : 180
    const rows = Math.round(cols / (STRIP * CELL_ASPECT))
    const VW = 1200, VH = Math.round(VW / STRIP)
    const big = document.createElement('canvas'); big.width = VW; big.height = VH
    const v = big.getContext('2d')
    const small = document.createElement('canvas'); small.width = cols; small.height = rows
    const s = small.getContext('2d', { willReadFrequently: true })
    const noise = Float32Array.from({ length: cols * rows }, Math.random)
    const rndGlyph = Float32Array.from({ length: cols * rows }, () => Math.random())

    let W = 0
    const resize = () => { W = cv.clientWidth; cv.width = Math.round(W * dpr); cv.height = Math.round((W / STRIP) * dpr) }
    resize(); addEventListener('resize', resize)

    const ptr = { x: 0, y: 0, t: -99 }
    const onMove = (e) => { ptr.x = (e.clientX / innerWidth - 0.5) * 2; ptr.y = (e.clientY / innerHeight - 0.5) * 2; ptr.t = performance.now() / 1000 }
    addEventListener('pointermove', onMove)

    const eye = (cx, cy, w, open, gx, gy, side) => {
      const a = w / 2, b = w * 0.27
      const ox = cx - side * a, ix = cx + side * a            // outer / inner corner x
      const oy = cy - b * 0.05, iy = cy + b * 0.3
      const top = cy - b * 2.0 * open, bot = cy + b * 1.35 * open + b * 0.1
      const almond = () => { v.beginPath(); v.moveTo(ox, oy); v.quadraticCurveTo(cx, top, ix, iy); v.quadraticCurveTo(cx, bot, ox, oy); v.closePath() }
      // brow
      v.lineCap = 'round'
      for (const [lw, al] of [[w * 0.12, 0.05], [w * 0.075, 0.12], [w * 0.04, 0.28]]) {
        v.strokeStyle = `rgba(255,255,255,${al})`; v.lineWidth = lw
        v.beginPath(); v.moveTo(ox - side * a * 0.05, cy - b * 2.9); v.quadraticCurveTo(cx - side * a * 0.1, cy - b * 4.1, ix + side * a * 0.05, cy - b * 3.2 + (side > 0 ? 8 : -8) * 0); v.stroke()
      }
      // crease
      v.strokeStyle = 'rgba(255,255,255,.42)'; v.lineWidth = w * 0.008
      v.beginPath(); v.moveTo(ox, oy - b * 0.4); v.quadraticCurveTo(cx, cy - b * 2.9 * Math.max(open, 0.5), ix, iy - b * 0.55); v.stroke()
      v.save(); almond(); v.clip()
      // sclera
      const sg = v.createRadialGradient(cx, cy, 0, cx, cy, a)
      sg.addColorStop(0, 'rgba(255,255,255,.82)'); sg.addColorStop(1, 'rgba(255,255,255,.38)')
      v.fillStyle = sg; v.fillRect(cx - a, cy - b * 2.5, w, b * 5)
      // iris + pupil
      const r = b * 1.12, px = cx + gx * a * 0.36, py = cy + gy * b * 0.42 - b * 0.1
      const ig = v.createRadialGradient(px, py, r * 0.2, px, py, r)
      ig.addColorStop(0, 'rgba(0,0,0,.55)'); ig.addColorStop(0.7, 'rgba(0,0,0,.2)'); ig.addColorStop(1, 'rgba(0,0,0,.9)')
      v.fillStyle = 'rgba(255,255,255,.5)'; v.beginPath(); v.arc(px, py, r, 0, 6.283); v.fill()
      v.fillStyle = ig; v.beginPath(); v.arc(px, py, r, 0, 6.283); v.fill()
      v.strokeStyle = 'rgba(255,255,255,.3)'; v.lineWidth = 1.2
      for (let k = 0; k < 44; k++) { const an = k / 44 * 6.283; v.beginPath(); v.moveTo(px + Math.cos(an) * r * 0.45, py + Math.sin(an) * r * 0.45); v.lineTo(px + Math.cos(an) * r * 0.92, py + Math.sin(an) * r * 0.92); v.stroke() }
      v.fillStyle = '#000'; v.beginPath(); v.arc(px, py, r * 0.42, 0, 6.283); v.fill()
      v.fillStyle = '#fff'; v.beginPath(); v.arc(px - r * 0.36, py - r * 0.38, r * 0.2, 0, 6.283); v.fill()
      v.fillStyle = 'rgba(255,255,255,.6)'; v.beginPath(); v.arc(px + r * 0.3, py + r * 0.32, r * 0.08, 0, 6.283); v.fill()
      // lid shadow
      const lg = v.createLinearGradient(0, top, 0, cy)
      lg.addColorStop(0, 'rgba(0,0,0,.75)'); lg.addColorStop(1, 'rgba(0,0,0,0)')
      v.fillStyle = lg; v.fillRect(cx - a, top - 4, w, cy - top)
      v.restore()
      // lash line + lashes + lower lid
      v.strokeStyle = 'rgba(255,255,255,.98)'; v.lineWidth = w * 0.02
      v.beginPath(); v.moveTo(ox, oy); v.quadraticCurveTo(cx, top, ix, iy); v.stroke()
      v.lineWidth = w * 0.01
      for (let k = 1; k < 16; k++) {
        const t = k / 16, x = (1 - t) ** 2 * ox + 2 * (1 - t) * t * cx + t * t * ix, y = (1 - t) ** 2 * oy + 2 * (1 - t) * t * top + t * t * iy
        const dx = (x - cx) / a; v.beginPath(); v.moveTo(x, y); v.lineTo(x + dx * w * 0.035 + side * w * 0.01, y - w * 0.04 * (1 - Math.abs(dx) * 0.4)); v.stroke()
      }
      v.strokeStyle = 'rgba(255,255,255,.5)'; v.lineWidth = w * 0.008
      v.beginPath(); v.moveTo(ox, oy); v.quadraticCurveTo(cx, bot, ix, iy); v.stroke()
    }

    const gaze = { x: 0, y: 0, tx: 0, ty: 0, next: 1 }
    const blink = { t0: -1, next: 3, dbl: false }
    let raf, lastDraw = 0
    const t0 = performance.now()

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (now - lastDraw < 33) return           // ~30fps is plenty for ASCII
      lastDraw = now
      const t = (now - t0) / 1000

      // gaze: follow pointer if recently moved, else wander with small saccades
      if (t - ptr.t < 3) { gaze.tx = ptr.x; gaze.ty = ptr.y * 0.6 }
      else if (t > gaze.next) { gaze.tx = (Math.random() - 0.5) * 1.6; gaze.ty = (Math.random() - 0.5) * 0.8; gaze.next = t + 1.6 + Math.random() * 2.6 }
      gaze.x += (gaze.tx - gaze.x) * 0.09; gaze.y += (gaze.ty - gaze.y) * 0.09

      // blink
      let open = 0.9 + Math.sin(t * 0.7) * 0.03
      if (t > blink.next && blink.t0 < 0) { blink.t0 = t; blink.dbl = Math.random() < 0.25 }
      if (blink.t0 >= 0) {
        const u = (t - blink.t0) / 0.24
        if (u >= 1) { blink.t0 = -1; blink.next = t + (blink.dbl ? 0.18 : 2.5 + Math.random() * 3.5); blink.dbl = false }
        else open *= 1 - Math.sin(u * Math.PI) * 0.96
      }

      // paint eyes into the hidden canvas
      v.fillStyle = '#000'; v.fillRect(0, 0, VW, VH)
      const sk = v.createRadialGradient(VW / 2, VH * 0.55, 0, VW / 2, VH * 0.55, VW * 0.55)
      sk.addColorStop(0, 'rgba(255,255,255,.2)'); sk.addColorStop(1, 'rgba(255,255,255,.02)')
      v.fillStyle = sk; v.fillRect(0, 0, VW, VH)
      const nb = v.createLinearGradient(VW * 0.44, 0, VW * 0.56, 0)
      nb.addColorStop(0, 'rgba(255,255,255,0)'); nb.addColorStop(0.5, 'rgba(255,255,255,.12)'); nb.addColorStop(1, 'rgba(255,255,255,0)')
      v.fillStyle = nb; v.fillRect(VW * 0.44, 0, VW * 0.12, VH)
      const ew = VW * 0.27, cy = VH * 0.55
      eye(VW * 0.27, cy, ew, open, gaze.x, gaze.y, -1)
      eye(VW * 0.73, cy, ew, open, gaze.x, gaze.y, 1)
      const ed = v.createLinearGradient(0, 0, VW, 0)
      ed.addColorStop(0, 'rgba(0,0,0,1)'); ed.addColorStop(0.08, 'rgba(0,0,0,0)'); ed.addColorStop(0.92, 'rgba(0,0,0,0)'); ed.addColorStop(1, 'rgba(0,0,0,1)')
      v.fillStyle = ed; v.fillRect(0, 0, VW, VH)

      s.clearRect(0, 0, cols, rows); s.imageSmoothingQuality = 'high'; s.drawImage(big, 0, 0, cols, rows)
      const px = s.getImageData(0, 0, cols, rows).data

      // draw glyphs, revealing from noise over ~4s
      const prog = Math.min(1, Math.max(0, (t - 0.4) / 4.2))
      const cw = cv.width / cols, chh = cv.height / rows
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.font = `${cw / 0.6}px "Courier New",monospace`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x, n = noise[i]
        if (n > prog + 0.12) continue
        let b = px[i * 4] / 255, ch
        if (n > prog) { ch = RAMP[1 + ((rndGlyph[i] * 9 + t * 8) | 0) % 9]; b = 0.25 }
        else { let k = Math.min(RAMP.length - 1, Math.round(b * (RAMP.length - 1))); if (Math.random() < 0.012) k = Math.max(0, k - 1); ch = RAMP[k]; if (k === 0) continue }
        ctx.globalAlpha = 0.3 + 0.7 * b
        ctx.fillStyle = b > 0.8 ? '#fff' : '#ffc4dc'
        ctx.fillText(ch, x * cw + cw / 2, y * chh + chh / 2)
      }
      ctx.globalAlpha = 1
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove) }
  }, [])
  return <canvas ref={ref} className="eyes-canvas" aria-label="Animated eyes" />
}
