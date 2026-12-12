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
  | 'grammar'
  | 'shadowing'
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
  /** De esos errores, cuántos fueron de tecleo (no cuentan como desconocimiento). */
  typos?: number
  hints: number
  /** Intento viejo con errores que no eran desconocimiento (ver migrations.ts): no cuenta en estadísticas. */
  noisy?: boolean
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
  /** URL del backend propio de IA (worker/). Vacía = IA desactivada. */
  aiEndpoint: string
  /** Token de acceso a ese backend. No es la clave del proveedor: esa vive solo en el servidor. */
  aiToken: string
  /** Sube una copia del progreso al mismo backend (Workers KV) cada pocos minutos. */
  cloudSync: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  newPerDay: 10,
  dailyGoalMinutes: 60,
  voiceURI: null,
  rate: 0.95,
  autoSpeak: true,
  soundVolume: 0.6,
  keySounds: true,
  aiEndpoint: '',
  aiToken: '',
  cloudSync: true,
}

/** Repaso espaciado de una lección de gramática. */
export interface GrammarCard extends Card {
  lessonId: string
  /** Mejor puntaje (0–1) en la última práctica. */
  lastScore: number
  completedAt: number
}

/** Una entrada del diario, con su corrección si la hay. */
export interface JournalEntry {
  id?: number
  at: number
  day: string
  text: string
  corrected?: string
  feedback?: Correction[]
  summary?: string
}

/** Un error señalado por la IA, con la traducción de la versión corregida para el mazo. */
export interface Correction {
  original: string
  corrected: string
  explanation: string
  /** Traducción al español de la frase corregida. */
  es?: string
}

/** Una conversación con la IA. */
export interface Conversation {
  id?: number
  at: number
  scenario: string
  messages: { role: 'user' | 'assistant'; text: string }[]
  review?: { summary: string; strengths?: string; mistakes: Correction[] }
}

/** Resultado de una prueba de nivel. */
export interface LevelTest {
  id?: number
  at: number
  /** Puntaje por área (0–1). */
  scores: { vocabulary: number; grammar: number; listening: number }
  /** Estimación de palabras conocidas. */
  vocabSize: number
  level: string
}

/** Progreso de una lectura. */
export interface ReadingProgress {
  textId: string
  readAt: number
  score: number
}
