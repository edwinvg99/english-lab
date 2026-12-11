import { REVIEW_SYSTEM } from './prompts'
import { getSettings } from './db'
import { slug } from './text'
import { db } from './db'
import type { Correction, Level } from './types'

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}

export class AiError extends Error {}

/** La IA está disponible si hay un backend configurado en Ajustes. */
export async function aiConfigured(): Promise<boolean> {
  const s = await getSettings()
  return Boolean(s.aiEndpoint && s.aiToken)
}

/** Llama al backend propio (worker/). La clave del proveedor nunca pasa por el navegador. */
export async function chat(
  system: string,
  messages: ChatMessage[],
  opts: { json?: boolean; temperature?: number; signal?: AbortSignal } = {},
): Promise<string> {
  const { aiEndpoint, aiToken } = await getSettings()
  if (!aiEndpoint || !aiToken) throw new AiError('Configura la IA en Ajustes para usar esta función.')
  let res: Response
  try {
    res = await fetch(`${aiEndpoint.replace(/\/+$/, '')}/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-app-token': aiToken },
      body: JSON.stringify({ system, messages, json: opts.json, temperature: opts.temperature }),
      signal: opts.signal,
    })
  } catch {
    throw new AiError('No hay conexión con el backend de IA. Revisa la URL en Ajustes o tu internet.')
  }
  const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string }
  if (!res.ok || !data.text) throw new AiError(data.error ?? `El backend respondió ${res.status}.`)
  return data.text
}

/** Extrae el primer objeto JSON de una respuesta (tolera bloques ```json). */
export function parseJson<T>(text: string): T {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end < start) throw new AiError('La IA no devolvió el formato esperado. Intenta de nuevo.')
  try {
    return JSON.parse(text.slice(start, end + 1)) as T
  } catch {
    throw new AiError('La IA no devolvió el formato esperado. Intenta de nuevo.')
  }
}

/** Normaliza la lista de correcciones que devuelve la IA. */
export function cleanCorrections(raw: unknown): Correction[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
    .map((c) => ({
      original: String(c.original ?? '').trim(),
      corrected: String(c.corrected ?? '').trim(),
      explanation: String(c.explanation ?? '').trim(),
      es: c.es ? String(c.es).trim() : undefined,
    }))
    .filter((c) => c.original && c.corrected && c.original !== c.corrected)
}

/** Guarda una frase corregida como tarjeta del mazo, para aprenderla pronto. */
export async function addCorrectionToDeck(c: Correction, level: Level = 'B1'): Promise<void> {
  const first = await db.items.orderBy('rank').first()
  await db.items.put({
    id: `err-${slug(c.corrected).slice(0, 60)}`,
    en: c.corrected.replace(/[.!?]+$/, ''),
    es: c.es || c.explanation,
    example: c.corrected,
    exampleEs: c.explanation,
    kind: 'chunk',
    level,
    tags: ['error'],
    rank: (first?.rank ?? 0) - 1,
    source: 'error',
    createdAt: Date.now(),
  })
}

/** Nivel para ajustar la IA: el de la última prueba, o B1 por defecto. */
export async function userLevel(): Promise<string> {
  return (await db.levelTests.orderBy('at').last())?.level ?? 'B1'
}

/** Pide a la IA la revisión de una conversación (solo los mensajes del usuario). */
export async function reviewConversation(
  messages: ChatMessage[],
): Promise<{ summary: string; strengths: string; mistakes: Correction[] }> {
  const transcript = messages.map((m) => `${m.role === 'user' ? 'USER' : 'PARTNER'}: ${m.text}`).join('\n')
  const raw = parseJson<{ summary?: string; strengths?: string; mistakes?: unknown }>(
    await chat(REVIEW_SYSTEM, [{ role: 'user', text: transcript }], { json: true, temperature: 0.2 }),
  )
  return { summary: String(raw.summary ?? ''), strengths: String(raw.strengths ?? ''), mistakes: cleanCorrections(raw.mistakes) }
}
