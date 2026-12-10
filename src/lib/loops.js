// Loop math, shared by both backends.
// a helps b (b needs what a gives), b helps c, c helps a.
// Samples only loop with samples; real people only with real people.

export function computeLoops(people) {
  const loops = []
  for (const a of people) {
    for (const b of people) {
      if (b === a || b.need !== a.give || b.is_sample !== a.is_sample) continue
      for (const c of people) {
        if (c === a || c === b) continue
        if (c.need !== b.give || c.is_sample !== a.is_sample) continue
        if (a.need === c.give && a.id < b.id && a.id < c.id) {
          loops.push([a.id, b.id, c.id])
        }
      }
    }
  }
  return loops
}

export function loopKey(a, b, c) {
  return [a, b, c].sort().join('|')
}

// person id -> array of loops (each loop is [a,b,c] ids) they belong to
export function loopsByPerson(people, loops) {
  const map = new Map()
  for (const l of loops) {
    for (const id of l) {
      if (!map.has(id)) map.set(id, [])
      map.get(id).push(l)
    }
  }
  return map
}

// Direct swaps: two people who can help each other (and aren't samples).
// Pairs already sharing a loop are skipped — the triangle says it better.
export function computeSwaps(people, loops = []) {
  const paired = new Set()
  for (const [a, b, c] of loops) {
    paired.add(`${a}|${b}`).add(`${b}|${c}`).add(`${a}|${c}`)
  }
  const swaps = []
  for (const a of people) {
    for (const b of people) {
      if (a.id < b.id && a.give === b.need && b.give === a.need && a.is_sample === b.is_sample) {
        if (!paired.has(`${a.id}|${b.id}`)) swaps.push([a.id, b.id])
      }
    }
  }
  return swaps
}

// Who am I in my loops? I give to `helps` and receive from `helpedBy`.
export function myRoleInLoop(loop, meId) {
  const [a, b, c] = loop
  if (meId === a) return { iHelp: b, helpsMe: c }
  if (meId === b) return { iHelp: c, helpsMe: a }
  return { iHelp: a, helpsMe: b }
}

// If I have no loop: find the closest chain and name the missing third.
// Returns { partner, text } describing a real person and the exact skill
// pair that would close my loop.
export function missingThird(me, people) {
  const others = people.filter((p) => p.id !== me.id && p.is_sample === me.is_sample)

  // I help b → need someone who needs b.give and gives me.need
  for (const b of others) {
    if (b.need === me.give) {
      return {
        partner: b,
        text: `${b.name} needs your ${me.give}. Missing: someone who needs ${b.give} and can give ${me.need}.`,
      }
    }
  }
  // c helps me → need someone who needs me.give and gives c.need
  for (const c of others) {
    if (c.give === me.need) {
      return {
        partner: c,
        text: `${c.name} can give your ${me.need}. Missing: someone who needs ${c.need} and can give ${me.give}.`,
      }
    }
  }
  return null
}

// When I'm in several loops, focus the one closest to unlocking
// (most commits), then the first deterministically.
export function pickMyLoop(meId, loops, commits) {
  const mine = loops.filter((l) => l.includes(meId))
  if (mine.length < 2) return mine[0] ?? null
  return mine
    .map((l) => {
      const k = loopKey(...l)
      const members = new Set(l)
      const n = commits.filter(
        (c) => loopKey(c.a, c.b, c.c) === k && members.has(c.person_id)
      ).length
      return { l, n }
    })
    .sort((x, y) => y.n - x.n || (loopKey(...x.l) < loopKey(...y.l) ? -1 : 1))[0].l
}
