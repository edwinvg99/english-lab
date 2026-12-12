import type { PracticeMode } from '../lib/types'

export type TypingMode = Extract<PracticeMode, 'es-en' | 'en-es' | 'copy' | 'listen' | 'both'>

export const TYPING_MODES: { value: TypingMode; label: string; description: string }[] = [
  { value: 'es-en', label: 'Español → inglés', description: 'Ves la palabra en español y la escribes en inglés.' },
  { value: 'listen', label: 'Escuchar y escribir', description: 'Oyes la palabra y la escribes: une sonido y ortografía.' },
  { value: 'both', label: 'Ambos idiomas', description: 'Copias la palabra en inglés y luego escribes su significado.' },
  { value: 'en-es', label: 'Inglés → español', description: 'Ves la palabra en inglés y escribes qué significa.' },
  { value: 'copy', label: 'Copia', description: 'Escribes la palabra viéndola. Ideal para palabras nuevas.' },
]

export type Source = 'aprendidas' | 'todas' | 'dificiles'

export const DICTATION_LEVELS = ['inicio', 'A1', 'A2', 'B1'] as const
export const DICTATION_LABEL: Record<DictationLevel, string> = { inicio: 'Inicio', A1: 'A1', A2: 'A2', B1: 'B1' }
export type DictationLevel = (typeof DICTATION_LEVELS)[number]


export type ShadowSource = 'A1' | 'A2' | 'B1' | 'frases'

export const SHADOW_SOURCES: { value: ShadowSource; label: string; description: string }[] = [
  { value: 'A1', label: 'Frases A1', description: 'Cortas y claras, para empezar.' },
  { value: 'A2', label: 'Frases A2', description: 'Pasado, futuro y el día a día.' },
  { value: 'B1', label: 'Frases B1', description: 'Más largas y con más ritmo.' },
  { value: 'frases', label: 'Frases de trabajo', description: 'Los ejemplos de tus frases hechas.' },
]
