import { Link } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import { PRACTICE, YOU } from '../components/nav'
import { PageHeader } from '../components/ui'

/** Menú de todas las prácticas (sobre todo para móvil). */
export function PracticeHub() {
  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Elige qué entrenar" title="Practicar" />
      <div className="grid gap-3 sm:grid-cols-2">
        {[...PRACTICE, YOU[0], YOU[2]].map(({ to, label, icon: Icon, description }) => (
          <Link key={to} to={to} className="panel group flex items-center gap-4 p-5 transition-colors hover:border-line-strong">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line text-muted group-hover:text-fg">
              <Icon size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{label}</p>
              <p className="mt-0.5 text-sm text-muted">{description}</p>
            </div>
            <IconArrowRight size={16} className="text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
          </Link>
        ))}
      </div>
    </div>
  )
}
