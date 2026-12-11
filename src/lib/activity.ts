import { db } from './db'
import { dayKey } from './dates'
import type { ActivityKind } from './types'

/** Suma segundos a una actividad del día de hoy. */
export async function logActivity(kind: ActivityKind, seconds: number, manual = false): Promise<void> {
  if (seconds <= 0) return
  await db.activity.add({ day: dayKey(), kind, seconds: Math.round(seconds), manual, at: Date.now() })
}

export const ACTIVITY_LABEL: Record<ActivityKind, string> = {
  review: 'Repaso',
  typing: 'Escritura',
  dictation: 'Dictado',
  listening: 'Escuchar',
  reading: 'Leer',
  speaking: 'Hablar',
  handwriting: 'Escribir a mano',
  grammar: 'Gramática',
}
