import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import DroneShow from '../components/DroneShow.jsx'
import { FINALE } from '../config.js'

// Scene 4: the drone portrait show, then the final message.
export default function DroneScene({ music }) {
  const [msg, setMsg] = useState(false)
  const [run, setRun] = useState(0)
  const finale = useCallback(() => setMsg(true), [])
  // Music follows the show: gentle swells on big moments, a long swell then calm for the finale
  const cue = useCallback((name) => {
    const m = music?.current; if (!m) return
    if (name === 'heart') m.swell(1.2, 2.5, 6)
    else if (name === 'portrait') m.swell(1.15, 3, 6)
    else if (name === 'ring') m.swell(1.5, 4, 14, 0.85)
  }, [music])
  return (
    <div className="scene drone">
      <DroneShow key={run} onFinale={finale} onCue={cue} />
      <div className="drone-vignette" />
      <AnimatePresence>
        {msg && (
          <motion.div className="finale-msg" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 3 }}>
            <h2>{FINALE[0]}<br />{FINALE[1]}</h2>
          </motion.div>
        )}
      </AnimatePresence>
      {msg && <button className="replay" onClick={() => { setMsg(false); setRun((r) => r + 1) }}>↻ Replay</button>}
    </div>
  )
}
