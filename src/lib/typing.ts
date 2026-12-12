import { looksLikeTypo } from './keyboard'
import { fold, foldChar } from './text'

/**
 * Motor de escritura estricto, como en los tutores de mecanografía:
 * una tecla correcta avanza, una incorrecta se cuenta como error y no avanza.
 * Acepta varias respuestas válidas: avanza mientras lo escrito sea prefijo de alguna.
 */
export interface TypingState {
  answers: string[]
  /** Texto correcto escrito hasta ahora (en la grafía de la respuesta). */
  typed: string
  errors: number
  hints: number
  /** Posiciones donde hubo al menos un error o una pista. */
  missed: number[]
  /** Contador que cambia en cada error, para animar. */
  wrongTick: number
  startedAt: number | null
  doneAt: number | null
  /** Caracteres que se escriben solos (p. ej. puntuación en el dictado). */
  skip: RegExp | null
  /** Errores que parecen de dedo (tecla vecina, letras invertidas) y se corrigieron enseguida. */
  typos: number
  /** Teclas equivocadas por posición, para decidir si un error fue de tecleo. */
  wrongAt: Record<number, string[]>
  /** El usuario indicó que todos sus errores fueron de tecleo. */
  typoMarked: boolean
}

export interface TypingOptions {
  skip?: RegExp
}

/** Puntuación que no hace falta escribir en frases largas. */
export const PUNCTUATION = /[.,!?;:"¿¡“”()…]/

/** Siempre se escriben solos: apóstrofos y guiones ("I’m" se escribe "im", "trade-off" → "tradeoff"). */
export const ALWAYS_SKIP = /['’‘-]/

/** Caracteres que se escriben solos (apóstrofos, guiones y, en frases, la puntuación). */
export function skippable(s: TypingState, ch: string): boolean {
  return ALWAYS_SKIP.test(ch) || (s.skip !== null && s.skip.test(ch))
}

export function createTyping(answers: string | string[], opts: TypingOptions = {}): TypingState {
  const list = (Array.isArray(answers) ? answers : [answers]).filter((a) => a.length > 0)
  if (list.length === 0) throw new Error('createTyping: se necesita al menos una respuesta')
  const base: TypingState = {
    answers: list,
    typed: '',
    errors: 0,
    hints: 0,
    missed: [],
    wrongTick: 0,
    startedAt: null,
    doneAt: null,
    skip: opts.skip ?? null,
    typos: 0,
    wrongAt: {},
    typoMarked: false,
  }
  return autoSkip(base, 0)
}

/** La respuesta que se está siguiendo: la primera compatible con lo escrito. */
export function currentAnswer(s: TypingState): string {
  const t = fold(s.typed)
  return s.answers.find((a) => fold(a).startsWith(t)) ?? s.answers[0]
}

export function isDone(s: TypingState): boolean {
  return s.doneAt !== null
}

function markMissed(missed: number[], pos: number): number[] {
  return missed.includes(pos) ? missed : [...missed, pos]
}

function advance(s: TypingState, nextTyped: string, now: number): TypingState {
  return autoSkip({ ...s, typed: nextTyped }, now)
}

/** Escribe los caracteres de `skip` que siguen y marca si terminó. */
function autoSkip(s: TypingState, now: number): TypingState {
  let typed = s.typed
  {
    const answer = currentAnswer({ ...s, typed })
    while (typed.length < answer.length && skippable(s, answer[typed.length])) {
      typed += answer[typed.length]
    }
  }
  const complete = s.answers.some((a) => fold(a) === fold(typed))
  return { ...s, typed, doneAt: complete ? now : null }
}

export function press(s: TypingState, key: string, now = Date.now()): TypingState {
  if (isDone(s) || key.length !== 1) return s
  const started = s.startedAt ?? now
  // Teclear un apóstrofo o un signo que se escribe solo no cuenta como error.
  if (skippable(s, key) || ALWAYS_SKIP.test(foldChar(key))) return s
  const pos = s.typed.length
  const k = foldChar(key)
  const match = s.answers.find(
    (a) => a.length > pos && fold(a).startsWith(fold(s.typed)) && foldChar(a[pos]) === k,
  )
  if (match) {
    // Un solo error en esta letra, con pinta de dedo, y luego la correcta: cuenta como error de tecleo.
    const wrong = s.wrongAt[pos]
    const typo = wrong?.length === 1 && looksLikeTypo(wrong[0], match, pos)
    return advance({ ...s, startedAt: started, typos: s.typos + (typo ? 1 : 0) }, s.typed + match[pos], now)
  }
  const wrong: TypingState = {
    ...s,
    startedAt: started,
    wrongAt: { ...s.wrongAt, [pos]: [...(s.wrongAt[pos] ?? []), k] },
    errors: s.errors + 1,
    missed: markMissed(s.missed, pos),
    wrongTick: s.wrongTick + 1,
  }
  // Tras varios intentos fallidos en la misma letra, se muestra sola (cuenta como pista):
  // así no se adivina tecla por tecla.
  if (wrong.wrongAt[pos].length >= AUTO_HINT_AFTER) return hint(wrong, now)
  return wrong
}

/** Intentos fallidos en una misma letra antes de mostrarla. */
export const AUTO_HINT_AFTER = 3

/** Escribe la siguiente letra por el usuario. Cuenta como pista. */
export function hint(s: TypingState, now = Date.now()): TypingState {
  if (isDone(s)) return s
  const answer = currentAnswer(s)
  const pos = s.typed.length
  const next = { ...s, startedAt: s.startedAt ?? now, hints: s.hints + 1, missed: markMissed(s.missed, pos) }
  return advance(next, s.typed + answer[pos], now)
}

/** Completa la respuesta (rendirse). Cada letra restante cuenta como pista. */
export function reveal(s: TypingState, now = Date.now()): TypingState {
  let next = s
  while (!isDone(next)) next = hint(next, now)
  return next
}

export function elapsedMs(s: TypingState): number {
  if (s.startedAt === null) return 0
  return (s.doneAt ?? Date.now()) - s.startedAt
}

/** Proporción de letras escritas sin error ni pista (0–1). */
export function accuracy(s: TypingState): number {
  const len = currentAnswer(s).length
  if (len === 0) return 1
  // Los errores de tecleo no restan precisión.
  const missed = Math.max(0, s.missed.length - typoCount(s))
  return Math.max(0, (len - missed) / len)
}

/** Errores que cuentan como "no la sabía": descuenta los de tecleo. */
export function realErrors(s: TypingState): number {
  return s.typoMarked ? 0 : Math.max(0, s.errors - s.typos)
}

/** Errores de tecleo (automáticos o marcados a mano). */
export function typoCount(s: TypingState): number {
  return s.typoMarked ? s.errors : s.typos
}

/** El usuario dice que sus errores fueron de dedo. Las pistas sí siguen contando. */
export function markTypo(s: TypingState): TypingState {
  return s.errors > 0 ? { ...s, typoMarked: true } : s
}

/** Hay errores que se pueden marcar como tecleo. */
export function canMarkTypo(s: TypingState): boolean {
  return realErrors(s) > 0
}
