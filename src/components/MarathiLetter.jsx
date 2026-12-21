import { useEffect, useRef, useState } from 'react'
import { LETTER } from '../config.js'

// Split into grapheme clusters so Devanagari conjuncts / emoji are never cut in half.
const segment = (str) => typeof Intl !== 'undefined' && Intl.Segmenter
  ? Array.from(new Intl.Segmenter('mr', { granularity: 'grapheme' }).segment(str), (s) => s.segment)
  : Array.from(str)

// Typewriter reveal (~30ms/char, short pause on line breaks). Tap the letter to show everything.
export default function MarathiLetter({ onDone }) {
  const glyphs = useRef(segment(LETTER)).current
  const [n, setN] = useState(0)
  const box = useRef(null)

  useEffect(() => {
    if (n >= glyphs.length) { onDone?.(); return }
    const g = glyphs[n - 1]
    const delay = g === '\n' ? 260 : g === '…' || g === '.' ? 140 : 30
    const id = setTimeout(() => setN((x) => x + 1), n === 0 ? 700 : delay)
    return () => clearTimeout(id)
  }, [n, glyphs, onDone])

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }) }, [n])

  return (
    <div className="letter" ref={box} onClick={() => setN(glyphs.length)} lang="mr">
      <div className="letter-text">
        {glyphs.slice(0, n).join('')}
        {n < glyphs.length && <span className="pen" />}
      </div>
    </div>
  )
}
