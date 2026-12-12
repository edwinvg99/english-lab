import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { PageHeader, Stat } from '../components/ui'
import { misses as countMisses } from '../lib/migrations'
import { db } from '../lib/db'
import { ACTIVITY_LABEL } from '../lib/activity'
import { addDays, dayKey, formatMinutes, streak } from '../lib/dates'
import { masteryOf } from '../lib/srs'
import type { ActivityKind } from '../lib/types'

const WEEKS = 20

/** Nivel de color (0–4) por minutos estudiados en el día. Un solo tono, de claro a intenso. */
function level(minutes: number): number {
  if (minutes <= 0) return 0
  if (minutes < 15) return 1
  if (minutes < 30) return 2
  if (minutes < 60) return 3
  return 4
}
const LEVEL_BG = ['bg-line/70', 'bg-accent/25', 'bg-accent/50', 'bg-accent/75', 'bg-accent']

export function Progress() {
  const today = dayKey()
  const activity = useLiveQuery(() => db.activity.toArray(), []) ?? []
  const cards = useLiveQuery(() => db.cards.toArray(), []) ?? []
  const attempts = useLiveQuery(() => db.attempts.where('at').above(Date.now() - 30 * 864e5).toArray(), []) ?? []
  const items = useLiveQuery(async () => new Map((await db.items.toArray()).map((i) => [i.id, i])), [])

  // Minutos por día.
  const perDay = new Map<string, number>()
  for (const a of activity) perDay.set(a.day, (perDay.get(a.day) ?? 0) + a.seconds / 60)
  const totalSeconds = activity.reduce((a, l) => a + l.seconds, 0)
  const days = new Set(perDay.keys())

  // Dominio del vocabulario.
  const mature = cards.filter((c) => masteryOf(c) === 'mature').length
  const young = cards.filter((c) => masteryOf(c) === 'young').length

  // Precisión de los últimos 7 días (intentos escritos sin errores ni pistas).
  const week = attempts.filter((a) => a.at > Date.now() - 7 * 864e5 && a.mode !== 'review-oral')
  const accuracy = week.length ? Math.round((week.filter((a) => countMisses(a) === 0).length / week.length) * 100) : null

  // Mapa de actividad: columnas = semanas (lunes a domingo).
  const end = new Date()
  const offset = (end.getDay() + 6) % 7 // días desde el lunes
  const start = addDays(today, -(offset + (WEEKS - 1) * 7))
  const grid = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)))

  // Últimos 14 días.
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))
  const max14 = Math.max(60, ...last14.map((d) => perDay.get(d) ?? 0))

  // Minutos por actividad (todo el tiempo).
  const byKind = new Map<ActivityKind, number>()
  for (const a of activity) byKind.set(a.kind, (byKind.get(a.kind) ?? 0) + a.seconds)
  const kinds = [...byKind.entries()].sort((a, b) => b[1] - a[1])

  // Palabras más difíciles (30 días).
  const misses = new Map<string, number>()
  for (const a of attempts) {
    if (a.itemId.startsWith('s:') || a.itemId.startsWith('g:')) continue
    const m = countMisses(a)
    if (m > 0) misses.set(a.itemId, (misses.get(a.itemId) ?? 0) + m)
  }
  const hardest = [...misses.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)

  const [hover, setHover] = useState<string | null>(null)

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Tu avance" title="Progreso" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Racha" value={streak(days, today)} hint="días seguidos" />
        <Stat label="Tiempo total" value={formatMinutes(totalSeconds)} hint={`${days.size} ${days.size === 1 ? 'día' : 'días'} con estudio`} />
        <Stat label="Vocabulario" value={cards.length} hint={`${mature} dominadas · ${young} en progreso`} />
        <Stat label="Precisión" value={accuracy === null ? '—' : `${accuracy}%`} hint="sin errores, últimos 7 días" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[auto_1fr]">
        <section className="panel p-5 sm:p-6">
          <div className="mb-5 flex items-baseline justify-between">
            <p className="eyebrow">Constancia · {WEEKS} semanas</p>
            <p className="h-4 font-mono text-xs tabular-nums text-muted">
              {hover ? `${hover} · ${Math.round(perDay.get(hover) ?? 0)} min` : ''}
            </p>
          </div>
          <div className="overflow-x-auto">
            <div className="inline-grid grid-flow-col gap-[3px]" style={{ gridTemplateRows: 'repeat(7, 1fr)' }} onMouseLeave={() => setHover(null)}>
              {grid.flat().map((d) => {
                const future = d > today
                const minutes = perDay.get(d) ?? 0
                return (
                  <div
                    key={d}
                    title={future ? undefined : `${d}: ${Math.round(minutes)} min`}
                    onMouseEnter={() => !future && setHover(d)}
                    className={`size-3.5 rounded-[4px] sm:size-4 ${future ? 'bg-transparent' : LEVEL_BG[level(minutes)]} ${
                      d === today ? 'ring-1 ring-fg/60 ring-offset-1 ring-offset-surface' : ''
                    }`}
                  />
                )
              })}
            </div>
          </div>
          <div className="mt-4 flex items-center justify-end gap-1.5 text-[11px] text-faint">
            Menos
            {LEVEL_BG.map((c, i) => (
              <span key={i} className={`size-3 rounded-[3px] ${c}`} />
            ))}
            Más
          </div>
        </section>
        <section className="panel p-5 sm:p-6">
          <p className="eyebrow mb-5">Por actividad</p>
          {kinds.length === 0 ? (
            <p className="text-sm text-muted">Aún no hay tiempo registrado.</p>
          ) : (
            <ul className="space-y-3.5">
              {kinds.map(([k, s]) => (
                <li key={k}>
                  <div className="flex justify-between text-sm">
                    <span>{ACTIVITY_LABEL[k]}</span>
                    <span className="font-mono text-xs tabular-nums text-muted">{formatMinutes(s)}</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-fg/50" style={{ width: `${(s / kinds[0][1]) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel mt-3 p-5 sm:p-6">
        <p className="eyebrow mb-6">Minutos · últimos 14 días</p>
        <div className="relative flex h-40 items-end gap-[2px]">
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line-strong"
            style={{ bottom: `${(60 / max14) * 100}%` }}
          >
            <span className="absolute -top-4 right-0 font-mono text-[10px] text-faint">60</span>
          </div>
          {last14.map((d) => {
            const m = perDay.get(d) ?? 0
            return (
              <div key={d} className="group relative flex h-full flex-1 items-end" title={`${d}: ${Math.round(m)} min`}>
                <div
                  className={`w-full rounded-t-[4px] transition-colors ${d === today ? 'bg-accent' : 'bg-fg/25 group-hover:bg-fg/50'}`}
                  style={{ height: m > 0 ? `max(3px, ${(m / max14) * 100}%)` : 0 }}
                />
                <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 rounded-md bg-raised px-1.5 py-0.5 font-mono text-[10px] text-fg group-hover:block">
                  {Math.round(m)}
                </span>
              </div>
            )
          })}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[10px] text-faint">
          <span>{last14[0].slice(5)}</span>
          <span>hoy</span>
        </div>
      </section>

      <section className="panel mt-3 p-5 sm:p-6">
        <p className="eyebrow mb-5">Palabras más difíciles · 30 días</p>
        {hardest.length === 0 ? (
          <p className="text-sm text-muted">Cuando falles letras al escribir, aparecerán aquí.</p>
        ) : (
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {hardest.map(([id, n]) => {
              const item = items?.get(id)
              return (
                <li key={id} className="flex items-baseline justify-between gap-3 border-b border-line pb-3 text-sm">
                  <span className="truncate">
                    <span className="font-mono">{item?.en ?? id}</span>
                    <span className="ml-3 text-muted">{item?.es}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-bad">{n}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
