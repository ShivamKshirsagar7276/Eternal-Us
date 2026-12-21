import { useCallback, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import SceneTransition from './components/SceneTransition.jsx'
import MusicController from './components/MusicController.jsx'
import EyesScene from './scenes/EyesScene.jsx'
import LetterScene from './scenes/LetterScene.jsx'
import FlowerScene from './scenes/FlowerScene.jsx'
import DroneScene from './scenes/DroneScene.jsx'

const SCENES = [EyesScene, LetterScene, FlowerScene, DroneScene]

export default function App() {
  // ?scene=0..3 jumps straight to a scene (handy while customising)
  const [index, setIndex] = useState(() => Math.min(3, Math.max(0, +new URLSearchParams(location.search).get('scene') || 0)))
  const music = useRef(null)

  // The very first call happens inside the "Continue" click, so the browser allows audio.
  // The song itself is never restarted: scene changes only "duck" the volume briefly.
  const next = useCallback(() => {
    music.current?.start()
    music.current?.duck()
    setIndex((i) => Math.min(i + 1, SCENES.length - 1))
  }, [])

  const Scene = SCENES[index]
  return (
    <div className="stage">
      <AnimatePresence mode="wait">
        <SceneTransition key={index}>
          <Scene onNext={next} music={music} />
        </SceneTransition>
      </AnimatePresence>
      <MusicController ref={music} />
    </div>
  )
}
