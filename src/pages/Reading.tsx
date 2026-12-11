import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import { PageHeader, Tag } from '../components/ui'
import { TEXTS } from '../data/reading'
import { db } from '../lib/db'

const LEVELS = [
  { level: 'A2', label: 'A2 · Básico', note: 'Frases cortas y vocabulario frecuente.' },
  { level: 'B1', label: 'B1 · Intermedio', note: 'Documentación y artículos sencillos.' },
  { level: 'B2', label: 'B2 · Intermedio alto', note: 'Textos reales de trabajo, más densos.' },
] as const

export function Reading() {
  const progress = useLiveQuery(async () => new Map((await db.reading.toArray()).map((r) => [r.textId, r])), [])

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Inglés de trabajo, en contexto" title="Lectura" />
      <p className="-mt-4 mb-10 max-w-2xl text-muted">
        Textos cortos como los que lees a diario: READMEs, documentación, correos y chats de equipo. Toca cualquier
        palabra para ver su traducción y agrégala a tu mazo. Al final, unas preguntas para comprobar que entendiste.
      </p>

      <div className="space-y-12">
        {LEVELS.map(({ level, label, note }) => (
          <section key={level}>
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <p className="eyebrow">{label}</p>
              <p className="hidden text-sm text-faint sm:block">{note}</p>
            </div>
            <div className="grid gap-2 md:grid-cols-3">
              {TEXTS.filter((t) => t.level === level).map((t) => {
                const done = progress?.get(t.id)
                return (
                  <Link
                    key={t.id}
                    to={`/lectura/${t.id}`}
                    className="group flex flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-line-strong"
                  >
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <Tag>{t.kind}</Tag>
                      {done && (
                        <span className={`font-mono text-xs ${done.score >= 0.67 ? 'text-ok' : 'text-muted'}`}>
                          {Math.round(done.score * 100)}%
                        </span>
                      )}
                    </div>
                    <p className="text-lg font-medium leading-snug">{t.title}</p>
                    <p className="mt-1 text-sm text-muted">{t.titleEs}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm text-faint transition-colors group-hover:text-accent">
                      {done ? 'Leer otra vez' : 'Leer'} <IconArrowRight size={14} />
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
