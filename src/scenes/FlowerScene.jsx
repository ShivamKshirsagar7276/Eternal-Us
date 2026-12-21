import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import FlowerCanvas from '../components/FlowerCanvas.jsx'
import { FLOWER_LINE } from '../config.js'

// Scene 3: lilies bloom, message fades in softly, then we glide into the drone show automatically.
export default function FlowerScene({ onNext }) {
  const [msg, setMsg] = useState(false)
  useEffect(() => { const id = setTimeout(() => setMsg(true), 6500); return () => clearTimeout(id) }, [])
  return (
    <div className="scene flowers">
      <FlowerCanvas duration={18} onDone={onNext} />
      {msg && <motion.p className="flower-msg" lang="mr" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 3 }}>{FLOWER_LINE}</motion.p>}
    </div>
  )
}
