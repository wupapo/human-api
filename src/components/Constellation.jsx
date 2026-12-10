import { useMemo } from 'react'
import { loopKey } from '../lib/loops'
import { SKILLS, skillColor } from '../lib/skills'

const SIZE = 600
const C = SIZE / 2
const R = 212
const LABEL_R = R + 24

function pos(i, n, radius = R) {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n
  return { x: C + radius * Math.cos(angle), y: C + radius * Math.sin(angle) }
}

// Slightly curved edge bowing toward the center so triangles feel woven, not flat.
function edgePath(p1, p2) {
  const mx = (p1.x + p2.x) / 2
  const my = (p1.y + p2.y) / 2
  const cx = mx + (C - mx) * 0.18
  const cy = my + (C - my) * 0.18
  return `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`
}

export default function Constellation({ people, loops, swaps, commits, meId }) {
  const ordered = useMemo(() => [...people].sort((a, b) => (a.id < b.id ? -1 : 1)), [people])
  const byId = useMemo(() => new Map(ordered.map((p) => [p.id, p])), [ordered])
  const posById = useMemo(() => {
    const m = new Map()
    ordered.forEach((p, i) => m.set(p.id, pos(i, Math.max(ordered.length, 3))))
    return m
  }, [ordered])

  const inLoop = useMemo(() => new Set(loops.flat()), [loops])
  // loops where all 3 committed burn brightest
  const litKeys = useMemo(() => {
    const set = new Set()
    for (const l of loops) {
      const k = loopKey(...l)
      const members = new Set(l)
      const n = commits.filter(
        (c) => loopKey(c.a, c.b, c.c) === k && members.has(c.person_id)
      ).length
      if (n >= 3) set.add(k)
    }
    return set
  }, [loops, commits])

  const n = Math.max(ordered.length, 3)

  return (
    <div>
      <div className="constellation-wrap">
        <svg className="constellation" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img"
          aria-label={`${people.length} people in the room, ${loops.length} loops`}>
          <defs>
            <radialGradient id="loopFill">
              <stop offset="0%" style={{ stopColor: 'var(--accent)', stopOpacity: 0.14 }} />
              <stop offset="100%" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
            </radialGradient>
            <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="2.4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle className="orbit-ring" cx={C} cy={C} r={R} />
          <circle className="orbit-ring" cx={C} cy={C} r={R * 0.62} opacity="0.4" />

          {/* direct swaps — faint handshakes */}
          {swaps.map(([x, y]) => (
            <path
              key={`swap-${x}-${y}`}
              d={edgePath(posById.get(x), posById.get(y))}
              fill="none"
              stroke="var(--good-line)"
              strokeWidth="1.25"
              strokeDasharray="3 5"
            />
          ))}

          {/* loops — each edge carries the giver's color */}
          {loops.map(([a, b, c]) => {
            const key = loopKey(a, b, c)
            const lit = litKeys.has(key)
            const pts = [posById.get(a), posById.get(b), posById.get(c)]
            if (pts.some((p) => !p)) return null
            // a→b, b→c, c→a : the edge takes the giver's skill color
            const edges = [
              { from: pts[0], to: pts[1], color: skillColor(byId.get(a)?.give) },
              { from: pts[1], to: pts[2], color: skillColor(byId.get(b)?.give) },
              { from: pts[2], to: pts[0], color: skillColor(byId.get(c)?.give) },
            ]
            return (
              <g key={key} style={lit ? { filter: 'url(#glow)' } : undefined}>
                <polygon
                  className="loop-face"
                  points={pts.map((p) => `${p.x} ${p.y}`).join(' ')}
                  style={lit ? { animationDuration: '300ms' } : undefined}
                />
                {edges.map((e, i) => (
                  <g key={i}>
                    <path className="edge-halo" d={edgePath(e.from, e.to)} stroke={e.color}
                      style={lit ? { opacity: 0.3 } : undefined} />
                    <path className="edge" d={edgePath(e.from, e.to)} stroke={e.color}
                      style={lit ? { strokeWidth: 3 } : undefined} />
                  </g>
                ))}
              </g>
            )
          })}

          {/* people — dot wears the color of what they give */}
          {ordered.map((p, i) => {
            const pt = pos(i, n)
            const lp = pos(i, n, LABEL_R)
            const color = skillColor(p.give)
            return (
              <g key={p.id} className="person-g" style={{ transformOrigin: `${pt.x}px ${pt.y}px`, animationDelay: `${i * 60}ms` }}>
                {inLoop.has(p.id) && (
                  <circle className="pulse-ring" cx={pt.x} cy={pt.y} r="10" stroke={color}
                    style={{ animationDelay: `${i * 0.4}s` }} />
                )}
                <circle className="dot-ring" cx={pt.x} cy={pt.y} r="9" />
                <circle
                  className={`dot ${p.is_sample ? 'sample' : ''} ${inLoop.has(p.id) ? 'in-loop' : ''} ${p.id === meId ? 'me' : ''}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="5"
                  style={{ fill: p.id === meId ? undefined : color }}
                />
                <text
                  className={`person-label ${p.is_sample ? 'sample-label' : ''}`}
                  x={lp.x}
                  y={lp.y}
                  dominantBaseline="middle"
                >
                  {p.name}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="legend" aria-hidden>
        {SKILLS.map((s) => (
          <span key={s} className="legend-item">
            <span className="legend-dot" style={{ background: skillColor(s) }} />
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}
