// All sound is synthesised here with Web Audio: no files to load or license.

let ctx = null
let ambientGain = null
let playing = null // { kind, source, gain }
let wanted = 'off'
const loops = {} // kind -> Promise<AudioBuffer>

// Browsers only allow sound after a click or key press, so call this from one.
export function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext()
    ambientGain = ctx.createGain()
    ambientGain.gain.value = 0
    ambientGain.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
}

/* ---------- Chime ---------- */

function bell(frequency, at) {
  // A struck-bell tone: a few partials, the higher ones fading sooner.
  for (const [ratio, level, decay] of [[1, 0.16, 3], [2, 0.05, 1.8], [3.01, 0.018, 0.9]]) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = frequency * ratio
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + decay)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + decay)
  }
}

// Falling notes when focus ends, rising notes when it's time to come back.
export function playChime(phase) {
  if (!ctx) return
  const notes = phase === 'focus' ? [783.99, 659.25, 523.25] : [523.25, 659.25, 783.99]
  notes.forEach((note, i) => bell(note, ctx.currentTime + 0.05 + i * 0.45))
}

/* ---------- Ambient loops ---------- */

const LOOP = 24 // seconds
const FADE = 2 // the tail is blended into the start so the loop has no seam
const rand = (min, max) => min + Math.random() * (max - min)

function noiseSource(off) {
  const buffer = off.createBuffer(2, off.length, off.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const source = off.createBufferSource()
  source.buffer = buffer
  source.start()
  return source
}

function filter(off, type, frequency, Q = 0.7) {
  const node = off.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.Q.value = Q
  return node
}

function level(off, value) {
  const node = off.createGain()
  node.gain.value = value
  return node
}

// A short tone with a fast attack: raindrops and cup clinks.
function ping(off, at, { from, to = from, peak, decay }) {
  const osc = off.createOscillator()
  const gain = level(off, 0)
  const pan = off.createStereoPanner()
  pan.pan.value = rand(-0.8, 0.8)
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + decay)
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(peak, at + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.00001, at + decay)
  osc.connect(gain).connect(pan).connect(off.destination)
  osc.start(at)
  osc.stop(at + decay)
}

function buildRain(off, seconds) {
  const noise = noiseSource(off)
  noise.connect(filter(off, 'lowpass', 500)).connect(level(off, 0.16)).connect(off.destination)
  noise
    .connect(filter(off, 'highpass', 900))
    .connect(filter(off, 'lowpass', 5200))
    .connect(level(off, 0.07))
    .connect(off.destination)
  for (let t = 0; t < seconds - 0.2; t += rand(0.02, 0.16)) {
    const from = rand(900, 2600)
    ping(off, t, { from, to: from * 1.4, peak: rand(0.003, 0.018), decay: rand(0.03, 0.07) })
  }
}

function buildCafe(off, seconds) {
  // The room itself.
  noiseSource(off).connect(filter(off, 'lowpass', 260)).connect(level(off, 0.16)).connect(off.destination)

  // Distant conversation: buzzy voices shaped into vowels, a syllable at a
  // time, muffled until no words can be made out.
  const crowd = filter(off, 'lowpass', 1300)
  crowd.connect(off.destination)
  for (let v = 0; v < 9; v++) {
    const pitch = rand(95, 215)
    const voice = off.createOscillator()
    voice.type = 'sawtooth'
    const syllables = level(off, 0)
    const pan = off.createStereoPanner()
    pan.pan.value = rand(-0.9, 0.9)
    const low = filter(off, 'bandpass', 500, 4)
    const high = filter(off, 'bandpass', 1200, 6)
    voice.connect(low).connect(syllables)
    voice.connect(high).connect(syllables)
    syllables.connect(pan).connect(crowd)

    let t = rand(0, 2)
    while (t < seconds - 0.5) {
      const phraseEnd = Math.min(t + rand(1, 3.5), seconds - 0.4)
      while (t < phraseEnd) {
        const length = rand(0.12, 0.28)
        voice.frequency.setTargetAtTime(pitch * rand(0.88, 1.15), t, 0.05)
        low.frequency.setTargetAtTime(rand(300, 750), t, 0.03)
        high.frequency.setTargetAtTime(rand(900, 1900), t, 0.03)
        syllables.gain.setTargetAtTime(rand(0.02, 0.07), t, 0.03)
        syllables.gain.setTargetAtTime(0.004, t + length * 0.6, 0.04)
        t += length
      }
      syllables.gain.setTargetAtTime(0, t, 0.08)
      t += rand(0.6, 3)
    }
    voice.start()
  }

  // Cups and spoons.
  for (let t = rand(1, 3); t < seconds - 1; t += rand(1.5, 5)) {
    const from = rand(2100, 3800)
    ping(off, t, { from, peak: 0.012, decay: 0.25 })
    ping(off, t + 0.01, { from: from * 1.52, peak: 0.006, decay: 0.15 })
  }
}

async function renderLoop(kind) {
  const rate = 44100
  const off = new OfflineAudioContext(2, (LOOP + FADE) * rate, rate)
  const build = { rain: buildRain, cafe: buildCafe }[kind]
  build(off, LOOP + FADE)
  const full = await off.startRendering()

  const loop = new AudioBuffer({ numberOfChannels: 2, length: LOOP * rate, sampleRate: rate })
  const fade = FADE * rate
  for (let c = 0; c < 2; c++) {
    const from = full.getChannelData(c)
    const to = loop.getChannelData(c)
    to.set(from.subarray(0, LOOP * rate))
    for (let i = 0; i < fade; i++) {
      const angle = (i / fade) * (Math.PI / 2)
      to[i] = from[i] * Math.sin(angle) + from[LOOP * rate + i] * Math.cos(angle)
    }
  }
  return loop
}

function stopPlaying() {
  if (!playing) return
  const { source, gain } = playing
  gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25)
  source.stop(ctx.currentTime + 1.5)
  playing = null
}

export async function setAmbient(kind) {
  wanted = kind
  if (!ctx || playing?.kind === kind) return
  stopPlaying()
  if (kind === 'off') return

  const buffer = await (loops[kind] ??= renderLoop(kind))
  // The choice may have changed while the loop was rendering.
  if (wanted !== kind || playing) return

  const source = ctx.createBufferSource()
  const gain = level(ctx, 0)
  source.buffer = buffer
  source.loop = true
  source.connect(gain).connect(ambientGain)
  gain.gain.setTargetAtTime(1, ctx.currentTime, 0.5)
  source.start()
  playing = { kind, source, gain }
}

export function setAmbientVolume(volume) {
  // Squared, so the slider feels even to the ear.
  ambientGain?.gain.setTargetAtTime(volume * volume * 5, ctx.currentTime, 0.05)
}
