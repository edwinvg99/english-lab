import { describe, expect, it } from 'vitest'
import { TEXTS } from '../data/reading'
import { baseForms, indexItems, lookup, segment, sentenceAt } from './reading'
import type { Item } from './types'

const item = (en: string, es: string): Item => ({
  id: en, en, es, kind: 'word', level: 'A1', tags: [], rank: 0, source: 'seed', createdAt: 0,
})

describe('segment', () => {
  it('reconstruye el párrafo y marca palabras', () => {
    const p = 'Hello, world! It’s fine.'
    const segs = segment(p)
    expect(segs.map((s) => s.text).join('')).toBe(p)
    expect(segs.filter((s) => s.key).map((s) => s.key)).toEqual(['hello', 'world', "it's", 'fine'])
  })
  it('agrupa expresiones del glosario', () => {
    const segs = segment('It answers as soon as possible.', ['as soon as'])
    expect(segs.filter((s) => s.key).map((s) => s.key)).toEqual(['it', 'answers', 'as soon as', 'possible'])
  })
  it('no agrupa a través de puntuación', () => {
    const segs = segment('It is even. If not, fine.', ['even if', 'if not'])
    expect(segs.filter((s) => s.key).map((s) => s.key)).toEqual(['it', 'is', 'even', 'if not', 'fine'])
  })
})

describe('baseForms', () => {
  it('encuentra formas base', () => {
    expect(baseForms('stopped')).toContain('stop')
    expect(baseForms('tries')).toContain('try')
    expect(baseForms('making')).toContain('make')
    expect(baseForms('running')).toContain('run')
    expect(baseForms('tasks')).toContain('task')
  })
})

describe('lookup', () => {
  const index = indexItems([item('to work', 'trabajar'), item('make', 'hacer')])
  it('usa primero el glosario y luego el mazo', () => {
    expect(lookup('tasks', { tasks: 'tareas' }, index)?.es).toBe('tareas')
    expect(lookup('working', {}, index)?.es).toBe('trabajar')
    expect(lookup('makes', {}, index)?.item?.en).toBe('make')
    expect(lookup('zzz', {}, index)).toBeUndefined()
  })
})

describe('sentenceAt', () => {
  it('devuelve la oración de una posición', () => {
    const p = 'First one. Second one? Third.'
    expect(sentenceAt(p, p.indexOf('Second'))).toBe('Second one?')
    expect(sentenceAt(p, 0)).toBe('First one.')
  })
})

describe('textos de lectura', () => {
  it('tienen ids únicos y preguntas válidas', () => {
    expect(new Set(TEXTS.map((t) => t.id)).size).toBe(TEXTS.length)
    for (const t of TEXTS) {
      expect(t.questions.length).toBeGreaterThanOrEqual(3)
      for (const q of t.questions) expect(q.answer).toBeLessThan(q.options.length)
    }
  })
  it('cada frase del glosario aparece en su texto', () => {
    for (const t of TEXTS) {
      const body = t.paragraphs.join(' ').toLowerCase()
      for (const k of Object.keys(t.glossary)) expect(body, `${t.id}: ${k}`).toContain(k)
    }
  })
})

describe('diccionario sin conexión', () => {
  it('encuentra la forma base', async () => {
    const { lookupDictionary } = await import('./translate')
    const dict = { run: 'correr', child: 'niño', 'as soon as': 'tan pronto como' }
    expect(lookupDictionary(dict, 'running')).toEqual({ base: 'run', es: 'correr' })
    expect(lookupDictionary(dict, 'as soon as')?.es).toBe('tan pronto como')
    expect(lookupDictionary(dict, 'zzz')).toBeNull()
  })
})
