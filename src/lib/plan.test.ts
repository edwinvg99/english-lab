import { describe, expect, it } from 'vitest'
import { adaptPlan, lessonFromMistakes, recommendedDictation, skillStats } from './plan'
import type { Attempt, PracticeMode } from './types'

const now = Date.now()
const att = (mode: PracticeMode, errors: number, n = 1): Attempt[] =>
  Array.from({ length: n }, (_, i) => ({ itemId: `x${i}`, mode, errors, hints: 0, ms: 1, at: now - 1000 }))
const BASE = { review: 10, grammar: 15, write: 10, input: 10, speak: 10, hand: 5 }

describe('plan adaptativo', () => {
  it('da 5 minutos a la escucha si va floja, quitándolos a lo más fuerte', () => {
    const attempts = [...att('listen', 3, 6), ...att('listen', 0, 2), ...att('grammar', 0, 10), ...att('es-en', 0, 3)]
    const { minutes, adjustment } = adaptPlan(BASE, skillStats(attempts, now))
    expect(adjustment?.to).toBe('write')
    expect(adjustment?.from).toBe('grammar')
    expect(minutes.write).toBe(15)
    expect(minutes.grammar).toBe(10)
    expect(Object.values(minutes).reduce((a, b) => a + b)).toBe(60)
  })
  it('nunca le quita minutos al repaso', () => {
    const attempts = [...att('listen', 3, 8), ...att('es-en', 0, 10)]
    const { minutes, adjustment } = adaptPlan(BASE, skillStats(attempts, now))
    expect(adjustment?.from).not.toBe('review')
    expect(minutes.review).toBe(10)
  })
  it('no cambia nada sin datos suficientes o si todo va bien', () => {
    expect(adaptPlan(BASE, skillStats(att('listen', 3, 3), now)).adjustment).toBeNull()
    expect(adaptPlan(BASE, skillStats(att('listen', 0, 10), now)).adjustment).toBeNull()
  })
  it('recomienda el dictado según los fallos', () => {
    expect(recommendedDictation([])).toBe('inicio')
    expect(recommendedDictation(att('dictation', 20, 3))).toBe('inicio')
    expect(recommendedDictation(att('dictation', 1, 4))).toBe('A2')
  })
  it('detecta la confusión entre I y I’m', () => {
    expect(lessonFromMistakes(['im worked in the tiket 500', "i'm not push code"])).toBe('i-vs-im')
    expect(lessonFromMistakes(["I'm working on it. I'm tired."])).toBeNull()
  })
})
