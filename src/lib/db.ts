import Dexie, { type EntityTable } from 'dexie'
import type {
  ActivityLog,
  Attempt,
  Conversation,
  GrammarCard,
  Item,
  JournalEntry,
  LevelTest,
  ReadingProgress,
  Settings,
  SrsCard,
} from './types'
import { DEFAULT_SETTINGS } from './types'

interface KV {
  key: string
  value: unknown
}

/**
 * Base de datos local (IndexedDB). Todo el progreso vive en el navegador.
 * Para cambiar el esquema, agrega una nueva `version(n)` sin borrar las anteriores.
 */
export class EnglishLabDB extends Dexie {
  items!: EntityTable<Item, 'id'>
  cards!: EntityTable<SrsCard, 'itemId'>
  attempts!: EntityTable<Attempt, 'id'>
  activity!: EntityTable<ActivityLog, 'id'>
  kv!: EntityTable<KV, 'key'>
  grammar!: EntityTable<GrammarCard, 'lessonId'>
  journal!: EntityTable<JournalEntry, 'id'>
  conversations!: EntityTable<Conversation, 'id'>
  levelTests!: EntityTable<LevelTest, 'id'>
  reading!: EntityTable<ReadingProgress, 'textId'>

  constructor() {
    super('english-lab')
    this.version(1).stores({
      items: 'id, level, rank, source, *tags',
      cards: 'itemId, due, state',
      attempts: '++id, itemId, mode, at',
      activity: '++id, day, kind',
      kv: 'key',
    })
    // v2: gramática, diario, conversaciones, pruebas de nivel y lecturas.
    this.version(2).stores({
      grammar: 'lessonId, due',
      journal: '++id, at, day',
      conversations: '++id, at',
      levelTests: '++id, at',
      reading: 'textId, readAt',
    })
  }
}

export const db = new EnglishLabDB()

export async function getSettings(): Promise<Settings> {
  const row = await db.kv.get('settings')
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) }
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const current = await getSettings()
  await db.kv.put({ key: 'settings', value: { ...current, ...patch } })
}
