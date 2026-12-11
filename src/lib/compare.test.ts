import { describe, expect, it } from 'vitest'
import { compareSpeech, tokens } from './compare'

describe('comparar lo dicho', () => {
  it('normaliza puntuación, contracciones y números', () => {
    expect(tokens("I'm working on 2 tasks.")).toEqual(['i', 'am', 'working', 'on', 'two', 'tasks'])
  })
  it('frase perfecta', () => {
    const r = compareSpeech('I fixed the bug yesterday.', 'i fixed the bug yesterday')
    expect(r.score).toBe(1)
  })
  it('marca las palabras que faltan', () => {
    const r = compareSpeech('The tests failed because of a typo.', 'the test failed because of typo')
    expect(r.words.filter((w) => !w.ok).map((w) => w.word)).toEqual(['tests', 'a'])
    expect(r.score).toBeCloseTo(5 / 7)
  })
  it('acepta la contracción dicha completa', () => {
    expect(compareSpeech("I'm not sure.", 'I am not sure').score).toBe(1)
  })
  it('nada reconocido es cero', () => {
    expect(compareSpeech('Hello there', '').score).toBe(0)
  })
})
