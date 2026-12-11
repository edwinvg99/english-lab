import { describe, expect, it } from 'vitest'
import { Rating } from 'ts-fsrs'
import { LESSONS } from '../data/grammar'
import { exerciseAnswers, gradeLesson, scrambled } from './grammar'

describe('gramática', () => {
  it('ids únicos y lecciones con ejercicios', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    for (const l of LESSONS) expect(l.exercises.length).toBeGreaterThanOrEqual(6)
  })
  it('los huecos de "fill" son exactamente uno', () => {
    for (const l of LESSONS)
      for (const ex of l.exercises) if (ex.t === 'fill') expect(ex.text.split('___').length - 1, ex.text).toBe(1)
  })
  it('acepta contracciones en ambas direcciones', () => {
    const answers = exerciseAnswers({ t: 'transform', from: '', instr: '', to: "The app doesn't work offline." })
    expect(answers).toContain('The app does not work offline.')
  })
  it('desordena sin puntuación', () => {
    const w = scrambled('Are you sharing your screen?')
    expect(w.sort()).toEqual(['Are', 'screen', 'sharing', 'you', 'your'])
  })
  it('califica por puntaje', () => {
    expect(gradeLesson(1)).toBe(Rating.Easy)
    expect(gradeLesson(0.85)).toBe(Rating.Good)
    expect(gradeLesson(0.3)).toBe(Rating.Again)
  })
})
