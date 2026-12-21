import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import AnimatedEyes from '../components/AnimatedEyes.jsx'
import ParticleSystem from '../components/ParticleSystem.jsx'
import { EYES_LINE } from '../config.js'

// Scene 1: ASCII eyes -> line of text -> Continue
export default function EyesScene({ onNext }) {
  const [line, setLine] = useState(false)
  const [btn, setBtn] = useState(false)
  useEffect(() => {
    const a = setTimeout(() => setLine(true), 5200), b = setTimeout(() => setBtn(true), 7400)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])
  return (
    <div className="scene">
      <ParticleSystem kind="dust" count={70} />
      <div className="eyes-zoom"><AnimatedEyes /></div>
      <div className="vignette" />
      <div className="eyes-text">
        {line && <motion.p initial={{ opacity: 0, y: 12, letterSpacing: '.2em' }} animate={{ opacity: 1, y: 0, letterSpacing: '.02em' }} transition={{ duration: 2 }}>{EYES_LINE}</motion.p>}
        {btn && <motion.button className="btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4 }} onClick={onNext}>Continue</motion.button>}
      </div>
    </div>
  )
}
