import { misses } from './migrations'
import type { Attempt, PracticeMode } from './types'

/**
 * Plan adaptativo: mide cada habilidad con los intentos de los últimos 7 días
 * y mueve minutos hacia la más débil. El total del plan no cambia.
 */

export type Skill = 'listening' | 'recall' | 'grammar'

const SKILL_MODES: Record<Skill, PracticeMode[]> = {
  listening: ['listen', 'dictation'],
  recall: ['es-en', 'review-typing'],
  grammar: ['grammar'],
}

export const SKILL_LABEL: Record<Skill, string> = {
  listening: 'escucha',
  recall: 'escribir de memoria',
  grammar: 'gramática',
}

/** Bloque del plan que entrena cada habilidad. */
export const SKILL_BLOCK: Record<Skill, string> = { listening: 'write', recall: 'review', grammar: 'grammar' }

export interface SkillStat {
  skill: Skill
  /** Proporción de intentos sin errores ni pistas (0–1). */
  rate: number
  n: number
}

/** Menos intentos que esto no alcanzan para juzgar una habilidad. */
const MIN_ATTEMPTS = 5
const WEAK = 0.6
const STRONG = 0.85
const SHIFT = 5

export function skillStats(attempts: Attempt[], now = Date.now()): SkillStat[] {
  const week = attempts.filter((a) => a.at > now - 7 * 864e5 && !a.noisy)
  return (Object.keys(SKILL_MODES) as Skill[]).map((skill) => {
    const list = week.filter((a) => SKILL_MODES[skill].includes(a.mode))
    const clean = list.filter((a) => misses(a) === 0).length
    return { skill, rate: list.length ? clean / list.length : 1, n: list.length }
  })
}

export interface Adjustment {
  /** Bloque que gana minutos y por qué. */
  to: string
  from: string
  minutes: number
  stat: SkillStat
}

/**
 * Si una habilidad va floja (menos del 60 % limpio), su bloque gana 5 minutos,
 * que salen del bloque más fuerte, de gramática o de "Escuchar o leer" (nunca del repaso).
 */
export function adaptPlan(base: Record<string, number>, stats: SkillStat[]): { minutes: Record<string, number>; adjustment: Adjustment | null } {
  const minutes = { ...base }
  const judged = stats.filter((s) => s.n >= MIN_ATTEMPTS)
  const weakest = [...judged].sort((a, b) => a.rate - b.rate)[0]
  if (!weakest || weakest.rate >= WEAK) return { minutes, adjustment: null }
  const to = SKILL_BLOCK[weakest.skill]
  // El repaso espaciado nunca cede minutos: es lo que más rinde.
  const donors = judged.filter((s) => s.rate >= STRONG && SKILL_BLOCK[s.skill] !== to && SKILL_BLOCK[s.skill] !== 'review')
  const strongest = donors.sort((a, b) => b.rate - a.rate)[0]
  const grammarWeak = judged.some((s) => s.skill === 'grammar' && s.rate < WEAK)
  let from = strongest ? SKILL_BLOCK[strongest.skill] : to !== 'grammar' && !grammarWeak ? 'grammar' : 'input'
  if ((minutes[from] ?? 0) - SHIFT < 5) from = 'input'
  if ((minutes[from] ?? 0) - SHIFT < 5 || from === to) return { minutes, adjustment: null }
  minutes[to] += SHIFT
  minutes[from] -= SHIFT
  return { minutes, adjustment: { to, from, minutes: SHIFT, stat: weakest } }
}

/** Nivel del dictado recomendado según los últimos dictados (fallos por frase). */
export function recommendedDictation(attempts: Attempt[]): 'inicio' | 'A1' | 'A2' | 'B1' {
  const last = attempts.filter((a) => a.mode === 'dictation').sort((a, b) => b.at - a.at).slice(0, 8)
  if (last.length < 3) return 'inicio'
  const avg = last.reduce((n, a) => n + misses(a), 0) / last.length
  if (avg > 4) return 'inicio'
  if (avg > 1.5) return 'A1'
  return avg > 0.5 ? 'A2' : 'B1'
}

/**
 * Detecta en lo que escribes (diario y conversaciones) errores que tienen lección propia.
 * Devuelve el id de la lección recomendada o null.
 */
export function lessonFromMistakes(texts: string[]): string | null {
  const text = texts.join('\n').toLowerCase()
  // "I'm worked", "im not push", "i'm need": I'm delante de un verbo que no va con to be.
  const imVerb = /\bi'?m (?:not )?(?:\w+ed|need|push|go|want|know|have|like|work|fix|do|use|make|think|see)\b/g
  if ((text.match(imVerb) ?? []).length >= 2) return 'i-vs-im'
  return null
}
