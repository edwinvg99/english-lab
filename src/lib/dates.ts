/** Clave del día local en formato AAAA-MM-DD. */
export function dayKey(d: Date | number = new Date()): string {
  const date = typeof d === 'number' ? new Date(d) : d
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function startOfDay(d: Date | number = new Date()): number {
  const date = new Date(typeof d === 'number' ? d : d.getTime())
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + n))
}

/** Días seguidos con actividad terminando hoy (o ayer, si hoy aún no hay). */
export function streak(activeDays: Set<string>, today = dayKey()): number {
  let cursor = activeDays.has(today) ? today : addDays(today, -1)
  let n = 0
  while (activeDays.has(cursor)) {
    n++
    cursor = addDays(cursor, -1)
  }
  return n
}

export function formatMinutes(seconds: number): string {
  const m = Math.round(seconds / 60)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} h ${r} min` : `${h} h`
}
