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

export const DICTATION_LEVELS = ['A1', 'A2', 'B1'] as const
export type DictationLevel = (typeof DICTATION_LEVELS)[number]

