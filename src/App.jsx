import { useCallback, useEffect, useMemo, useState } from 'react'
import { createStore } from './lib/store'
import Constellation from './components/Constellation'
import Intro from './components/Intro'
import Join from './components/Join'
import MyLoop from './components/MyLoop'
import Qr from './components/Qr'

const store = createStore()

// Phones can't reach localhost — Vite injects the LAN URL in dev;
// in production the origin is already public.
const JOIN_URL =
  import.meta.env.DEV && typeof __JOIN_URL__ === 'string' && __JOIN_URL__
    ? __JOIN_URL__
    : window.location.origin

function initialTheme() {
  const saved = localStorage.getItem('hapi.theme')
  if (saved) return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function ThemeToggle({ theme, onToggle }) {
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
    >
      {theme === 'dark' ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M20 13.5A8.5 8.5 0 0 1 10.5 4a8.5 8.5 0 1 0 9.5 9.5z" />
        </svg>
      )}
    </button>
  )
}

function Brand() {
  return (
    <div className="brand">
      <svg width="20" height="18" viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="9" r="4" fill="#ffb454" />
        <circle cx="9" cy="21" r="4" fill="#ffb454" />
        <circle cx="23" cy="21" r="4" fill="#ffb454" />
        <path d="M16 9 9 21h14z" fill="none" stroke="#ffb454" strokeWidth="1.5" />
      </svg>
      human api
    </div>
  )
}

export default function App() {
  const [phase, setPhase] = useState('loading') // loading | ready
  const [view, setView] = useState('join') // join | room — newcomers land on the form
  const [me, setMe] = useState(null)
  const [snap, setSnap] = useState({ people: [], loops: [], swaps: [], commits: [], contacts: {} })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [theme, setTheme] = useState(initialTheme)
  const [introDone, setIntroDone] = useState(() => localStorage.getItem('hapi.seen') === '1')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('hapi.theme', theme)
  }, [theme])

  const finishIntro = useCallback(() => {
    localStorage.setItem('hapi.seen', '1')
    setIntroDone(true)
  }, [])

  const refresh = useCallback(async () => {
    try {
      setSnap(await store.snapshot())
      setError(null)
    } catch (e) {
      setError(e?.message ?? 'Could not reach the room.')
    }
  }, [])

  useEffect(() => {
    let off
    ;(async () => {
      try {
        const id = await store.myPersonId()
        await refresh()
        if (id) {
          const s = await store.snapshot()
          const found = s.people.find((p) => p.id === id)
          if (found) {
            setMe(found)
            setView('room')
          }
        }
      } catch (e) {
        setError(e?.message)
      } finally {
        setPhase('ready')
      }
      off = store.subscribe(refresh)
    })()
    return () => off?.()
  }, [refresh])

  const realCount = useMemo(() => snap.people.filter((p) => !p.is_sample).length, [snap])

  const join = async (input) => {
    const person = await store.join(input)
    setMe(person)
    setView('room')
    await refresh()
  }

  const commit = async (loop) => {
    if (!me || busy) return
    setBusy(true)
    try {
      await store.commit(loop, me.id)
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  if (phase === 'loading') {
    return (
      <div className="app">
        <div className="center-state">
          <div className="spinner" />
          Warming up the room…
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <Brand />
        <div className="topbar-right">
          <div className="live-count" title="People who joined">
            <span className="live-dot" />
            {realCount} {realCount === 1 ? 'person' : 'people'} in the room
          </div>
          <ThemeToggle theme={theme} onToggle={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} />
        </div>
      </header>

      {view === 'join' ? (
        <Join onJoin={join} onPeek={() => setView('room')} />
      ) : (
        <main className="room">
          <Constellation
            people={snap.people}
            loops={snap.loops}
            swaps={snap.swaps}
            commits={snap.commits}
            meId={me?.id}
          />
          <aside className="side">
            {error && <div className="waiting-banner">{error} — retrying in the background.</div>}
            <div className="card">
              <h2>Get in the loop</h2>
              <p className="card-sub">Scan, pick one give and one need. That’s it.</p>
              <div className="qr-row">
                <Qr url={JOIN_URL} />
                <p className="qr-text">
                  Point your camera at the code, or share <code>{JOIN_URL.replace(/^https?:\/\//, '')}</code>
                </p>
              </div>
            </div>
            {me ? (
              <MyLoop
                me={me}
                people={snap.people}
                loops={snap.loops}
                swaps={snap.swaps}
                commits={snap.commits}
                contacts={snap.contacts}
                onCommit={commit}
                busy={busy}
              />
            ) : (
              <button className="btn btn-primary" onClick={() => setView('join')}>
                Join the room
              </button>
            )}
          </aside>
        </main>
      )}

      <footer className="footer">everyone gives · everyone gets</footer>

      {!introDone && <Intro onDone={finishIntro} />}
    </div>
  )
}
