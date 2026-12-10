import { useState } from 'react'
import { SKILLS, skillColor } from '../lib/skills'

function ChipGroup({ label, value, onChange, exclude }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {SKILLS.map((s) => (
          <button
            key={s}
            type="button"
            className={`chip ${value === s ? 'selected' : ''}`}
            style={{ '--chip': skillColor(s) }}
            disabled={s === exclude}
            aria-pressed={value === s}
            onClick={() => onChange(s)}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Join({ onJoin, onPeek }) {
  const [name, setName] = useState('')
  const [give, setGive] = useState(null)
  const [need, setNeed] = useState(null)
  const [contact, setContact] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const ready = name.trim() && give && need && contact.trim().length >= 3 && give !== need

  const submit = async (e) => {
    e.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    setError(null)
    try {
      await onJoin({ name, give, need, contact: contact.trim() })
    } catch (err) {
      setError(err?.message ?? 'Something went wrong. Try again.')
      setBusy(false)
    }
  }

  return (
    <main className="join">
      <div className="join-hero">
        <p className="join-eyebrow">Supabase Builder Day · Seoul</p>
        <h1 className="join-title">
          Everyone gives.
          <br />
          <em>Everyone gets.</em>
        </h1>
        <p className="join-sub">
          Networking fails when I need you but you don’t need me. So we match
          three people into a loop where every give finds its get.
        </p>
        <ol className="join-how">
          <li><span className="n">1</span>Pick one thing you can give</li>
          <li><span className="n">2</span>Pick one thing you need</li>
          <li><span className="n">3</span>Watch your triangle light up</li>
        </ol>
      </div>

      <form className="join-card" onSubmit={submit}>
        <div className="join-progress" aria-hidden>
          <span className={`join-step ${name.trim() ? 'done' : ''}`} />
          <span className={`join-step ${give ? 'done' : ''}`} />
          <span className={`join-step ${need ? 'done' : ''}`} />
          <span className={`join-step ${contact.trim().length >= 3 ? 'done' : ''}`} />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="name">Your name</label>
          <input
            id="name"
            className="text-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Mina"
            maxLength={40}
            autoComplete="name"
            autoFocus
          />
        </div>

        <ChipGroup label="I can give" value={give} onChange={setGive} exclude={need} />
        <ChipGroup label="I need" value={need} onChange={setNeed} exclude={give} />

        <div className="field">
          <label className="field-label" htmlFor="contact">Contact (private)</label>
          <input
            id="contact"
            className="text-input"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="@yourhandle, email, or phone"
            maxLength={100}
          />
          <p className="hint">Only revealed to your loop once all three tap “I’m in”.</p>
        </div>

        <button className={`btn btn-primary ${ready ? 'ready' : ''}`} type="submit" disabled={!ready || busy}>
          {busy ? 'Joining…' : 'Join the room'}
        </button>
        {error && <p className="error-text" role="alert">{error}</p>}
        {onPeek && (
          <button type="button" className="link-quiet" onClick={onPeek}>
            just looking — peek at the room
          </button>
        )}
      </form>
    </main>
  )
}
