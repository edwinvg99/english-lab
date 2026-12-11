import { describe, expect, it } from 'vitest'
import { contract, expand, variants } from './contractions'

describe('contracciones', () => {
  it('expande', () => {
    expect(expand("She doesn't work")).toBe('She does not work')
    expect(expand("I'm ready")).toBe('I am ready')
    expect(expand("It’s fine")).toBe('It is fine')
  })
  it('contrae', () => {
    expect(contract('We have not finished')).toBe("We haven't finished")
    expect(contract('I am here')).toBe("I'm here")
  })
  it('da variantes sin repetir', () => {
    expect(variants("They didn't call")).toEqual(["They didn't call", 'They did not call'])
    expect(variants('Hello')).toEqual(['Hello'])
  })
  it('no toca palabras que solo se parecen', () => {
    expect(expand('Its value is wrong')).toBe('Its value is wrong')
  })
})
