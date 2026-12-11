import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams } from 'react-router-dom'
import { IconArrowRight, IconCheck, IconClose, IconSpeaker, IconTurtle } from '../components/icons'
import { Button, IconButton, Tag } from '../components/ui'
import { textById, type ReadingText as Text } from '../data/reading'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { useSpeak } from '../hooks/useSpeak'
import { db } from '../lib/db'
import { indexItems, lookup, segment, sentenceAt, type Lookup } from '../lib/reading'
import { slug } from '../lib/text'
import type { Item } from '../lib/types'

interface Picked {
  word: string
  sentence: string
  found?: Lookup
}

export function ReadingText() {
  const { id = '' } = useParams()
  const text = textById(id)
  if (!text) {
    return (
      <div className="py-20 text-center text-muted">
        No encontré ese texto. <Link to="/lectura" className="text-accent">Volver a lectura</Link>
      </div>
    )
  }
  return <Reader key={text.id} text={text} />
}

function Reader({ text }: { text: Text }) {
  useActivityTimer('reading')
  const { say, speaking } = useSpeak()
  const [picked, setPicked] = useState<Picked | null>(null)
  const [showEs, setShowEs] = useState(false)
  const items = useLiveQuery(() => db.items.toArray(), [])
  const cards = useLiveQuery(async () => new Set((await db.cards.toCollection().primaryKeys()) as string[]), [])
  const index = useMemo(() => indexItems(items ?? []), [items])
  const phrases = useMemo(() => Object.keys(text.glossary), [text])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPicked(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const pick = (word: string, key: string, paragraph: string, pos: number) => {
    setPicked({ word, sentence: sentenceAt(paragraph, pos), found: lookup(key, text.glossary, index) })
  }

  return (
    <div className="animate-rise pb-40">
      <Link to="/lectura" className="eyebrow inline-flex items-center gap-2 hover:text-fg">
        ← Lectura
      </Link>

      <header className="mt-6 mb-10">
        <div className="mb-4 flex items-center gap-2">
          <Tag>{text.kind}</Tag>
          <Tag>{text.level}</Tag>
        </div>
        <h1 className="display text-4xl sm:text-5xl">{text.title}</h1>
        <button onClick={() => setShowEs((v) => !v)} className="mt-3 text-sm text-faint hover:text-muted">
          {showEs ? text.titleEs : 'Ver título en español'}
        </button>
      </header>

      <article className="max-w-3xl space-y-7">
        {text.paragraphs.map((p, pi) => (
          <div key={pi} className="group relative">
            <p className="text-xl leading-[1.85] text-fg/90 sm:text-[1.35rem]">
              {segment(p, phrases).map((s, si) =>
                s.key ? (
                  <button
                    key={si}
                    onClick={() => pick(s.text, s.key!, p, s.start)}
                    className={`rounded-md px-[1px] transition-colors hover:bg-accent-soft hover:text-accent ${
                      picked?.word === s.text ? 'bg-accent-soft text-accent' : ''
                    } ${s.text.includes(' ') ? 'underline decoration-line-strong decoration-dotted underline-offset-[6px]' : ''}`}
                  >
                    {s.text}
                  </button>
                ) : (
                  <span key={si}>{s.text}</span>
                ),
              )}
            </p>
            <div className="mt-2 flex gap-2 opacity-60 transition-opacity group-hover:opacity-100">
              <IconButton label="Escuchar párrafo" className="size-8" active={speaking} onClick={() => say(p)}>
                <IconSpeaker size={15} />
              </IconButton>
              <IconButton label="Escuchar lento" className="size-8" onClick={() => say(p, { slow: true })}>
                <IconTurtle size={15} />
              </IconButton>
            </div>
          </div>
        ))}
      </article>

      <Quiz text={text} />

      {picked &&
        createPortal(
        <WordSheet
          key={`${picked.word}|${picked.sentence}`}
          picked={picked}
          level={text.level}
          inDeck={picked.found?.item ? Boolean(cards?.has(picked.found.item.id)) : false}
          onClose={() => setPicked(null)}
          onSay={(w) => say(w)}
        />,
          document.body,
        )}
    </div>
  )
}

function WordSheet({
  picked,
  level,
  inDeck,
  onClose,
  onSay,
}: {
  picked: Picked
  level: Item['level']
  inDeck: boolean
  onClose: () => void
  onSay: (w: string) => void
}) {
  const [added, setAdded] = useState(false)
  const { found } = picked
  const item = found?.item

  const add = async () => {
    const first = await db.items.orderBy('rank').first()
    const rank = (first?.rank ?? 0) - 1
    if (item) {
      // Ya existe en el mazo pero aún no se ha estudiado: se adelanta para aprenderla pronto.
      await db.items.update(item.id, { rank })
    } else if (found) {
      await db.items.put({
        id: slug(found.key),
        en: found.key,
        es: found.es.split(',')[0].trim(),
        esAlt: found.es.includes(',') ? found.es.split(',').slice(1).map((s) => s.trim()) : undefined,
        example: picked.sentence,
        kind: found.key.includes(' ') ? 'chunk' : 'word',
        level,
        tags: ['lectura'],
        rank,
        source: 'user',
        createdAt: Date.now(),
      })
    }
    setAdded(true)
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+5rem)] md:pb-6 animate-rise">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 rounded-2xl border border-line-strong bg-raised p-5 shadow-2xl shadow-black/60 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-3">
            <p className="font-mono text-2xl">{found?.key ?? picked.word.toLowerCase()}</p>
            <button onClick={() => onSay(found?.key ?? picked.word)} className="text-muted hover:text-accent" aria-label="Escuchar palabra">
              <IconSpeaker size={16} />
            </button>
          </div>
          <p className="mt-1 text-lg text-accent">{found ? found.es : 'Sin traducción guardada'}</p>
          <p className="mt-2 truncate text-sm text-faint" title={picked.sentence}>
            {picked.sentence}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {found &&
            (inDeck ? (
              <Tag tone="ok">Ya la estudias</Tag>
            ) : added ? (
              <Tag tone="ok">
                <IconCheck size={13} /> En tu mazo
              </Tag>
            ) : (
              <Button size="sm" variant="primary" onClick={add}>
                {item ? 'Aprender pronto' : 'Agregar al mazo'}
              </Button>
            ))}
          <IconButton label="Cerrar" className="size-8" onClick={onClose}>
            <IconClose size={15} />
          </IconButton>
        </div>
      </div>
    </div>
  )
}

function Quiz({ text }: { text: Text }) {
  const [answers, setAnswers] = useState<(number | undefined)[]>(() => text.questions.map(() => undefined))
  const [checked, setChecked] = useState(false)
  const ready = answers.every((a) => a !== undefined)
  const correct = answers.filter((a, i) => a === text.questions[i].answer).length

  const check = async () => {
    setChecked(true)
    await db.reading.put({ textId: text.id, readAt: Date.now(), score: correct / text.questions.length })
  }

  return (
    <section className="mt-20 max-w-3xl border-t border-line pt-12">
      <p className="eyebrow mb-2">Comprensión</p>
      <h2 className="display mb-8 text-3xl">¿Qué entendiste?</h2>
      <ol className="space-y-8">
        {text.questions.map((q, qi) => (
          <li key={qi}>
            <p className="mb-3 text-lg">
              <span className="mr-2 font-mono text-sm text-faint">{qi + 1}.</span>
              {q.q}
            </p>
            <div className="grid gap-2">
              {q.options.map((o, oi) => {
                const chosen = answers[qi] === oi
                const isRight = q.answer === oi
                const tone = checked
                  ? isRight
                    ? 'border-ok/50 bg-ok-soft text-fg'
                    : chosen
                      ? 'border-bad/50 bg-bad-soft text-fg'
                      : 'border-line text-faint'
                  : chosen
                    ? 'border-accent/50 bg-accent-soft text-fg'
                    : 'border-line text-muted hover:border-line-strong hover:text-fg'
                return (
                  <button
                    key={oi}
                    disabled={checked}
                    onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${tone}`}
                  >
                    {o}
                    {checked && isRight && <IconCheck size={16} className="shrink-0 text-ok" />}
                    {checked && chosen && !isRight && <IconClose size={16} className="shrink-0 text-bad" />}
                  </button>
                )
              })}
            </div>
            {checked && <p className="mt-3 border-l border-line pl-4 text-sm text-muted">{q.why}</p>}
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap items-center gap-4">
        {checked ? (
          <>
            <p className="display text-3xl">
              {correct}/{text.questions.length}
            </p>
            <p className="text-muted">
              {correct === text.questions.length ? 'Todo correcto.' : 'Relee el párrafo de las que fallaste.'}
            </p>
            <Link to="/lectura" className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted hover:text-accent">
              Más textos <IconArrowRight size={14} />
            </Link>
          </>
        ) : (
          <Button variant="primary" disabled={!ready} onClick={check}>
            Revisar respuestas
          </Button>
        )}
      </div>
    </section>
  )
}
