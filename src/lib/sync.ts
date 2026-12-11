import Dexie from 'dexie'
import { buildSnapshot, isSnapshot, restoreSnapshot } from './backup'
import { getSettings } from './db'

/**
 * Sincronización con la nube: sube una copia del progreso al worker propio
 * (Cloudflare Workers KV, gratis). Usa la misma URL y token de la IA.
 * Guarda la última copia y una por día, para poder ver la evolución.
 */

const LAST = 'english-lab:sync:last'
/** Espera tras el último cambio antes de subir. */
const DEBOUNCE = 45_000
/** Como mucho una subida cada 5 minutos (KV gratis permite 1000 escrituras al día). */
const MIN_GAP = 5 * 60_000

export type SyncStatus = { at: number | null; error: string | null; busy: boolean }
let status: SyncStatus = { at: Number(localStorage.getItem(LAST)) || null, error: null, busy: false }
const listeners = new Set<(s: SyncStatus) => void>()

function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch }
  listeners.forEach((l) => l(status))
}

export function syncStatus() {
  return status
}
export function onSyncStatus(l: (s: SyncStatus) => void) {
  listeners.add(l)
  return () => void listeners.delete(l)
}

async function endpoint() {
  const s = await getSettings()
  if (!s.aiEndpoint || !s.aiToken) return null
  return { url: `${s.aiEndpoint.replace(/\/+$/, '')}/sync`, token: s.aiToken, auto: s.cloudSync }
}

/** Sube la copia ahora. Devuelve false si no hay conexión configurada. */
export async function syncNow(): Promise<boolean> {
  const ep = await endpoint()
  if (!ep) return false
  setStatus({ busy: true })
  try {
    const res = await fetch(ep.url, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-app-token': ep.token },
      body: JSON.stringify(await buildSnapshot()),
    })
    if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Error ${res.status}`)
    const at = Date.now()
    localStorage.setItem(LAST, String(at))
    dirty = false
    setStatus({ at, error: null, busy: false })
    return true
  } catch (e) {
    setStatus({ error: e instanceof Error ? e.message : 'Sin conexión', busy: false })
    return false
  }
}

/** Trae la última copia de la nube y reemplaza el progreso local. */
export async function restoreFromCloud(): Promise<{ at: number | null }> {
  const ep = await endpoint()
  if (!ep) throw new Error('Configura la conexión en Ajustes → IA.')
  const res = await fetch(ep.url, { headers: { 'x-app-token': ep.token } })
  if (res.status === 404) throw new Error('Todavía no hay copia en la nube.')
  if (!res.ok) throw new Error(`Error ${res.status}`)
  const data: unknown = await res.json()
  if (!isSnapshot(data)) throw new Error('La copia de la nube no tiene un formato válido.')
  await restoreSnapshot(data)
  return { at: Number(res.headers.get('x-sync-at')) || null }
}

let dirty = false
let timer: ReturnType<typeof setTimeout> | undefined

function schedule() {
  clearTimeout(timer)
  const since = Date.now() - (status.at ?? 0)
  timer = setTimeout(() => void autoSync(), Math.max(DEBOUNCE, MIN_GAP - since))
}

async function autoSync() {
  const ep = await endpoint()
  if (!ep?.auto || !dirty || !navigator.onLine) return
  await syncNow()
}

/** Vigila los cambios en la base local y sube copias en segundo plano. */
export function startAutoSync() {
  Dexie.on('storagemutated', () => {
    dirty = true
    schedule()
  })
  // Al cerrar o cambiar de pestaña, sube lo pendiente si ya pasó el intervalo mínimo.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && dirty && Date.now() - (status.at ?? 0) > 60_000) void autoSync()
  })
  window.addEventListener('online', () => dirty && schedule())
}
