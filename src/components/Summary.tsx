import type { ReactNode } from 'react'
import { ButtonLink } from './ui'

/** Pantalla final de una sesión. */
export function Summary({
  title,
  subtitle,
  stats,
  children,
  againTo,
  againLabel = 'Otra sesión',
}: {
  title: string
  subtitle?: string
  stats: { label: string; value: ReactNode }[]
  children?: ReactNode
  againTo: string
  againLabel?: string
}) {
  return (
    <div className="flex flex-1 animate-rise flex-col items-center pt-6 text-center sm:pt-12">
      <p className="eyebrow mb-4">Sesión terminada</p>
      <h1 className="display text-5xl sm:text-6xl">{title}</h1>
      {subtitle && <p className="mt-4 max-w-md text-sm text-muted">{subtitle}</p>}
      <div className="mt-12 grid w-full max-w-lg grid-cols-3 divide-x divide-line rounded-2xl border border-line">
        {stats.map((s) => (
          <div key={s.label} className="px-3 py-5">
            <p className="font-mono text-2xl tabular-nums">{s.value}</p>
            <p className="mt-1 text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>
      {children && <div className="mt-10 w-full max-w-lg text-left">{children}</div>}
      <div className="mt-12 flex gap-3">
        <ButtonLink to="/">Volver a hoy</ButtonLink>
        <ButtonLink to={againTo} variant="primary">
          {againLabel}
        </ButtonLink>
      </div>
    </div>
  )
}
