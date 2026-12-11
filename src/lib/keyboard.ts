import { foldChar } from './text'

/** Filas del teclado QWERTY (también vale para el latinoamericano y el español en las letras). */
const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjklñ', 'zxcvbnm']

const POS = new Map<string, [number, number]>()
ROWS.forEach((row, r) => Array.from(row).forEach((ch, c) => POS.set(ch, [r, c])))

/** Dos teclas están juntas en el teclado (incluye las diagonales). */
export function adjacentKeys(a: string, b: string): boolean {
  const pa = POS.get(foldChar(a))
  const pb = POS.get(foldChar(b))
  if (!pa || !pb || (pa[0] === pb[0] && pa[1] === pb[1])) return false
  // Cada fila está corrida media tecla respecto a la anterior.
  const x = (p: [number, number]) => p[1] + p[0] * 0.5
  return Math.abs(pa[0] - pb[0]) <= 1 && Math.abs(x(pa) - x(pb)) <= 1
}

/**
 * ¿El error parece de dedo y no de conocimiento?
 * - tecla vecina de la correcta (hsve → have)
 * - letras invertidas: escribió la que venía después (hvae → have)
 * - repitió la letra anterior (haave → have)
 */
export function looksLikeTypo(wrong: string, answer: string, pos: number): boolean {
  const w = foldChar(wrong)
  const expected = foldChar(answer[pos] ?? '')
  if (!expected || expected === ' ') return false
  if (adjacentKeys(w, expected)) return true
  if (w === foldChar(answer[pos + 1] ?? '')) return true
  if (pos > 0 && w === foldChar(answer[pos - 1])) return true
  return false
}
