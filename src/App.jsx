import { useCallback, useEffect, useMemo, useState } from 'react'
import { createStore } from './lib/store'
import Constellation from './components/Constellation'
import Join from './components/Join'
import MyLoop from './components/MyLoop'
import Qr from './components/Qr'

const store = createStore()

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
  const [view, setView] = useState('room') // room | join
  const [me, setMe] = useState(null)
  const [snap, setSnap] = useState({ people: [], loops: [], swaps: [], commits: [], contacts: {} })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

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
          setMe(s.people.find((p) => p.id === id) ?? null)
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
        <div className="live-count" title="People who joined">
          <span className="live-dot" />
          {realCount} {realCount === 1 ? 'person' : 'people'} in the room
        </div>
      </header>

      {view === 'join' ? (
        <Join onJoin={join} />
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
                <Qr url={window.location.href} />
                <p className="qr-text">
                  Point your camera at the code, or share <code>{window.location.host}</code>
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
    </div>
  )
}
