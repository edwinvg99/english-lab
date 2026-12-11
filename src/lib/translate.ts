import { aiConfigured, chat, parseJson } from './ai'
import { db } from './db'
import { baseForms, indexItems, lookup } from './reading'
import { fold } from './text'
import type { Item } from './types'

export interface WordTranslation {
  /** Forma base con la que se encontró ("works" → "work"). */
  base: string
  es: string
  source: 'mazo' | 'glosario' | 'diccionario' | 'ia'
  item?: Item
}

let indexCache: { at: number; index: Map<string, Item> } | null = null

/** Índice del mazo, cargado una vez y reutilizado unos segundos para no leerlo en cada palabra. */
async function deckIndex(): Promise<Map<string, Item>> {
  if (!indexCache || Date.now() - indexCache.at > 30_000) {
    indexCache = { at: Date.now(), index: indexItems(await db.items.toArray()) }
  }
  return indexCache.index
}

let dictionary: Promise<Record<string, string>> | null = null

/**
 * Diccionario inglés → español sin conexión (unas 26 000 palabras), cargado una sola vez al primer uso.
 * Fuente: Wiktionary vía doozan/spanish_data (CC BY 4.0). Se genera con scripts/build-dictionary.py.
 */
function offlineDictionary(): Promise<Record<string, string>> {
  dictionary ??= fetch(`${import.meta.env.BASE_URL}dict-en-es.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => {
      dictionary = null
      return {}
    })
  return dictionary
}

/** Busca en el diccionario sin conexión probando formas base ("running" → "run"). */
export function lookupDictionary(dict: Record<string, string>, key: string): { base: string; es: string } | null {
  for (const form of key.includes(' ') ? [key] : baseForms(key)) if (dict[form]) return { base: form, es: dict[form] }
  return null
}

const TRANSLATE_SYSTEM = [
  'You translate single English words or short expressions into Spanish for a Spanish-speaking learner.',
  'You receive the word and the sentence where it appears. Translate it with the meaning it has in that sentence.',
  'Return JSON: {"base": string, "es": string}.',
  '- "base": the dictionary form in English (e.g. "running" → "run", "children" → "child"). Keep phrasal verbs together if relevant.',
  '- "es": a short Spanish translation (1 to 4 words), the most natural one for that context.',
].join('\n')

const inFlight = new Map<string, Promise<WordTranslation | null>>()

/**
 * Traduce una palabra, de lo más rápido a lo más costoso:
 * glosario del texto y mazo → diccionario sin conexión → traducciones guardadas → IA (solo si allowAi).
 */
export async function translateWord(
  word: string,
  sentence: string,
  glossary: Record<string, string> = {},
  /** false = solo mazo, glosario y traducciones guardadas: no gasta peticiones de la IA. */
  allowAi = true,
): Promise<WordTranslation | null> {
  const key = fold(word).replace(/^[^a-z]+|[^a-z]+$/g, '')
  if (!key) return null

  const found = lookup(key, glossary, await deckIndex())
  if (found) return { base: found.key, es: found.es, source: found.item && !glossary[found.key] ? 'mazo' : 'glosario', item: found.item }

  const offline = lookupDictionary(await offlineDictionary(), key)
  if (offline) return { ...offline, source: 'diccionario' }

  const cached = await db.kv.get(`tr:${key}`)
  if (cached) return { ...(cached.value as { base: string; es: string }), source: 'ia' }
  if (!allowAi || !(await aiConfigured())) return null

  if (!inFlight.has(key)) {
    const job = chat(TRANSLATE_SYSTEM, [{ role: 'user', text: `Word: ${word}\nSentence: ${sentence}` }], { json: true, temperature: 0 })
      .then((text) => {
        const raw = parseJson<{ base?: string; es?: string }>(text)
        if (!raw.es) return null
        const value = { base: String(raw.base || key).toLowerCase(), es: String(raw.es) }
        void db.kv.put({ key: `tr:${key}`, value })
        return { ...value, source: 'ia' as const }
      })
      .catch(() => null)
      .finally(() => inFlight.delete(key))
    inFlight.set(key, job)
  }
  return inFlight.get(key)!
}

/** La IA puede traducir palabras nuevas (hay backend configurado). */
export { aiConfigured as canTranslateWithAi }
