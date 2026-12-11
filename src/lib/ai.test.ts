import { describe, expect, it } from 'vitest'
import { cleanCorrections, parseJson } from './ai'

describe('parseJson', () => {
  it('lee JSON aunque venga envuelto', () => {
    expect(parseJson<{ a: number }>('```json\n{"a": 1}\n```').a).toBe(1)
    expect(() => parseJson('sin json')).toThrow()
  })
})

describe('cleanCorrections', () => {
  it('descarta entradas vacías o sin cambios', () => {
    const out = cleanCorrections([
      { original: 'I am agree', corrected: 'I agree', explanation: 'agree es verbo', es: 'Estoy de acuerdo' },
      { original: 'Same', corrected: 'Same', explanation: '' },
      null,
      { original: '', corrected: 'x' },
    ])
    expect(out).toHaveLength(1)
    expect(out[0].es).toBe('Estoy de acuerdo')
    expect(cleanCorrections('nope')).toEqual([])
  })
})
