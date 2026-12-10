import { useMemo } from 'react'
import { loopKey } from '../lib/loops'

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
  const posById = useMemo(() => {
    const m = new Map()
    ordered.forEach((p, i) => m.set(p.id, pos(i, Math.max(ordered.length, 3))))
    return m
  }, [ordered])

  const inLoop = useMemo(() => new Set(loops.flat()), [loops])
  const myLoopKeys = useMemo(
    () => new Set(loops.filter((l) => l.includes(meId)).map((l) => loopKey(...l))),
    [loops, meId]
  )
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
    <div className="constellation-wrap">
      <svg className="constellation" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img"
        aria-label={`${people.length} people in the room, ${loops.length} loops`}>
        <defs>
          <radialGradient id="loopFill">
            <stop offset="0%" style={{ stopColor: 'var(--accent)', stopOpacity: 0.16 }} />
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

        {/* loops */}
        {loops.map(([a, b, c]) => {
          const key = loopKey(a, b, c)
          const lit = litKeys.has(key)
          const pa = posById.get(a)
          const pb = posById.get(b)
          const pc = posById.get(c)
          if (!pa || !pb || !pc) return null
          const d = `${pa.x} ${pa.y} ${pb.x} ${pb.y} ${pc.x} ${pc.y}`
          return (
            <g key={key} style={lit ? { filter: 'url(#glow)' } : undefined}>
              <polygon className="loop-face" points={d} style={lit ? { animationDuration: '300ms' } : undefined} />
              {[
                [pa, pb],
                [pb, pc],
                [pc, pa],
              ].map(([p1, p2], i) => (
                <g key={i}>
                  <path className="edge-halo" d={edgePath(p1, p2)} style={lit ? { opacity: 0.3 } : undefined} />
                  <path className="edge" d={edgePath(p1, p2)} style={lit ? { strokeWidth: 2.5 } : undefined} />
                </g>
              ))}
            </g>
          )
        })}

        {/* people */}
        {ordered.map((p, i) => {
          const pt = pos(i, n)
          const lp = pos(i, n, LABEL_R)
          const cls = [
            'dot',
            inLoop.has(p.id) ? 'in-loop' : '',
            p.is_sample ? 'sample' : '',
            p.id === meId ? 'me' : '',
          ].join(' ')
          return (
            <g key={p.id} className="person-g" style={{ transformOrigin: `${pt.x}px ${pt.y}px`, animationDelay: `${i * 60}ms` }}>
              {inLoop.has(p.id) && (
                <circle className="pulse-ring" cx={pt.x} cy={pt.y} r="10" style={{ animationDelay: `${i * 0.4}s` }} />
              )}
              <circle className="dot-ring" cx={pt.x} cy={pt.y} r="9" />
              <circle className={cls} cx={pt.x} cy={pt.y} r="5" />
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
  )
}
