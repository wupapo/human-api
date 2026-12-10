import { createClient } from '@supabase/supabase-js'
import { computeLoops, computeSwaps, loopKey } from './loops'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

const SAMPLES = [
  { id: 'sample-mina', user_id: null, name: 'Sample Mina', give: 'Design', need: 'Backend', is_sample: true },
  { id: 'sample-joon', user_id: null, name: 'Sample Joon', give: 'Backend', need: 'Marketing', is_sample: true },
  { id: 'sample-lee', user_id: null, name: 'Sample Lee', give: 'Marketing', need: 'Design', is_sample: true },
]

// ---------- local demo backend (no Supabase yet) ----------

const LS = { me: 'hapi.me', commits: 'hapi.commits', contacts: 'hapi.contacts' }

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

function localBackend() {
  let people = [...SAMPLES]
  let commits = read(LS.commits, [])
  let contacts = read(LS.contacts, {})
  const listeners = new Set()
  const me = read(LS.me, null)
  if (me) people.push(me)

  const emit = () => listeners.forEach((cb) => cb())
  const onStorage = (e) => {
    if (Object.values(LS).includes(e.key)) emit()
  }
  window.addEventListener('storage', onStorage)

  const snapshot = () => {
    people = [...SAMPLES]
    const savedMe = read(LS.me, null)
    if (savedMe) people.push(savedMe)
    commits = read(LS.commits, [])
    contacts = read(LS.contacts, {})
    const loops = computeLoops(people)
    return {
      people,
      loops,
      swaps: computeSwaps(people, loops),
      commits,
      contacts,
    }
  }

  return {
    mode: 'local',
    myPersonId: () => read(LS.me, null)?.id ?? null,
    async join({ name, give, need, contact }) {
      const person = {
        id: crypto.randomUUID(),
        name: name.trim(),
        give,
        need,
        is_sample: false,
      }
      localStorage.setItem(LS.me, JSON.stringify(person))
      const all = read(LS.contacts, {})
      all[person.id] = contact
      localStorage.setItem(LS.contacts, JSON.stringify(all))
      emit()
      return person
    },
    async commit(loop, personId) {
      const [a, b, c] = loop
      const all = read(LS.commits, [])
      if (!all.some((x) => loopKey(x.a, x.b, x.c) === loopKey(a, b, c) && x.person_id === personId)) {
        all.push({ a, b, c, person_id: personId })
        localStorage.setItem(LS.commits, JSON.stringify(all))
      }
      emit()
    },
    snapshot,
    subscribe(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
  }
}

// ---------- supabase backend ----------

function supabaseBackend() {
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  let cached = { people: [], loops: [], swaps: [], commits: [], contacts: {} }

  async function ensureSession() {
    const { data } = await sb.auth.getSession()
    if (data.session) return data.session
    const { data: signed, error } = await sb.auth.signInAnonymously()
    if (error) throw error
    return signed.session
  }

  async function myPerson() {
    const { data } = await sb.auth.getSession()
    if (!data.session) return null
    const { data: rows } = await sb
      .from('people')
      .select('*')
      .eq('user_id', data.session.user.id)
      .limit(1)
    return rows?.[0] ?? null
  }

  async function snapshot() {
    const [people, loops, commits] = await Promise.all([
      sb.from('people').select('*'),
      sb.from('loops').select('*'),
      sb.from('loop_commits').select('*'),
    ])
    if (people.error) throw people.error
    if (loops.error) throw loops.error
    if (commits.error) throw commits.error

    // Contacts: RLS only returns ours + unlocked loop-mates'
    const me = await myPerson()
    let contacts = {}
    if (me) {
      const myLoops = (loops.data ?? [])
        .filter((l) => [l.a, l.b, l.c].includes(me.id))
      const ids = [...new Set([me.id, ...myLoops.flatMap((l) => [l.a, l.b, l.c])])]
      const { data } = await sb.from('contacts').select('*').in('person_id', ids)
      if (data) contacts = Object.fromEntries(data.map((r) => [r.person_id, r.contact]))
    }

    const loopList = (loops.data ?? []).map((l) => [l.a, l.b, l.c])
    cached = {
      people: people.data ?? [],
      loops: loopList,
      swaps: computeSwaps(people.data ?? [], loopList),
      commits: commits.data ?? [],
      contacts,
    }
    return cached
  }

  return {
    mode: 'supabase',
    myPersonId: async () => (await myPerson())?.id ?? null,
    async join({ name, give, need, contact }) {
      await ensureSession()
      const existing = await myPerson()
      if (existing) return existing
      const { data: person, error } = await sb
        .from('people')
        .insert({ name: name.trim(), give, need })
        .select()
        .single()
      if (error) throw error
      const { error: cErr } = await sb.from('contacts').insert({ person_id: person.id, contact })
      if (cErr) throw cErr
      return person
    },
    async commit(loop, personId) {
      const [a, b, c] = loop
      const { error } = await sb.from('loop_commits').insert({ a, b, c, person_id: personId })
      if (error && error.code !== '23505') throw error // ignore dup
    },
    snapshot,
    subscribe(cb) {
      const channel = sb
        .channel('room')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'people' }, cb)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'loop_commits' }, cb)
        .subscribe()
      const poll = setInterval(cb, 5000) // belt & suspenders on venue wifi
      return () => {
        clearInterval(poll)
        sb.removeChannel(channel)
      }
    },
  }
}

export function createStore() {
  return SUPABASE_URL && SUPABASE_ANON_KEY ? supabaseBackend() : localBackend()
}
