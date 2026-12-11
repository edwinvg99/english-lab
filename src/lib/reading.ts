import type { Item } from './types'
import { fold } from './text'

export interface Segment {
  text: string
  /** Clave para buscar la traducción; solo en palabras o expresiones tocables. */
  key?: string
  /** Posición del segmento en el párrafo, para ubicar la oración. */
  start: number
}

const WORD = /[A-Za-z][A-Za-z'’]*(?:-[A-Za-z]+)*/g

/**
 * Divide un párrafo en segmentos de texto y palabras tocables.
 * Las expresiones de varias palabras del glosario ("as soon as") se agrupan en un solo segmento.
 */
export function segment(paragraph: string, phrases: string[] = []): Segment[] {
  const multi = phrases.filter((p) => p.includes(' ')).map((p) => fold(p).split(' '))
  const maxLen = multi.reduce((m, p) => Math.max(m, p.length), 1)
  const matches = [...paragraph.matchAll(WORD)].map((m) => ({ text: m[0], start: m.index }))
  const out: Segment[] = []
  let cursor = 0
  for (let i = 0; i < matches.length; ) {
    let take = 1
    for (let n = Math.min(maxLen, matches.length - i); n > 1; n--) {
      const words = matches.slice(i, i + n).map((m) => fold(m.text))
      // Solo se agrupa si entre las palabras hay espacios, no puntuación.
      const end = matches[i + n - 1].start + matches[i + n - 1].text.length
      const raw = paragraph.slice(matches[i].start, end)
      if (/^[A-Za-z'’\- ]+$/.test(raw) && multi.some((p) => p.length === n && p.every((w, k) => w === words[k]))) {
        take = n
        break
      }
    }
    const first = matches[i]
    const last = matches[i + take - 1]
    const end = last.start + last.text.length
    if (first.start > cursor) out.push({ text: paragraph.slice(cursor, first.start), start: cursor })
    const text = paragraph.slice(first.start, end)
    out.push({ text, key: fold(text), start: first.start })
    cursor = end
    i += take
  }
  if (cursor < paragraph.length) out.push({ text: paragraph.slice(cursor), start: cursor })
  return out
}

/** Formas base probables de una palabra conjugada o en plural: "stopped" → "stop", "tries" → "try". */
export function baseForms(word: string): string[] {
  const w = fold(word)
  const out = [w]
  const add = (s: string) => s.length > 1 && !out.includes(s) && out.push(s)
  if (w.endsWith("'s")) add(w.slice(0, -2))
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y')
  if (w.endsWith('es')) add(w.slice(0, -2))
  if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1))
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y')
  if (w.endsWith('ed')) {
    const stem = w.slice(0, -2)
    add(stem)
    add(w.slice(0, -1))
    if (/(.)\1$/.test(stem)) add(stem.slice(0, -1))
  }
  if (w.endsWith('ing')) {
    const stem = w.slice(0, -3)
    add(stem)
    add(stem + 'e')
    if (/(.)\1$/.test(stem)) add(stem.slice(0, -1))
  }
  if (w.endsWith('er')) add(w.slice(0, -2))
  if (w.endsWith('ly')) add(w.slice(0, -2))
  return out
}

/** Índice de los ítems del mazo por su forma en inglés (sin "to " inicial). */
export function indexItems(items: Item[]): Map<string, Item> {
  const map = new Map<string, Item>()
  for (const item of items) {
    for (const form of [item.en, ...(item.enAlt ?? [])]) {
      const f = fold(form).trim()
      for (const k of [f, f.replace(/^to /, '')]) if (!map.has(k)) map.set(k, item)
    }
  }
  return map
}

export interface Lookup {
  /** Forma con la que se encontró (base). */
  key: string
  es: string
  item?: Item
}

/** Busca la traducción: primero el glosario del texto, luego el mazo, probando formas base. */
export function lookup(key: string, glossary: Record<string, string>, index: Map<string, Item>): Lookup | undefined {
  const forms = key.includes(' ') ? [key] : baseForms(key)
  const gloss = Object.fromEntries(Object.entries(glossary).map(([k, v]) => [fold(k), v]))
  for (const f of forms) if (gloss[f]) return { key: f, es: gloss[f], item: index.get(f) }
  for (const f of forms) {
    const item = index.get(f)
    if (item) return { key: f, es: item.es, item }
  }
  return undefined
}

/** Oración del párrafo que contiene la posición dada. */
export function sentenceAt(paragraph: string, pos: number): string {
  const parts = paragraph.split(/(?<=[.!?])\s+/)
  let offset = 0
  for (const p of parts) {
    const at = paragraph.indexOf(p, offset)
    if (pos >= at && pos < at + p.length) return p
    offset = at + p.length
  }
  return parts[parts.length - 1]
}
