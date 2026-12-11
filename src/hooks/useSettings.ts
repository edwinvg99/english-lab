import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { DEFAULT_SETTINGS, type Settings } from '../lib/types'

/** Ajustes actuales; mientras cargan devuelve los valores por defecto. */
export function useSettings(): Settings {
  return useSettingsLoaded() ?? DEFAULT_SETTINGS
}

/** Ajustes, o undefined mientras se leen de la base de datos. */
export function useSettingsLoaded(): Settings | undefined {
  const row = useLiveQuery(async () => (await db.kv.get('settings')) ?? null, [])
  if (row === undefined) return undefined
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) }
}
