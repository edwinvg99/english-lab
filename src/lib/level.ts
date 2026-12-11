import { VOCAB_BANDS } from '../data/levelTest'

export interface VocabAnswer {
  word: string
  /** Índice de la banda, o null si es una palabra inventada. */
  band: number | null
  yes: boolean
}

/**
 * Estima cuántas palabras conoces a partir de una prueba sí/no.
 * Cada banda se corrige por la tasa de falsas alarmas (decir que conoces palabras inventadas).
 */
export function estimateVocab(answers: VocabAnswer[]): { size: number; falseAlarm: number } {
  const pseudo = answers.filter((a) => a.band === null)
  const falseAlarm = pseudo.length ? pseudo.filter((a) => a.yes).length / pseudo.length : 0
  let size = 0
  let prev = 0
  VOCAB_BANDS.forEach((band, i) => {
    const inBand = answers.filter((a) => a.band === i)
    const width = band.upTo - prev
    prev = band.upTo
    if (!inBand.length) return
    const hit = inBand.filter((a) => a.yes).length / inBand.length
    // Corrección simple aciertos − falsas alarmas: castiga más la adivinanza que la fórmula clásica.
    const corrected = Math.max(0, hit - falseAlarm)
    size += corrected * width
  })
  return { size: Math.round(size / 50) * 50, falseAlarm }
}

export const MAX_VOCAB = VOCAB_BANDS[VOCAB_BANDS.length - 1].upTo

export interface AreaScores {
  vocabulary: number
  grammar: number
  /** null si el navegador no puede reproducir voz. */
  listening: number | null
}

/** Puntaje global de 0 a 1. Si no hubo escucha, se reparte su peso. */
export function composite(s: AreaScores): number {
  if (s.listening === null) return (s.vocabulary + s.grammar) / 2
  return s.vocabulary * 0.4 + s.grammar * 0.4 + s.listening * 0.2
}

const BANDS: [number, string][] = [
  [0.25, 'A1'],
  [0.45, 'A2'],
  [0.65, 'B1'],
  [0.82, 'B2'],
  [Infinity, 'C1'],
]

/** Nivel MCER aproximado según el puntaje global. */
export function levelFrom(score: number): string {
  return BANDS.find(([max]) => score < max)![1]
}

export const LEVEL_NOTE: Record<string, string> = {
  A1: 'Entiendes y usas frases muy básicas. La base: verbos frecuentes, presente y preguntas.',
  A2: 'Te comunicas en tareas sencillas y rutinarias. Toca afianzar pasado, futuro y vocabulario de trabajo.',
  B1: 'Te defiendes en el trabajo y entiendes lo esencial de textos claros. El salto ahora es fluidez y escucha.',
  B2: 'Interactúas con soltura en temas técnicos. Pule matices, condicionales y vocabulario menos frecuente.',
  C1: 'Usas el idioma con flexibilidad y precisión. Mantén el hábito con contenido real.',
}

/** Días desde la última prueba, o null si nunca se ha hecho. */
export function daysSince(at: number | undefined, now = Date.now()): number | null {
  return at === undefined ? null : Math.floor((now - at) / 86_400_000)
}
