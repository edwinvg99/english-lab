import { Rating, type Grade } from 'ts-fsrs'

export interface AttemptResult {
  length: number
  errors: number
  hints: number
  ms: number
}

/**
 * Convierte un intento escrito en una calificación FSRS.
 * - Sin errores ni pistas y rápido → Fácil
 * - Sin errores ni pistas → Bien
 * - Pocos errores, sin pistas → Difícil
 * - Muchos errores o pistas → Otra vez
 */
export function gradeTyping({ length, errors, hints, ms }: AttemptResult): Grade {
  const len = Math.max(1, length)
  if (hints > 0 && hints >= Math.ceil(len / 3)) return Rating.Again
  if (errors + hints === 0) {
    // Unos 2,5 s de reacción más 280 ms por letra se considera fluido.
    return ms <= 2500 + len * 280 ? Rating.Easy : Rating.Good
  }
  const slips = errors + hints * 2
  if (slips <= Math.max(1, Math.floor(len / 6))) return Rating.Hard
  return Rating.Again
}

export const RATING_LABEL: Record<Grade, string> = {
  [Rating.Again]: 'Otra vez',
  [Rating.Hard]: 'Difícil',
  [Rating.Good]: 'Bien',
  [Rating.Easy]: 'Fácil',
}
