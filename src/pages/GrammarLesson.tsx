import { useLiveQuery } from 'dexie-react-hooks'
import { Link, Navigate, useParams } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import { SpeakButton } from '../components/SpeakButton'
import { ButtonLink, Tag } from '../components/ui'
import { LESSONS, lessonById } from '../data/grammar'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { db } from '../lib/db'
import { formatInterval } from '../lib/srs'
import { HoverText } from '../components/HoverText'

export function GrammarLesson() {
  const { id = '' } = useParams()
  const lesson = lessonById(id)
  const card = useLiveQuery(() => db.grammar.get(id), [id])
  useActivityTimer('grammar', Boolean(lesson))

  if (!lesson) return <Navigate to="/gramatica" replace />
  const index = LESSONS.indexOf(lesson)
  const next = LESSONS[index + 1]

  return (
    <article className="animate-rise">
      <Link to="/gramatica" className="eyebrow inline-flex items-center gap-2 hover:text-fg">
        ← Gramática · Lección {index + 1}
      </Link>
      <header className="mb-10 mt-5">
        <div className="flex items-center gap-3">
          <Tag>{lesson.level}</Tag>
          {card && (
            <span className="text-xs text-muted">
              Último puntaje {Math.round(card.lastScore * 100)}% · repaso en {formatInterval(card.due)}
            </span>
          )}
        </div>
        <h1 className="display mt-5 text-5xl sm:text-6xl">{lesson.title}</h1>
        <p className="mt-3 font-mono text-lg text-accent">{lesson.en}</p>
        <p className="mt-4 max-w-2xl text-lg text-muted">{lesson.summary}</p>
      </header>

      <section className="max-w-2xl space-y-4 text-[17px] leading-relaxed">
        {lesson.explanation.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>

      <section className="mt-12">
        <p className="eyebrow mb-4">Estructura</p>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {lesson.forms.map((f) => (
            <div key={f.label} className="grid gap-2 bg-surface px-5 py-4 sm:grid-cols-[140px_1fr_1fr] sm:items-center sm:gap-6">
              <p className="text-sm text-muted">{f.label}</p>
              <p className="font-mono text-[15px] text-accent">{f.form}</p>
              <p className="text-[15px]">{f.example}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <p className="eyebrow mb-4">Ejemplos</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {lesson.examples.map(([en, es]) => (
            <li key={en} className="panel flex items-start justify-between gap-4 p-5">
              <div>
                <p className="text-lg">
                  <HoverText text={en} />
                </p>
                <p className="mt-1 text-sm text-muted">{es}</p>
              </div>
              <SpeakButton text={en} />
            </li>
          ))}
        </ul>
      </section>

      {lesson.tips && (
        <aside className="mt-10 max-w-2xl border-l-2 border-accent/50 pl-5 text-[15px] leading-relaxed text-muted">
          {lesson.tips.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </aside>
      )}

      <div className="mt-14 flex flex-col gap-3 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{lesson.exercises.length} ejercicios: completar, armar, transformar y traducir.</p>
        <div className="flex gap-3">
          {next && (
            <ButtonLink to={`/gramatica/${next.id}`} variant="ghost">
              Siguiente lección
            </ButtonLink>
          )}
          <ButtonLink to={`/gramatica/${lesson.id}/practica`} variant="primary">
            Practicar <IconArrowRight size={16} />
          </ButtonLink>
        </div>
      </div>
    </article>
  )
}
