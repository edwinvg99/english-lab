import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Variant = 'primary' | 'secondary' | 'ghost'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-fg text-bg hover:bg-white disabled:bg-line-strong disabled:text-muted',
  secondary: 'bg-raised text-fg border border-line hover:border-line-strong disabled:text-faint',
  ghost: 'text-muted hover:text-fg hover:bg-raised disabled:text-faint',
}

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors duration-200 select-none'

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  const pad = size === 'sm' ? 'h-8 px-3.5 text-[13px]' : size === 'lg' ? 'h-12 px-6' : 'h-10 px-5'
  return <button className={`${BASE} ${VARIANT[variant]} ${pad} ${className}`} {...rest} />
}

export function ButtonLink({
  to,
  variant = 'secondary',
  className = '',
  children,
}: {
  to: string
  variant?: Variant
  className?: string
  children: ReactNode
}) {
  return (
    <Link to={to} className={`${BASE} ${VARIANT[variant]} h-10 px-5 ${className}`}>
      {children}
    </Link>
  )
}

export function IconButton({
  label,
  className = '',
  active = false,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex size-10 items-center justify-center rounded-full border transition-colors duration-200 ${
        active ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line text-muted hover:border-line-strong hover:text-fg'
      } ${className}`}
      {...rest}
    />
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line-strong bg-raised px-1.5 font-mono text-[10.5px] text-muted">
      {children}
    </kbd>
  )
}

export function Tag({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'accent' | 'ok' | 'bad' }) {
  const tones = {
    default: 'border-line text-muted',
    accent: 'border-accent/30 text-accent bg-accent-soft',
    ok: 'border-ok/30 text-ok bg-ok-soft',
    bad: 'border-bad/30 text-bad bg-bad-soft',
  }
  return (
    <span className={`inline-flex h-6 items-center rounded-full border px-2.5 text-[11.5px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  )
}

export function ProgressBar({ value, tone = 'accent', className = '' }: { value: number; tone?: 'accent' | 'ok' | 'fg'; className?: string }) {
  const color = tone === 'ok' ? 'bg-ok' : tone === 'fg' ? 'bg-fg' : 'bg-accent'
  return (
    <div className={`h-1 w-full overflow-hidden rounded-full bg-line ${className}`}>
      <div
        className={`h-full rounded-full ${color} transition-[width] duration-500 ease-out`}
        style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }}
      />
    </div>
  )
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </header>
  )
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="panel p-5">
      <p className="eyebrow">{label}</p>
      <p className="mt-3 font-mono text-3xl tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-16 text-center">
      <p className="display text-3xl">{title}</p>
      {children && <div className="mt-3 max-w-sm text-sm text-muted">{children}</div>}
    </div>
  )
}

/** Control segmentado para elegir entre opciones. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-200 ${
            value === o.value ? 'bg-raised text-fg shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-fg'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
