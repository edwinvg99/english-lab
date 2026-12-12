import { describe, expect, it } from 'vitest'
import { APOSTROPHE_FIX_AT, isNoisyLegacy, misses } from './migrations'

const at = APOSTROPHE_FIX_AT - 1000
const att = (itemId: string, errors: number, hints = 0, when = at) => ({ itemId, mode: 'es-en' as const, errors, hints, ms: 1, at: when })

describe('intentos con ruido', () => {
  it('marca los viejos con apóstrofo o con más fallos que letras', () => {
    expect(isNoisyLegacy(att('i-m-working-on-it', 2), "I'm working on it")).toBe(true)
    expect(isNoisyLegacy(att('have', 15), 'have')).toBe(true)
    expect(isNoisyLegacy(att('upload', 4), 'upload')).toBe(false)
  })
  it('no toca los nuevos, el dictado ni los limpios', () => {
    expect(isNoisyLegacy(att('have', 15, 0, APOSTROPHE_FIX_AT + 1), 'have')).toBe(false)
    expect(isNoisyLegacy(att('s:x', 60), 'I work.')).toBe(false)
    expect(isNoisyLegacy(att('have', 0), 'have')).toBe(false)
  })
  it('los intentos con ruido no suman', () => {
    expect(misses({ ...att('have', 15, 2), noisy: true })).toBe(0)
    expect(misses(att('have', 1, 2), 2)).toBe(5)
  })
})
