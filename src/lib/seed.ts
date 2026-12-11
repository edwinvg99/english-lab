import { buildSeedItems, SEED_VERSION } from '../data/vocab'
import { db } from './db'

/** Agrega el vocabulario inicial sin tocar lo que el usuario ya tiene. */
export async function ensureSeed(): Promise<void> {
  const row = await db.kv.get('seedVersion')
  if ((row?.value as number | undefined) === SEED_VERSION) return
  const items = buildSeedItems(Date.now())
  const existing = new Set((await db.items.toCollection().primaryKeys()) as string[])
  await db.transaction('rw', db.items, db.kv, async () => {
    await db.items.bulkPut(items.filter((i) => !existing.has(i.id)))
    await db.kv.put({ key: 'seedVersion', value: SEED_VERSION })
  })
}
