/**
 * Normaliza un carácter para comparar respuestas:
 * minúsculas, sin tildes y con comillas tipográficas convertidas a rectas.
 * Así "Árbol" acepta "arbol" y "don’t" acepta "don't".
 */
export function foldChar(c: string): string {
  return c
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
}

export function fold(s: string): string {
  return Array.from(s).map(foldChar).join('')
}

/** Quita espacios dobles y espacios al inicio y al final. */
export function tidy(s: string): string {
  return s.replace(/\s+/g, ' ').trim()
}

/** Identificador estable a partir de un texto en inglés. */
export function slug(s: string): string {
  return fold(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Divide una frase en palabras conservando la puntuación pegada a cada una. */
export function words(s: string): string[] {
  return tidy(s).split(' ').filter(Boolean)
}
