import type { Card, Grade } from 'ts-fsrs'

/** Nivel o mazo al que pertenece una palabra. */
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'tech'

/** Una palabra, frase hecha o frase completa que se puede estudiar. */
export interface Item {
  id: string
  en: string
  es: string
  /** Respuestas aceptadas en español además de `es` (sinónimos). */
  esAlt?: string[]
  /** Respuestas aceptadas en inglés además de `en`. */
  enAlt?: string[]
  example?: string
  exampleEs?: string
  kind: 'word' | 'chunk'
  level: Level
  tags: string[]
  /** Orden de presentación: menor = se aprende antes. */
  rank: number
  source: 'seed' | 'user' | 'error'
  createdAt: number
}

/** Estado de repetición espaciada de un ítem ya introducido. */
export interface SrsCard extends Card {
  itemId: string
  /** Momento en que la palabra se vio por primera vez. */
  introducedAt?: number
}

export type PracticeMode =
  | 'review-typing'
  | 'review-oral'
  | 'learn'
  | 'es-en'
  | 'en-es'
  | 'copy'
  | 'listen'
  | 'both'
  | 'dictation'

/** Un intento sobre un ítem en cualquier ejercicio. */
export interface Attempt {
  id?: number
  itemId: string
  mode: PracticeMode
  errors: number
  hints: number
  ms: number
  rating?: Grade
  at: number
}

export type ActivityKind =
  | 'review'
  | 'typing'
  | 'dictation'
  | 'listening'
  | 'reading'
  | 'speaking'
  | 'handwriting'
  | 'grammar'

/** Tiempo dedicado a una actividad en un día. */
export interface ActivityLog {
  id?: number
  day: string
  kind: ActivityKind
  seconds: number
  manual: boolean
  at: number
}

/** Frase para dictado. */
export interface Sentence {
  id: string
  en: string
  es: string
  level: Level
  tags: string[]
}

export interface Settings {
  newPerDay: number
  dailyGoalMinutes: number
  voiceURI: string | null
  rate: number
  autoSpeak: boolean
  /** Volumen de los sonidos de la app (0 = silencio, 1 = máximo). */
  soundVolume: number
  /** Clic al escribir cada letra. */
  keySounds: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  newPerDay: 10,
  dailyGoalMinutes: 60,
  voiceURI: null,
  rate: 0.95,
  autoSpeak: true,
  soundVolume: 0.6,
  keySounds: true,
}
