// A warm startup chime, synthesized — no audio file needed.
// Soft stacked triad, slow attack, gentle decay. Think "the room just woke up".

let ctx = null

export function playChime() {
  try {
    ctx = ctx ?? new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()

    const t = ctx.currentTime + 0.02
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, t)
    master.gain.exponentialRampToValueAtTime(0.22, t + 0.06)
    master.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2400
    lp.Q.value = 0.4

    master.connect(lp).connect(ctx.destination)

    // F# major-ish shimmer: root, fifth, octave + a high sparkle
    const notes = [
      { f: 185.0, a: 1.0 },
      { f: 277.18, a: 0.7 },
      { f: 369.99, a: 0.55 },
      { f: 739.99, a: 0.18 },
    ]
    for (const { f, a } of notes) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      g.gain.setValueAtTime(a, t)
      osc.connect(g).connect(master)
      osc.start(t)
      osc.stop(t + 1.7)
    }
  } catch {
    // audio is a garnish — never break the app for it
  }
}
