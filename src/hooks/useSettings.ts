import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { DEFAULT_SETTINGS, type Settings } from '../lib/types'

export function useSettings(): Settings {
  const row = useLiveQuery(() => db.kv.get('settings'), [])
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) }
}
