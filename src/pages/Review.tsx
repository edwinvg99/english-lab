import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { IconArrowRight, IconKeyboard, IconMic } from '../components/icons'
import { PageHeader } from '../components/ui'
import { useSettings } from '../hooks/useSettings'
import { db } from '../lib/db'
import { dueCount, newItemsForToday } from '../lib/srs'

export function Review() {
  const navigate = useNavigate()
  const { newPerDay } = useSettings()
  const due = useLiveQuery(() => dueCount(), []) ?? 0
  const fresh = useLiveQuery(() => newItemsForToday().then((i) => i.length), [newPerDay]) ?? 0
  const total = useLiveQuery(() => db.items.count(), []) ?? 0
  const known = useLiveQuery(() => db.cards.count(), []) ?? 0

  const modes = [
    {
      to: '/repaso/sesion',
      icon: IconKeyboard,
      title: 'Escribiendo',
      text: 'Ves el español y escribes el inglés. Se califica solo según tus errores y tu velocidad.',
    },
    {
      to: '/repaso/sesion?modo=oral',
      icon: IconMic,
      title: 'En voz alta',
      text: 'Dices la respuesta en voz alta, la revelas y calificas qué tan bien la recordaste.',
    },
  ]

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Repetición espaciada" title="Repaso" />

      <div className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line">
        {[
          { label: 'pendientes', value: due },
          { label: 'nuevas hoy', value: fresh },
          { label: 'en tu mazo', value: `${known}/${total}` },
        ].map((s) => (
          <div key={s.label} className="px-4 py-6 sm:px-6">
            <p className="font-mono text-3xl tabular-nums tracking-tight">{s.value}</p>
            <p className="mt-1 text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {modes.map(({ to, icon: Icon, title, text }) => (
          <button
            key={to}
            onClick={() => navigate(to)}
            className="panel group flex flex-col items-start p-6 text-left transition-colors hover:border-line-strong"
          >
            <span className="flex size-10 items-center justify-center rounded-full border border-line text-muted group-hover:text-fg">
              <Icon />
            </span>
            <p className="mt-6 text-lg font-medium">{title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm text-accent">
              Empezar <IconArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        ))}
      </div>

      <aside className="mt-12 max-w-2xl border-l border-line pl-5 text-sm leading-relaxed text-muted">
        <p className="mb-1 font-medium text-fg">Cómo funciona</p>
        Cada palabra nueva se presenta con su significado, un ejemplo y su audio, y la copias una vez. Después la tienes que
        recordar sin verla. El algoritmo FSRS programa el siguiente repaso para justo antes de que la olvides: si la recuerdas
        bien, vuelve en más días; si fallas, vuelve pronto.
      </aside>
    </div>
  )
}
