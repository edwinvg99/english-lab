import { describe, expect, it } from 'vitest'
import { PSEUDO_WORDS, VOCAB_BANDS } from '../data/levelTest'
import { composite, estimateVocab, levelFrom, MAX_VOCAB, type VocabAnswer } from './level'

function answers(knownBands: number, pseudoYes = 0): VocabAnswer[] {
  const out: VocabAnswer[] = []
  VOCAB_BANDS.forEach((b, i) => b.words.forEach((word) => out.push({ word, band: i, yes: i < knownBands })))
  PSEUDO_WORDS.forEach((word, i) => out.push({ word, band: null, yes: i < pseudoYes }))
  return out
}

describe('estimateVocab', () => {
  it('suma el ancho de las bandas conocidas', () => {
    expect(estimateVocab(answers(0)).size).toBe(0)
    expect(estimateVocab(answers(2)).size).toBe(2000)
    expect(estimateVocab(answers(5)).size).toBe(MAX_VOCAB)
  })
  it('penaliza decir que sí a palabras inventadas', () => {
    expect(estimateVocab(answers(5, 5)).size).toBeLessThan(MAX_VOCAB)
    expect(estimateVocab(answers(5, 10)).size).toBe(0)
  })
})

describe('nivel', () => {
  it('mapea el puntaje global', () => {
    expect(levelFrom(0)).toBe('A1')
    expect(levelFrom(0.5)).toBe('B1')
    expect(levelFrom(0.95)).toBe('C1')
  })
  it('reparte el peso si no hubo escucha', () => {
    expect(composite({ vocabulary: 0.6, grammar: 0.8, listening: null })).toBeCloseTo(0.7)
    expect(composite({ vocabulary: 1, grammar: 1, listening: 0 })).toBeCloseTo(0.8)
  })
})
