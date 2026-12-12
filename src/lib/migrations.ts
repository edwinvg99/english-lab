import { db } from './db'
import type { Attempt } from './types'

/**
 * Hasta la v0.7.1 el apóstrofo y el punto final contaban como casillas y no
 * se podían escribir: esos intentos acumularon errores y pistas que no eran
 * desconocimiento. Momento en que se publicó el arreglo.
 */
export const APOSTROPHE_FIX_AT = 1_797_025_400_000

/** ¿Es un intento de antes del arreglo cuyos errores no reflejan lo que sabías? */
export function isNoisyLegacy(a: Attempt, answer: string | undefined): boolean {
  if (a.at >= APOSTROPHE_FIX_AT || !answer || a.itemId.startsWith('s:') || a.itemId.startsWith('g:')) return false
  const misses = a.errors + a.hints
  if (misses === 0) return false
  return /['’.]/.test(answer) || misses >= answer.length
}

const KEY = 'migration:noisy-legacy'

/** Marca una sola vez los intentos viejos con ruido para que no cuenten en las estadísticas. */
export async function runMigrations(): Promise<void> {
  if (await db.kv.get(KEY)) return
  const old = await db.attempts.where('at').below(APOSTROPHE_FIX_AT).toArray()
  const items = new Map((await db.items.bulkGet([...new Set(old.map((a) => a.itemId))])).filter(Boolean).map((i) => [i!.id, i!.en]))
  const noisy = old.filter((a) => isNoisyLegacy(a, items.get(a.itemId)))
  await db.transaction('rw', db.attempts, db.kv, async () => {
    for (const a of noisy) await db.attempts.update(a.id!, { noisy: true })
    await db.kv.put({ key: KEY, value: noisy.length })
  })
}

/** Errores que cuentan para las estadísticas (los intentos con ruido no cuentan). */
export function misses(a: Attempt, hintWeight = 1): number {
  return a.noisy ? 0 : a.errors + a.hints * hintWeight
}
