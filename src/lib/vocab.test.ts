import { describe, expect, it } from 'vitest'
import { buildSeedItems } from '../data/vocab'
import { SENTENCES } from '../data/sentences'

describe('banco de vocabulario', () => {
  const items = buildSeedItems()
  it('no tiene ids repetidos', () => {
    const ids = items.map((i) => i.id)
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
    expect(dupes).toEqual([])
  })
  it('no tiene ranks repetidos', () => {
    expect(new Set(items.map((i) => i.rank)).size).toBe(items.length)
  })
  it('cada ítem tiene inglés y español', () => {
    for (const i of items) {
      expect(i.en.length).toBeGreaterThan(0)
      expect(i.es.length).toBeGreaterThan(0)
    }
  })
  it('las frases de dictado no se repiten', () => {
    expect(new Set(SENTENCES.map((s) => s.id)).size).toBe(SENTENCES.length)
  })
})
