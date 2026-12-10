import { useState } from 'react'
import { SKILLS } from '../lib/skills'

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
            disabled={s === exclude}
            style={s === exclude ? { opacity: 0.3 } : undefined}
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

export default function Join({ onJoin }) {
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
      <form className="join-card" onSubmit={submit}>
        <p className="join-eyebrow">Supabase Builder Day · Seoul</p>
        <h1 className="join-title">Everyone gives. Everyone gets.</h1>
        <p className="join-sub">
          Pick one thing you can give and one thing you need. We find the two people
          who close your loop.
        </p>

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

        <button className="btn btn-primary" type="submit" disabled={!ready || busy}>
          {busy ? 'Joining…' : 'Join the room'}
        </button>
        {error && <p className="error-text" role="alert">{error}</p>}
      </form>
    </main>
  )
}
