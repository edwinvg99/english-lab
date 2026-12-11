import { Kbd } from './ui'

/** Línea de atajos de teclado (solo en pantallas con teclado físico). */
export function Shortcuts({ items }: { items: [key: string, label: string][] }) {
  return (
    <div className="mt-auto hidden flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-12 text-xs text-faint sm:flex">
      {items.map(([key, label]) => (
        <span key={key} className="inline-flex items-center gap-1.5">
          <Kbd>{key}</Kbd>
          {label}
        </span>
      ))}
    </div>
  )
}
