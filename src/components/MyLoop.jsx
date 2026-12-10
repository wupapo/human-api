import { loopKey, myRoleInLoop, missingThird, pickMyLoop } from '../lib/loops'
import { skillColor } from '../lib/skills'

function Avatar({ name, you, color }) {
  return (
    <div className={`loop-avatar ${you ? 'you' : ''}`} style={{ '--pc': color }} aria-hidden>
      {name.trim()[0]?.toUpperCase() ?? '?'}
    </div>
  )
}

function Person({ person, role, you }) {
  return (
    <div className="loop-person">
      <Avatar name={person.name} you={you} color={skillColor(person.give)} />
      <div className="loop-person-meta">
        <div className="loop-person-name">
          {person.name}
          {you && <span className="you-tag">you</span>}
        </div>
        <div className="loop-person-role">{role}</div>
      </div>
    </div>
  )
}

export default function MyLoop({ me, people, loops, swaps, commits, contacts, onCommit, busy }) {
  const byId = new Map(people.map((p) => [p.id, p]))
  const myLoop = pickMyLoop(me.id, loops, commits)

  if (myLoop) {
    const key = loopKey(...myLoop)
    const members = new Set(myLoop)
    const committed = new Set(
      commits.filter((c) => loopKey(c.a, c.b, c.c) === key && members.has(c.person_id)).map((c) => c.person_id)
    )
    const iCommitted = committed.has(me.id)
    const allIn = committed.size >= 3
    const { iHelp, helpsMe } = myRoleInLoop(myLoop, me.id)
    const other1 = byId.get(iHelp)
    const other2 = byId.get(helpsMe)

    return (
      <div className="card">
        <h2>Your loop is lit</h2>
        <p className="card-sub">Three people, every give answered.</p>
        <div className="loop-people">
          <Person person={me} you role={`you give ${me.give} · you need ${me.need}`} />
          {other1 && <Person person={other1} role={`gets your ${me.give} · needs ${other1.need}`} />}
          {other2 && <Person person={other2} role={`gives you ${me.need} · needs ${other2.need}`} />}
        </div>

        <div className="commit-status">
          <div className="commit-pips" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`pip ${i < committed.size ? 'on' : ''}`} />
            ))}
          </div>
          <span className="commit-text">{Math.min(committed.size, 3)} of 3 in</span>
        </div>

        {!allIn && (
          <button className="btn btn-primary" onClick={() => onCommit(myLoop)} disabled={iCommitted || busy}>
            {iCommitted ? 'You’re in — waiting on the others' : 'I’m in'}
          </button>
        )}

        {allIn ? (
          <div className="contact-reveal">
            {[other1, other2].filter(Boolean).map((p) => (
              <div key={p.id} style={{ marginBottom: 6 }}>
                <div className="c-name">{p.name}</div>
                <div className="c-value">{contacts[p.id] ?? '—'}</div>
              </div>
            ))}
            <div style={{ marginTop: 10, fontSize: 13, opacity: 0.8 }}>
              Yours is unlocked for them too. Go say hi.
            </div>
          </div>
        ) : (
          <div className="locked-note">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <rect x="4" y="11" width="16" height="9" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Contacts unlock when all three tap “I’m in”.
          </div>
        )}
      </div>
    )
  }

  const mySwap = swaps.find(([x, y]) => x === me.id || y === me.id)
  if (mySwap) {
    const other = byId.get(mySwap[0] === me.id ? mySwap[1] : mySwap[0])
    return (
      <div className="swap-banner">
        <strong>Direct swap{other ? ` with ${other.name}` : ''}.</strong>{' '}
        You give {me.give}, they give {me.need}. Find each other in the room — a third
        person could still close a bigger loop.
      </div>
    )
  }

  const missing = missingThird(me, people)
  return (
    <div className="waiting-banner">
      <strong>You’re on the map.</strong>{' '}
      {missing ? missing.text : 'We’ll light up when your loop appears.'}
    </div>
  )
}
