/**
 * Voz de lectura (Text-to-Speech) con la API del navegador.
 * Es gratis y funciona sin conexión con las voces del sistema.
 */

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

let voicesCache: SpeechSynthesisVoice[] = []

/** Voces en inglés disponibles. Algunos navegadores las cargan tarde. */
export function englishVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!speechSupported()) return Promise.resolve([])
  const pick = () =>
    window.speechSynthesis
      .getVoices()
      .filter((v) => v.lang.toLowerCase().startsWith('en'))
      .sort((a, b) => rankVoice(b) - rankVoice(a))
  const now = pick()
  if (now.length) {
    voicesCache = now
    return Promise.resolve(now)
  }
  return new Promise((resolve) => {
    const done = () => {
      voicesCache = pick()
      resolve(voicesCache)
    }
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true })
    setTimeout(done, 1500)
  })
}

/** Prefiere voces de EE. UU. y de mejor calidad (Google, naturales, en línea). */
function rankVoice(v: SpeechSynthesisVoice): number {
  let score = 0
  if (v.lang === 'en-US') score += 4
  else if (v.lang === 'en-GB') score += 2
  if (/google|natural|neural|online|premium|enhanced/i.test(v.name)) score += 3
  if (v.localService) score += 1
  return score
}

export interface SpeakOptions {
  voiceURI?: string | null
  rate?: number
  onEnd?: () => void
}

export function speak(text: string, { voiceURI, rate = 0.95, onEnd }: SpeakOptions = {}): void {
  if (!speechSupported()) return
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = rate
  const voice = voicesCache.find((v) => v.voiceURI === voiceURI) ?? voicesCache[0]
  if (voice) {
    u.voice = voice
    u.lang = voice.lang
  }
  if (onEnd) u.onend = onEnd
  synth.speak(u)
}

export function stopSpeaking(): void {
  if (speechSupported()) window.speechSynthesis.cancel()
}
