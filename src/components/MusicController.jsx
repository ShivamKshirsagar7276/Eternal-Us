import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import gsap from 'gsap'
import { MUSIC } from '../config.js'

// One <audio> element for the whole experience -> the song never restarts between scenes.
// Volume = level * duck. "level" is faded for start/pause; "duck" dips briefly at scene changes.
const MusicController = forwardRef(function MusicController(_, ref) {
  const audio = useRef(null)
  const vol = useRef({ level: 0, duck: 1, swell: 1 })
  const target = useRef(MUSIC.volume)          // user-adjustable base volume
  const started = useRef(false)
  const [ui, setUi] = useState({ playing: false, muted: false, volume: MUSIC.volume })

  const gain = useRef(null)   // Web Audio gain node: iOS Safari ignores <audio>.volume, gain works everywhere
  const apply = () => {
    const v = Math.max(0, Math.min(1, vol.current.level * vol.current.duck * vol.current.swell))
    if (gain.current) gain.current.gain.value = v
    else if (audio.current) audio.current.volume = v
  }
  const ensureGain = () => {
    if (gain.current) return
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      const ac = new AC(), src = ac.createMediaElementSource(audio.current), g = ac.createGain()
      g.gain.value = 0; src.connect(g); g.connect(ac.destination); gain.current = g
      audio.current.volume = 1
    } catch { /* fall back to element volume */ }
  }
  const fade = (level, d) => gsap.to(vol.current, { level, duration: d, ease: 'sine.inOut', onUpdate: apply, overwrite: 'auto' })

  const play = async () => {
    try {
      ensureGain(); gain.current?.context.resume?.()
      await audio.current.play()
      setUi((u) => ({ ...u, playing: true }))
      fade(target.current, 3)
    } catch { /* autoplay blocked or file missing: user can press play */ }
  }

  const api = {
    // Musical "moments": volume rises to `peak` x, then eases to `rest` x.
    swell(peak = 1.2, up = 2, down = 6, rest = 1) {
      gsap.killTweensOf(vol.current, 'swell')
      gsap.timeline()
        .to(vol.current, { swell: peak, duration: up, ease: 'sine.inOut', onUpdate: apply })
        .to(vol.current, { swell: rest, duration: down, ease: 'sine.inOut', onUpdate: apply })
    },
    start() { if (started.current) return; started.current = true; play() },
    duck() {
      gsap.killTweensOf(vol.current, 'duck')
      gsap.timeline()
        .to(vol.current, { duck: 0.35, duration: 0.7, ease: 'sine.out', onUpdate: apply })
        .to(vol.current, { duck: 1, duration: 2.6, ease: 'sine.inOut', onUpdate: apply }, '+=0.3')
    }
  }
  useImperativeHandle(ref, () => api)

  const togglePlay = () => {
    started.current = true
    if (ui.playing) {
      setUi((u) => ({ ...u, playing: false }))
      fade(0, 0.8).then(() => audio.current.pause())
    } else play()
  }
  const toggleMute = () => {
    const muted = !ui.muted
    setUi((u) => ({ ...u, muted }))
    if (muted) fade(0, 0.5).then(() => { audio.current.muted = true })
    else { audio.current.muted = false; fade(target.current, 1) }
  }

  const setVolume = (v) => {
    target.current = v; setUi((u) => ({ ...u, volume: v }))
    if (ui.playing && !ui.muted) fade(v, 0.25)
  }
  useEffect(() => () => gsap.killTweensOf(vol.current), [])

  return (
    <div className="music-ctl" role="group" aria-label="Music controls">
      <audio ref={audio} src={MUSIC.src} loop preload="auto" playsInline />
      <button onClick={togglePlay} aria-label={ui.playing ? 'Pause music' : 'Play music'}>
        {ui.playing ? (
          <svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>
        ) : (
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
        )}
      </button>
      <button onClick={toggleMute} aria-label={ui.muted ? 'Unmute' : 'Mute'}>
        <svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" />
          {ui.muted ? <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
            : <path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />}
        </svg>
      </button>
      <input className="vol" type="range" min="0.03" max="0.7" step="0.01" value={ui.volume} onChange={(e) => setVolume(+e.target.value)} aria-label="Music volume" />
      <span className={'eq' + (ui.playing && !ui.muted ? ' on' : '')}><i /><i /><i /></span>
    </div>
  )
})
export default MusicController
