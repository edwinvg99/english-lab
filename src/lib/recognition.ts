/**
 * Reconocimiento de voz del navegador (Web Speech API).
 * Funciona en Chrome y Edge (usa los servidores de Google/Microsoft); Firefox no lo tiene.
 */

interface RecognitionResultLike {
  isFinal: boolean
  0: { transcript: string; confidence: number }
}
interface RecognitionEventLike {
  resultIndex: number
  results: ArrayLike<RecognitionResultLike>
}
interface RecognitionLike {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((e: RecognitionEventLike) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type RecognitionCtor = new () => RecognitionLike

function ctor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function recognitionSupported(): boolean {
  return ctor() !== null
}

export interface ListenHandlers {
  /** Texto parcial mientras hablas. */
  onInterim?: (text: string) => void
  /** Texto final al terminar. */
  onResult: (text: string) => void
  onError?: (message: string) => void
  onEnd?: () => void
}

const ERRORS: Record<string, string> = {
  'not-allowed': 'El navegador no tiene permiso para usar el micrófono.',
  'service-not-allowed': 'El navegador no permite el reconocimiento de voz.',
  'no-speech': 'No se escuchó nada. Intenta otra vez, un poco más cerca del micrófono.',
  'audio-capture': 'No se encontró un micrófono.',
  network: 'El reconocimiento de voz necesita conexión a internet.',
}

/** Empieza a escuchar. Devuelve una función para detener. */
export function listen({ onInterim, onResult, onError, onEnd }: ListenHandlers): () => void {
  const Ctor = ctor()
  if (!Ctor) {
    onError?.('Tu navegador no tiene reconocimiento de voz. Usa Chrome o Edge.')
    onEnd?.()
    return () => {}
  }
  const rec = new Ctor()
  rec.lang = 'en-US'
  rec.interimResults = true
  rec.continuous = false
  rec.maxAlternatives = 1
  let finalText = ''
  rec.onresult = (e) => {
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) finalText += r[0].transcript
      else interim += r[0].transcript
    }
    onInterim?.((finalText + ' ' + interim).trim())
  }
  rec.onerror = (e) => {
    if (e.error !== 'aborted') onError?.(ERRORS[e.error] ?? `Error de reconocimiento: ${e.error}`)
  }
  rec.onend = () => {
    if (finalText.trim()) onResult(finalText.trim())
    onEnd?.()
  }
  rec.start()
  return () => rec.stop()
}
