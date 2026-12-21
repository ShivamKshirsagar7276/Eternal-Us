import { useEffect, useRef } from 'react'
import gsap from 'gsap'

// Glowing envelope: appears -> pulses -> flap opens -> letter slides out -> onOpened()
export default function ApologyEnvelope({ onOpened }) {
  const root = useRef(null)
  useEffect(() => {
    const q = (s) => root.current.querySelector(s)
    const flap = q('.env-flap'), paper = q('.env-paper'), glow = q('.env-glow'), seal = q('.env-seal'), env = q('.env')
    const ctx = gsap.context(() => {
      gsap.set(flap, { rotateX: 0, zIndex: 4 })
      gsap.timeline({ onComplete: () => setTimeout(onOpened, 450) })
        .fromTo(env, { opacity: 0, y: 50, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: 1.3, ease: 'power3.out' })
        .to(glow, { opacity: 1, duration: 0.7, yoyo: true, repeat: 3, ease: 'sine.inOut' }, '-=0.2')
        .to(seal, { scale: 1.25, duration: 0.35, yoyo: true, repeat: 3 }, '<')
        .to(seal, { opacity: 0, duration: 0.3 })
        .to(flap, { rotateX: 180, duration: 1.1, ease: 'power2.inOut' })
        .set(flap, { zIndex: 1 }, '-=0.55')          // flap tucks behind the letter once past vertical
        .to(paper, { yPercent: -68, duration: 1.4, ease: 'power2.out' })
    }, root)
    return () => ctx.revert()
  }, [onOpened])
  return (
    <div className="env-stage" ref={root}>
      <div className="env">
        <div className="env-glow" />
        <div className="env-back" />
        <div className="env-paper">❤</div>
        <div className="env-front" />
        <div className="env-flap" />
        <div className="env-seal">❤️</div>
      </div>
    </div>
  )
}
