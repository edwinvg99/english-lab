import { describe, expect, it } from 'vitest'
import { accuracy, createTyping, currentAnswer, hint, isDone, press, PUNCTUATION, reveal } from './typing'

const type = (s: ReturnType<typeof createTyping>, text: string) =>
  Array.from(text).reduce((acc, k, i) => press(acc, k, 1000 + i), s)

describe('motor de escritura', () => {
  it('avanza con teclas correctas y termina', () => {
    const s = type(createTyping('cat'), 'cat')
    expect(s.typed).toBe('cat')
    expect(isDone(s)).toBe(true)
    expect(s.errors).toBe(0)
  })

  it('no avanza con una tecla incorrecta y cuenta el error', () => {
    const s = type(createTyping('cat'), 'cx')
    expect(s.typed).toBe('c')
    expect(s.errors).toBe(1)
    expect(s.missed).toEqual([1])
  })

  it('ignora mayúsculas, tildes y comillas tipográficas', () => {
    expect(isDone(type(createTyping('Árbol'), 'arbol'))).toBe(true)
    expect(isDone(type(createTyping('don’t'), 'dont'))).toBe(true)
    expect(type(createTyping('Árbol'), 'arbol').typed).toBe('Árbol')
  })

  it('acepta varias respuestas y sigue la compatible', () => {
    const s = type(createTyping(['coche', 'carro']), 'car')
    expect(currentAnswer(s)).toBe('carro')
    expect(isDone(type(s, 'ro'))).toBe(true)
  })

  it('las pistas escriben la siguiente letra y se cuentan', () => {
    const s = hint(type(createTyping('dog'), 'd'))
    expect(s.typed).toBe('do')
    expect(s.hints).toBe(1)
  })

  it('revelar completa la respuesta', () => {
    const s = reveal(createTyping('house'))
    expect(isDone(s)).toBe(true)
    expect(s.hints).toBe(5)
    expect(accuracy(s)).toBe(0)
  })

  it('ignora teclas especiales', () => {
    const s = press(createTyping('a'), 'Shift')
    expect(s).toEqual(createTyping('a'))
  })

  it('salta la puntuación automáticamente si se pide', () => {
    const s = type(createTyping('Hi, Ana.', { skip: PUNCTUATION }), 'hi ana')
    expect(s.typed).toBe('Hi, Ana.')
    expect(isDone(s)).toBe(true)
    expect(s.errors).toBe(0)
  })

  it('salta la puntuación inicial', () => {
    expect(createTyping('¿Qué?', { skip: PUNCTUATION }).typed).toBe('¿')
  })

  it('el apóstrofo y el guion se escriben solos', () => {
    const s = type(createTyping('I’m working on it'), 'im working on it')
    expect(isDone(s)).toBe(true)
    expect(s.errors).toBe(0)
    expect(isDone(type(createTyping('trade-off'), 'tradeoff'))).toBe(true)
  })

  it('teclear el apóstrofo de todos modos no es error', () => {
    const s = type(createTyping('I’m'), "i'm")
    expect(isDone(s)).toBe(true)
    expect(s.errors).toBe(0)
  })
})
