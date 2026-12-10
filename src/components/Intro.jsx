import { useEffect } from 'react'
import { playChime } from '../lib/sound'

// ~2.2s signature boot: dots arrive, edges connect, wordmark lands, out.
export default function Intro({ onDone }) {
  useEffect(() => {
    // Audio needs a gesture on mobile — try now, retry on first touch.
    playChime()
    const kick = () => playChime()
    window.addEventListener('pointerdown', kick, { once: true })
    const timer = setTimeout(onDone, 2300)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', kick)
    }
  }, [onDone])

  return (
    <div className="intro" role="presentation" onClick={onDone}>
      <svg className="intro-mark" viewBox="0 0 200 200" aria-hidden>
        <line className="intro-edge e1" x1="100" y1="52" x2="44" y2="148" />
        <line className="intro-edge e2" x1="44" y1="148" x2="156" y2="148" />
        <line className="intro-edge e3" x1="156" y1="148" x2="100" y2="52" />
        <circle className="intro-dot d1" cx="100" cy="52" r="9" fill="#e0569a" />
        <circle className="intro-dot d2" cx="44" cy="148" r="9" fill="#3d83d4" />
        <circle className="intro-dot d3" cx="156" cy="148" r="9" fill="#3d9e5e" />
      </svg>
      <div className="intro-word">HUMAN API</div>
      <div className="intro-tag">everyone gives · everyone gets</div>
    </div>
  )
}
