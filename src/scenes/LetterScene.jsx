import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import ApologyEnvelope from '../components/ApologyEnvelope.jsx'
import MarathiLetter from '../components/MarathiLetter.jsx'
import ParticleSystem from '../components/ParticleSystem.jsx'

// Scene 2: envelope opens, then the full letter is typed out. Continue appears at the end.
export default function LetterScene({ onNext }) {
  const [phase, setPhase] = useState('env')
  const [done, setDone] = useState(false)
  const opened = useCallback(() => setPhase('letter'), [])
  const finished = useCallback(() => setDone(true), [])
  return (
    <div className="scene">
      <ParticleSystem kind="hearts" count={30} />
      <AnimatePresence mode="wait">
        {phase === 'env' ? (
          <motion.div key="env" style={{ width: '100%' }} exit={{ opacity: 0, scale: 0.85, y: 40, transition: { duration: 0.7 } }}>
            <ApologyEnvelope onOpened={opened} />
          </motion.div>
        ) : (
          <motion.div key="letter" initial={{ opacity: 0, y: 90, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1.3, ease: [0.2, 0.8, 0.2, 1] }}>
            <MarathiLetter onDone={finished} />
          </motion.div>
        )}
      </AnimatePresence>
      {done && (
        <motion.div className="bottom-cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
          <button className="btn" onClick={onNext}>Continue</button>
        </motion.div>
      )}
    </div>
  )
}
