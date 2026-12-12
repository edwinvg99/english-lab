import { describe, expect, it } from 'vitest'
import { adjacentKeys, looksLikeTypo } from './keyboard'
import { canMarkTypo, createTyping, markTypo, press, realErrors, typoCount } from './typing'

const type = (answer: string, keys: string) => Array.from(keys).reduce((s, k) => press(s, k, 1), createTyping(answer))

describe('teclado', () => {
  it('reconoce teclas vecinas', () => {
    expect(adjacentKeys('a', 's')).toBe(true)
    expect(adjacentKeys('a', 'q')).toBe(true)
    expect(adjacentKeys('a', 'z')).toBe(true)
    expect(adjacentKeys('a', 'l')).toBe(false)
    expect(adjacentKeys('h', 'h')).toBe(false)
  })
  it('detecta errores de dedo', () => {
    expect(looksLikeTypo('s', 'have', 1)).toBe(true) // hsve
    expect(looksLikeTypo('v', 'have', 1)).toBe(true) // hvae
    expect(looksLikeTypo('h', 'have', 1)).toBe(true) // hhave
    expect(looksLikeTypo('o', 'have', 1)).toBe(false) // hove: vocal equivocada
  })
})

describe('errores de tecleo en el motor', () => {
  it('no cuenta un dedazo corregido como error real', () => {
    const s = type('have', 'hsave')
    expect(s.errors).toBe(1)
    expect(typoCount(s)).toBe(1)
    expect(realErrors(s)).toBe(0)
  })
  it('sí cuenta un error de conocimiento', () => {
    const s = type('have', 'hoave')
    expect(realErrors(s)).toBe(1)
    expect(canMarkTypo(s)).toBe(true)
    expect(realErrors(markTypo(s))).toBe(0)
  })
  it('dos errores en la misma letra no son tecleo', () => {
    const s = type('have', 'hsdave')
    expect(realErrors(s)).toBe(2)
  })
})

describe('pista automática', () => {
  it('muestra la letra tras 3 fallos en la misma posición', () => {
    const s = type('have', 'hzzz')
    expect(s.typed).toBe('ha')
    expect(s.hints).toBe(1)
    expect(s.errors).toBe(3)
    expect(realErrors(s)).toBe(3)
  })
})
