import { db, getSettings } from './db'

/** Formato de la copia: el mismo del archivo exportado y de la nube. */
export interface Snapshot {
  app: 'english-lab'
  version: 1
  exportedAt: string
  [table: string]: unknown
}

const TABLES = ['items', 'cards', 'attempts', 'activity', 'kv', 'grammar', 'journal', 'conversations', 'levelTests', 'reading'] as const

/** Todo el progreso en un objeto. El token de la IA nunca sale del navegador. */
export async function buildSnapshot(): Promise<Snapshot> {
  const data: Snapshot = { app: 'english-lab', version: 1, exportedAt: new Date().toISOString() }
  for (const name of TABLES) data[name] = await db[name].toArray()
  data.kv = (data.kv as { key: string; value: unknown }[]).map((row) =>
    row.key === 'settings' ? { ...row, value: { ...(row.value as object), aiToken: '' } } : row,
  )
  return data
}

export function isSnapshot(data: unknown): data is Snapshot {
  return !!data && typeof data === 'object' && (data as { app?: unknown }).app === 'english-lab'
}

/** Las fechas viajan como texto en JSON: hay que volver a convertirlas. */
function reviveCard(c: Record<string, unknown>) {
  return { ...c, due: new Date(c.due as string), last_review: c.last_review ? new Date(c.last_review as string) : undefined }
}

/** Reemplaza el progreso local por el de la copia, conservando la conexión de este dispositivo. */
export async function restoreSnapshot(data: Snapshot): Promise<void> {
  const { aiEndpoint, aiToken } = await getSettings()
  const list = <T,>(name: string) => (Array.isArray(data[name]) ? (data[name] as T[]) : [])
  const kv = list<{ key: string; value: unknown }>('kv').map((row) =>
    row.key === 'settings' ? { ...row, value: { ...(row.value as object), aiEndpoint: aiEndpoint || (row.value as { aiEndpoint?: string }).aiEndpoint, aiToken } } : row,
  )
  const tables = TABLES.map((n) => db[n])
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((t) => t.clear()))
    await db.items.bulkPut(list('items'))
    await db.cards.bulkPut(list<Record<string, unknown>>('cards').map(reviveCard) as never[])
    await db.attempts.bulkPut(list('attempts'))
    await db.activity.bulkPut(list('activity'))
    await db.kv.bulkPut(kv as never[])
    await db.grammar.bulkPut(list<Record<string, unknown>>('grammar').map(reviveCard) as never[])
    await db.journal.bulkPut(list('journal'))
    await db.conversations.bulkPut(list('conversations'))
    await db.levelTests.bulkPut(list('levelTests'))
    await db.reading.bulkPut(list('reading'))
  })
}
