/**
 * Sonidos sintetizados con Web Audio: no hay archivos que descargar.
 * Todo pasa por un volumen general (0 = silencio).
 */

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

interface Tone {
  freq: number
  type?: OscillatorType
  /** Segundos desde ahora. */
  at?: number
  duration: number
  gain: number
  /** Frecuencia final para un pequeño deslizamiento. */
  to?: number
}

function play(tones: Tone[], volume: number) {
  if (volume <= 0) return
  const ac = audio()
  if (!ac) return
  const now = ac.currentTime
  for (const t of tones) {
    const start = now + (t.at ?? 0)
    const osc = ac.createOscillator()
    const g = ac.createGain()
    osc.type = t.type ?? 'sine'
    osc.frequency.setValueAtTime(t.freq, start)
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, start + t.duration)
    // Ataque rápido y caída suave para que no suene a pitido.
    const peak = t.gain * volume
    g.gain.setValueAtTime(0.0001, start)
    g.gain.exponentialRampToValueAtTime(peak, start + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, start + t.duration)
    osc.connect(g).connect(ac.destination)
    osc.start(start)
    osc.stop(start + t.duration + 0.02)
  }
}

/** Tecla correcta: un clic corto y apagado. */
export function soundKey(volume: number) {
  play([{ freq: 1800, to: 900, type: 'triangle', duration: 0.035, gain: 0.05 }], volume)
}

/** Tecla incorrecta: un golpe grave y breve. */
export function soundError(volume: number) {
  play(
    [
      { freq: 180, to: 120, type: 'square', duration: 0.12, gain: 0.035 },
      { freq: 90, type: 'sine', duration: 0.14, gain: 0.08 },
    ],
    volume,
  )
}

/** Palabra completa: dos notas ascendentes (más brillantes si fue perfecta). */
export function soundSuccess(volume: number, perfect: boolean) {
  const base = perfect ? 784 : 659 // Sol5 / Mi5
  play(
    [
      { freq: base, type: 'sine', duration: 0.18, gain: 0.08 },
      { freq: base * 1.5, type: 'sine', at: 0.08, duration: 0.28, gain: 0.07 },
    ],
    volume,
  )
}
