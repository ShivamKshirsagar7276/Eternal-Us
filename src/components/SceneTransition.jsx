import { motion } from 'framer-motion'

// Cinematic cross-fade with a tiny push-in. Used between every scene.
export default function SceneTransition({ children }) {
  return (
    <motion.div
      className="scene-wrap"
      initial={{ opacity: 0, scale: 1.04 }}
      animate={{ opacity: 1, scale: 1, transition: { duration: 1.6, ease: 'easeOut' } }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 1.1, ease: 'easeInOut' } }}
    >
      {children}
    </motion.div>
  )
}
