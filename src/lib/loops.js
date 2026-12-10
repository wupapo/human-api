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
export function computeSwaps(people) {
  const swaps = []
  for (const a of people) {
    for (const b of people) {
      if (a.id < b.id && a.give === b.need && b.give === a.need && a.is_sample === b.is_sample) {
        swaps.push([a.id, b.id])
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

// If I have no loop: find someone I could help and describe the missing third.
export function missingThird(me, people) {
  for (const b of people) {
    if (b.id === me.id || b.is_sample !== me.is_sample) continue
    if (b.need === me.give) {
      // b needs what I give — the loop needs someone who needs b.give and gives me.need
      return { helps: b, needs: `someone who needs ${b.give} and can give ${me.need}` }
    }
  }
  // Or someone who could help me
  for (const c of people) {
    if (c.id === me.id || c.is_sample !== me.is_sample) continue
    if (c.give === me.need) {
      return { helpsMe: c, needs: `someone who needs ${c.need} and can give ${me.give}` }
    }
  }
  return null
}
