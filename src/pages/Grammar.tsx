import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { IconArrowRight, IconCheck } from '../components/icons'
import { PageHeader, Tag } from '../components/ui'
import { LESSONS } from '../data/grammar'
import { db } from '../lib/db'
import { dueLessons, nextLesson } from '../lib/grammar'
import { formatInterval } from '../lib/srs'
import type { GrammarCard } from '../lib/types'

export function Grammar() {
  const cards = useLiveQuery(async () => new Map((await db.grammar.toArray()).map((c) => [c.lessonId, c])), []) ?? new Map<string, GrammarCard>()
  const due = useLiveQuery(() => dueLessons(), []) ?? []
  const next = nextLesson(new Set(cards.keys()))
  const done = cards.size

  return (
    <div className="animate-rise">
      <PageHeader eyebrow={`Bases A1 → B1 · ${done} de ${LESSONS.length} lecciones`} title="Gramática" />

      <div className="grid gap-3 sm:grid-cols-2">
        {next && (
          <Link
            to={`/gramatica/${next.id}`}
            className="group flex items-center justify-between rounded-2xl border border-accent/25 bg-accent-soft px-5 py-5 transition-colors hover:border-accent/50"
          >
            <div>
              <p className="eyebrow !text-accent">Siguiente lección</p>
              <p className="mt-2 text-lg font-medium">{next.title}</p>
              <p className="mt-0.5 font-mono text-sm text-muted">{next.en}</p>
            </div>
            <span className="flex size-10 items-center justify-center rounded-full bg-fg text-bg transition-transform group-hover:translate-x-0.5">
              <IconArrowRight size={18} />
            </span>
          </Link>
        )}
        <Link
          to={due.length ? '/gramatica/repaso' : '#'}
          aria-disabled={!due.length}
          className={`flex items-center justify-between rounded-2xl border px-5 py-5 transition-colors ${
            due.length ? 'group border-line bg-surface hover:border-line-strong' : 'pointer-events-none border-line bg-surface opacity-60'
          }`}
        >
          <div>
            <p className="eyebrow">Repaso de estructuras</p>
            <p className="mt-2 text-lg font-medium">{due.length ? `${due.length} ${due.length === 1 ? 'lección' : 'lecciones'} para repasar` : 'Nada pendiente'}</p>
            <p className="mt-0.5 text-sm text-muted">Ejercicios mezclados de lo que ya viste.</p>
          </div>
          {due.length > 0 && (
            <span className="flex size-10 items-center justify-center rounded-full border border-line text-muted group-hover:text-fg">
              <IconArrowRight size={18} />
            </span>
          )}
        </Link>
      </div>

      <ol className="mt-10 divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {LESSONS.map((l, i) => {
          const card = cards.get(l.id)
          return (
            <li key={l.id}>
              <Link to={`/gramatica/${l.id}`} className="group flex items-center gap-4 bg-surface px-5 py-4 transition-colors hover:bg-raised">
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full border font-mono text-xs ${
                    card ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line text-muted'
                  }`}
                >
                  {card ? <IconCheck size={15} /> : String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{l.title}</p>
                  <p className="truncate text-sm text-muted">{l.summary}</p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  {card ? (
                    <>
                      <p className="font-mono text-sm tabular-nums">{Math.round(card.lastScore * 100)}%</p>
                      <p className="text-xs text-faint">repaso en {formatInterval(card.due)}</p>
                    </>
                  ) : (
                    <p className="font-mono text-xs text-faint">{l.en}</p>
                  )}
                </div>
                <Tag>{l.level}</Tag>
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
