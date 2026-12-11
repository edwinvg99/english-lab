import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Rating, type Grade } from 'ts-fsrs'
import { IconArrowRight } from '../components/icons'
import { SessionHeader } from '../components/SessionHeader'
import { Shortcuts } from '../components/Shortcuts'
import { SpeakButton } from '../components/SpeakButton'
import { Summary } from '../components/Summary'
import { TypingField } from '../components/TypingField'
import { Button, Tag } from '../components/ui'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { useSettings } from '../hooks/useSettings'
import { useSpeak } from '../hooks/useSpeak'
import { useTyping } from '../hooks/useTyping'
import { gradeTyping, RATING_LABEL } from '../lib/grading'
import { applyReview, dueItems, reviewWithUndo, formatInterval, introduce, newItemsForToday, previewDue } from '../lib/srs'
import { elapsedMs, isDone, realErrors, typoCount, type TypingState } from '../lib/typing'
import type { Item } from '../lib/types'

type Step = { item: Item; kind: 'learn' | 'recall'; round: number }

const MAX_ROUNDS = 2

/** Intercala palabras nuevas: aprender 1, aprender 2, recordar 1, aprender 3, recordar 2… */
function buildQueue(due: Item[], fresh: Item[]): Step[] {
  const steps: Step[] = due.map((item) => ({ item, kind: 'recall', round: 0 }))
  fresh.forEach((item, i) => {
    steps.push({ item, kind: 'learn', round: 0 })
    if (i > 0) steps.push({ item: fresh[i - 1], kind: 'recall', round: 0 })
  })
  if (fresh.length) steps.push({ item: fresh[fresh.length - 1], kind: 'recall', round: 0 })
  return steps
}

interface Outcome {
  itemId: string
  en: string
  grade: Grade
}

export function ReviewSession() {
  const [params] = useSearchParams()
  const oral = params.get('modo') === 'oral'
  const [queue, setQueue] = useState<Step[] | null>(null)
  const [index, setIndex] = useState(0)
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  const [learned, setLearned] = useState(0)

  useActivityTimer('review', queue !== null && index < (queue?.length ?? 0))

  useEffect(() => {
    let alive = true
    void (async () => {
      const [due, fresh] = await Promise.all([dueItems(), newItemsForToday()])
      if (alive) setQueue(buildQueue(due, fresh))
    })()
    return () => {
      alive = false
    }
  }, [])

  const next = useCallback(
    (requeue?: Step) => {
      if (requeue && queue) setQueue([...queue, requeue])
      setIndex((i) => i + 1)
    },
    [queue],
  )

  const onGraded = useCallback(
    (step: Step, grade: Grade) => {
      // Solo la primera ronda cuenta para el resumen (si se recalifica, se reemplaza).
      if (step.round === 0)
        setOutcomes((o) => [...o.filter((x) => x.itemId !== step.item.id), { itemId: step.item.id, en: step.item.en, grade }])
    },
    [],
  )

  if (!queue) return null

  const total = queue.length
  if (total === 0) {
    return (
      <Summary
        title="Todo al día"
        subtitle="No tienes repasos pendientes ni palabras nuevas por hoy. Vuelve mañana o practica en Escritura."
        stats={[
          { label: 'pendientes', value: 0 },
          { label: 'nuevas', value: 0 },
          { label: 'precisión', value: '—' },
        ]}
        againTo="/escritura"
        againLabel="Ir a Escritura"
      />
    )
  }

  if (index >= total) {
    const good = outcomes.filter((o) => o.grade >= Rating.Good).length
    const missed = outcomes.filter((o) => o.grade === Rating.Again)
    return (
      <Summary
        title={good === outcomes.length ? 'Impecable' : 'Buen trabajo'}
        subtitle="Las palabras que fallaste volverán pronto; las que recordaste bien, en más días."
        stats={[
          { label: 'repasadas', value: outcomes.length },
          { label: 'nuevas', value: learned },
          { label: 'recordadas', value: outcomes.length ? `${Math.round((good / outcomes.length) * 100)}%` : '—' },
        ]}
        againTo="/repaso"
        againLabel="Volver a repaso"
      >
        {missed.length > 0 && (
          <div>
            <p className="eyebrow mb-3">Para reforzar</p>
            <div className="flex flex-wrap gap-2">
              {missed.map((m) => (
                <Tag key={m.itemId} tone="bad">
                  {m.en}
                </Tag>
              ))}
            </div>
          </div>
        )}
      </Summary>
    )
  }

  const step = queue[index]
  const key = `${index}-${step.item.id}-${step.kind}`

  return (
    <>
      <SessionHeader done={index} total={total} exitTo="/repaso" title={oral ? 'Repaso en voz alta' : 'Repaso'} />
      {step.kind === 'learn' ? (
        <LearnStep
          key={key}
          item={step.item}
          onDone={async () => {
            await introduce(step.item.id)
            setLearned((n) => n + 1)
            next()
          }}
        />
      ) : oral ? (
        <OralRecall key={key} step={step} onGraded={onGraded} onNext={next} />
      ) : (
        <TypedRecall key={key} step={step} onGraded={onGraded} onNext={next} />
      )}
    </>
  )
}

/* ---------- Palabra nueva: ver, escuchar y copiar ---------- */

function LearnStep({ item, onDone }: { item: Item; onDone: () => void }) {
  const typing = useTyping([item.en])
  const { say } = useSpeak()
  const { autoSpeak } = useSettings()
  const done = isDone(typing.state)
  const sent = useRef(false)
  const spoken = useRef(false)

  // Pronuncia una sola vez al mostrar la palabra.
  useEffect(() => {
    if (autoSpeak && !spoken.current) {
      spoken.current = true
      say(item.en)
    }
  }, [autoSpeak, say, item.en])

  const finish = () => {
    if (!done || sent.current) return
    sent.current = true
    onDone()
  }

  return (
    <div className="flex flex-1 animate-rise flex-col">
      <div className="text-center">
        <Tag tone="accent">Nueva {item.kind === 'chunk' ? 'frase' : 'palabra'}</Tag>
        <p className="mt-6 text-2xl text-muted">{item.es}</p>
        {item.esAlt && <p className="mt-2 text-sm text-faint">también: {item.esAlt.join(', ')}</p>}
      </div>

      <div className="my-12">
        <TypingField
          label={`Copia: ${item.en}`}
          state={typing.state}
          onPress={typing.press}
          onHint={typing.hint}
          onReveal={typing.reveal}
          onContinue={finish}
          onReplay={(slow) => say(item.en, { slow })}
          reveal="faint"
          size={item.en.length > 14 ? 'lg' : 'xl'}
        />
      </div>

      <div className="flex justify-center">
        <SpeakButton text={item.en} withSlow />
      </div>

      {item.example && (
        <div className="mx-auto mt-10 max-w-xl text-center">
          <p className="text-lg leading-relaxed">{item.example}</p>
          {item.exampleEs && <p className="mt-1 text-base text-muted">{item.exampleEs}</p>}
        </div>
      )}

      <div className="mt-10 flex justify-center">
        <Button variant={done ? 'primary' : 'ghost'} onClick={finish} disabled={!done}>
          Continuar <IconArrowRight size={16} />
        </Button>
      </div>

      <Shortcuts items={[['↑', 'escuchar'], ['↓', 'lento'], ['Tab', 'pista'], ['Enter', 'continuar']]} />
    </div>
  )
}

/* ---------- Recordar escribiendo ---------- */

interface RecallProps {
  step: Step
  onGraded: (step: Step, grade: Grade) => void
  onNext: (requeue?: Step) => void
}

function TypedRecall({ step, onGraded, onNext }: RecallProps) {
  const { item } = step
  const answers = useMemo(() => [item.en, ...(item.enAlt ?? [])], [item])
  const typing = useTyping(answers)
  const { say } = useSpeak()
  const { autoSpeak } = useSettings()
  const [result, setResult] = useState<{ grade: Grade; due: Date } | null>(null)
  const done = isDone(typing.state)
  const saving = useRef(false)
  const undo = useRef<(() => Promise<void>) | null>(null)

  const save = useCallback(
    async (s: TypingState) => {
      const errors = realErrors(s)
      const grade = gradeTyping({ length: s.typed.length, errors, hints: s.hints, ms: elapsedMs(s) })
      const r = await reviewWithUndo(item.id, grade, { mode: 'review-typing', errors, typos: typoCount(s), hints: s.hints, ms: elapsedMs(s) })
      undo.current = r.undo
      setResult({ grade, due: r.card.due })
      onGraded(step, grade)
    },
    [item, step, onGraded],
  )

  useEffect(() => {
    if (!done || saving.current) return
    saving.current = true
    if (autoSpeak) say(item.en)
    void save(typing.state)
  }, [done, typing.state, item, autoSpeak, say, save])

  // "Fue un error de tecleo": deshace la calificación y vuelve a calificar sin esos errores.
  const markTypo = async () => {
    if (!result || !undo.current) return
    const marked = { ...typing.state, typoMarked: true }
    await undo.current()
    undo.current = null
    typing.markTypo()
    await save(marked)
  }

  const continueNext = () => {
    if (!result) return
    const requeue = result.grade === Rating.Again && step.round < MAX_ROUNDS ? { ...step, round: step.round + 1 } : undefined
    onNext(requeue)
  }

  return (
    <div className="flex flex-1 animate-rise flex-col">
      <div className="text-center">
        <p className="eyebrow">{step.round > 0 ? 'Otra vez' : 'Escribe en inglés'}</p>
        <p className="display mt-6 text-5xl sm:text-6xl">{item.es}</p>
      </div>

      <div className="my-14">
        <TypingField
          label={`Escribe en inglés: ${item.es}`}
          state={typing.state}
          onPress={typing.press}
          onHint={typing.hint}
          onReveal={typing.reveal}
          onTypo={result ? markTypo : undefined}
          onContinue={continueNext}
          size={item.en.length > 14 ? 'lg' : 'xl'}
        />
      </div>

      <div className="min-h-40">
        {result ? (
          <div className="mx-auto flex max-w-xl animate-rise flex-col items-center gap-5 text-center">
            <div className="flex items-center gap-3">
              <Tag tone={result.grade === Rating.Again ? 'bad' : result.grade === Rating.Hard ? 'default' : 'ok'}>
                {RATING_LABEL[result.grade]}
              </Tag>
              <span className="text-xs text-muted">próximo repaso en {formatInterval(result.due)}</span>
            </div>
            {item.example && (
              <div>
                <p className="text-lg leading-relaxed">{item.example}</p>
                {item.exampleEs && <p className="mt-1 text-base text-muted">{item.exampleEs}</p>}
              </div>
            )}
            <div className="flex items-center gap-3">
              <SpeakButton text={item.en} withSlow />
              <Button variant="primary" onClick={continueNext} autoFocus={false}>
                Siguiente <IconArrowRight size={16} />
              </Button>
            </div>
          </div>
        ) : (
          !done && (
            <div className="flex justify-center">
              <Button variant="ghost" size="sm" onClick={typing.reveal}>
                No la recuerdo
              </Button>
            </div>
          )
        )}
      </div>

      <Shortcuts items={[['Tab', 'pista'], ['Esc', 'no la recuerdo'], ['Enter', 'siguiente']]} />
    </div>
  )
}

/* ---------- Recordar en voz alta y autocalificar ---------- */

const GRADES: { grade: Grade; label: string; tone: string }[] = [
  { grade: Rating.Again, label: 'Otra vez', tone: 'hover:border-bad/50 hover:text-bad' },
  { grade: Rating.Hard, label: 'Difícil', tone: 'hover:border-line-strong hover:text-fg' },
  { grade: Rating.Good, label: 'Bien', tone: 'hover:border-ok/50 hover:text-ok' },
  { grade: Rating.Easy, label: 'Fácil', tone: 'hover:border-ok/50 hover:text-ok' },
]

function OralRecall({ step, onGraded, onNext }: RecallProps) {
  const { item } = step
  const { say } = useSpeak()
  const [shown, setShown] = useState(false)
  const [preview, setPreview] = useState<Record<Grade, Date> | null>(null)
  const startedAt = useRef(0)
  const busy = useRef(false)
  const revealed = useRef(false)

  const show = useCallback(() => {
    if (revealed.current) return
    revealed.current = true
    setShown(true)
    say(item.en)
    void previewDue(item.id).then(setPreview)
  }, [say, item])

  const grade = useCallback(
    async (g: Grade) => {
      if (!shown || busy.current) return
      busy.current = true
      await applyReview(item.id, g, { mode: 'review-oral', errors: 0, hints: 0, ms: Date.now() - startedAt.current })
      onGraded(step, g)
      onNext(g === Rating.Again && step.round < MAX_ROUNDS ? { ...step, round: step.round + 1 } : undefined)
    },
    [shown, item, step, onGraded, onNext],
  )

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (!shown) show()
        else if (e.key === 'Enter') void grade(Rating.Good)
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        void grade(Number(e.key) as Grade)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown, show, grade])

  return (
    <div className="flex flex-1 animate-rise flex-col">
      <div className="text-center">
        <p className="eyebrow">Dilo en voz alta en inglés</p>
        <p className="display mt-6 text-5xl sm:text-6xl">{item.es}</p>
      </div>

      <div className="my-14 flex min-h-24 items-center justify-center">
        {shown ? (
          <p className="animate-rise font-mono text-5xl tracking-tight sm:text-7xl">{item.en}</p>
        ) : (
          <Button variant="secondary" size="lg" onClick={show} onKeyDown={(e) => e.preventDefault()}>
            Mostrar respuesta
          </Button>
        )}
      </div>

      {shown && (
        <div className="flex animate-rise flex-col items-center gap-8">
          {item.example && (
            <div className="max-w-xl text-center">
              <p className="text-lg leading-relaxed">{item.example}</p>
              {item.exampleEs && <p className="mt-1 text-base text-muted">{item.exampleEs}</p>}
            </div>
          )}
          <SpeakButton text={item.en} withSlow />
          <div className="grid w-full max-w-lg grid-cols-4 gap-2">
            {GRADES.map((g) => (
              <button
                key={g.grade}
                onClick={() => void grade(g.grade)}
                className={`flex flex-col items-center gap-1 rounded-2xl border border-line py-3 text-sm transition-colors ${g.tone}`}
              >
                {g.label}
                <span className="font-mono text-[11px] text-faint">{preview ? formatInterval(preview[g.grade]) : '·'}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <Shortcuts items={[['Espacio', 'mostrar'], ['1–4', 'calificar'], ['Enter', 'bien']]} />
    </div>
  )
}
