import { describe, expect, it } from 'vitest'
import { Rating } from 'ts-fsrs'
import { gradeTyping } from './grading'

describe('calificación automática', () => {
  it('perfecto y rápido es Fácil', () => {
    expect(gradeTyping({ length: 5, errors: 0, hints: 0, ms: 2000 })).toBe(Rating.Easy)
  })
  it('perfecto y lento es Bien', () => {
    expect(gradeTyping({ length: 5, errors: 0, hints: 0, ms: 20000 })).toBe(Rating.Good)
  })
  it('un error es Difícil', () => {
    expect(gradeTyping({ length: 8, errors: 1, hints: 0, ms: 3000 })).toBe(Rating.Hard)
  })
  it('muchos errores es Otra vez', () => {
    expect(gradeTyping({ length: 5, errors: 4, hints: 0, ms: 3000 })).toBe(Rating.Again)
  })
  it('muchas pistas es Otra vez', () => {
    expect(gradeTyping({ length: 6, errors: 0, hints: 2, ms: 3000 })).toBe(Rating.Again)
  })
})
