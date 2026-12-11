import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import { SessionHeader } from '../components/SessionHeader'
import { Shortcuts } from '../components/Shortcuts'
import { SpeakButton } from '../components/SpeakButton'
import { Summary } from '../components/Summary'
import { TypingField } from '../components/TypingField'
import { Button, Tag } from '../components/ui'
import { lessonById, type GrammarExercise } from '../data/grammar'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { useSettings } from '../hooks/useSettings'
import { useSpeak } from '../hooks/useSpeak'
import { useTyping } from '../hooks/useTyping'
import { db } from '../lib/db'
import { dueLessons, exerciseAnswers, reviewExercises, reviewLesson, scrambled, type SessionExercise } from '../lib/grammar'
import { shuffle } from '../lib/random'
import { formatInterval } from '../lib/srs'
import { fold } from '../lib/text'
import { accuracy, elapsedMs, isDone, PUNCTUATION, type TypingState } from '../lib/typing'

interface Result {
  lessonId: string
  exercise: GrammarExercise
  score: number
  answer: string
}

/** Práctica de una lección (/gramatica/:id/practica) o repaso mezclado (/gramatica/repaso). */
export function GrammarSession({ review = false }: { review?: boolean }) {
  const { id = '' } = useParams()
  const lesson = review ? undefined : lessonById(id)
  const [queue, setQueue] = useState<SessionExercise[] | null>(() =>
    lesson ? shuffleKeepingOrder(lesson.exercises).map((exercise) => ({ lessonId: lesson.id, exercise })) : null,
  )
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [nextDue, setNextDue] = useState<Date | null>(null)
  const saved = useRef(false)

  useActivityTimer('grammar', queue !== null && index < (queue?.length ?? 0))

  useEffect(() => {
    if (review) void dueLessons().then((ls) => setQueue(reviewExercises(ls)))
  }, [review])

  // Al terminar, guarda el puntaje de cada lección practicada.
  useEffect(() => {
    if (!queue || index < queue.length || saved.current || results.length === 0) return
    saved.current = true
    const byLesson = new Map<string, number[]>()
    for (const r of results) byLesson.set(r.lessonId, [...(byLesson.get(r.lessonId) ?? []), r.score])
    void Promise.all([...byLesson.entries()].map(([lid, scores]) => reviewLesson(lid, scores.reduce((a, b) => a + b, 0) / scores.length))).then(
      (cards) => setNextDue(cards[0]?.due ?? null),
    )
  }, [queue, index, results])

  if (!review && !lesson) return <Navigate to="/gramatica" replace />
  if (!queue) return null

  if (queue.length === 0) {
    return (
      <Summary title="Todo al día" subtitle="No hay estructuras para repasar hoy." stats={[]} againTo="/gramatica" againLabel="Volver a gramática" />
    )
  }

  if (index >= queue.length) {
    const avg = results.reduce((a, r) => a + r.score, 0) / Math.max(1, results.length)
    const perfect = results.filter((r) => r.score === 1).length
    const missed = results.filter((r) => r.score < 1)
    return (
      <Summary
        title={avg >= 0.95 ? 'Dominada' : avg >= 0.8 ? 'Muy bien' : 'Sigue practicando'}
        subtitle={
          avg >= 0.8
            ? 'Esta estructura volverá a tu repaso en unos días para fijarla.'
            : 'Repasa la explicación y vuelve a intentarlo: volverá pronto a tu repaso.'
        }
        stats={[
          { label: 'puntaje', value: `${Math.round(avg * 100)}%` },
          { label: 'perfectos', value: `${perfect}/${results.length}` },
          { label: 'próximo repaso', value: nextDue ? formatInterval(nextDue) : '…' },
        ]}
        againTo={lesson ? `/gramatica/${lesson.id}` : '/gramatica'}
        againLabel={lesson ? 'Volver a la lección' : 'Volver a gramática'}
      >
        {missed.length > 0 && (
          <div>
            <p className="eyebrow mb-3">Para revisar</p>
            <ul className="divide-y divide-line rounded-2xl border border-line">
              {missed.map((r, i) => (
                <li key={i} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <span>{r.answer}</span>
                  <span className="shrink-0 font-mono text-xs text-bad">{Math.round(r.score * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Summary>
    )
  }

  const current = queue[index]
  return (
    <>
      <SessionHeader
        done={index}
        total={queue.length}
        exitTo={lesson ? `/gramatica/${lesson.id}` : '/gramatica'}
        title={lesson ? lesson.title : 'Repaso de gramática'}
      />
      <ExerciseStep
        key={index}
        exercise={current.exercise}
        onDone={(score, answer) => {
          setResults((r) => [...r, { lessonId: current.lessonId, exercise: current.exercise, score, answer }])
          setIndex((i) => i + 1)
        }}
      />
    </>
  )
}

/** Mezcla, pero deja los "completar" primero: van de lo fácil a lo difícil. */
function shuffleKeepingOrder(exercises: GrammarExercise[]): GrammarExercise[] {
  const order: GrammarExercise['t'][] = ['fill', 'build', 'transform', 'translate']
  return order.flatMap((t) => shuffle(exercises.filter((e) => e.t === t)))
}

const TYPE_LABEL: Record<GrammarExercise['t'], string> = {
  fill: 'Completa',
  build: 'Arma la frase',
  transform: 'Transforma',
  translate: 'Traduce',
}

function fullSentence(ex: GrammarExercise, typed: string): string {
  return ex.t === 'fill' ? ex.text.replace('___', typed) : typed
}

function ExerciseStep({ exercise, onDone }: { exercise: GrammarExercise; onDone: (score: number, answer: string) => void }) {
  const answers = useMemo(() => exerciseAnswers(exercise), [exercise])
  const typing = useTyping(answers, exercise.t === 'fill' ? {} : { skip: PUNCTUATION })
  const { say } = useSpeak()
  const { autoSpeak } = useSettings()
  const done = isDone(typing.state)
  const sent = useRef(false)
  const chips = useMemo(() => (exercise.t === 'build' ? scrambled(exercise.en) : []), [exercise])

  useEffect(() => {
    if (done && autoSpeak) say(fullSentence(exercise, typing.state.typed))
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = async () => {
    if (!done || sent.current) return
    sent.current = true
    const s: TypingState = typing.state
    const score = accuracy(s)
    await db.attempts.add({
      itemId: `g:${exercise.t}:${fold(answers[0]).slice(0, 40)}`,
      mode: 'grammar',
      errors: s.errors,
      hints: s.hints,
      ms: elapsedMs(s),
      at: Date.now(),
    })
    onDone(score, fullSentence(exercise, s.typed))
  }

  // Palabras ya usadas en "armar la frase".
  const typedWords = fold(typing.state.typed).replace(/[.?!,]/g, '').split(' ')
  const completeWords = done ? typedWords : typedWords.slice(0, -1)
  const used = (() => {
    const pool = [...completeWords]
    return chips.map((c) => {
      const i = pool.indexOf(fold(c))
      if (i >= 0) pool.splice(i, 1)
      return i >= 0
    })
  })()

  const longest = Math.max(...answers.map((a) => a.length))
  const size = exercise.t === 'fill' ? 'xl' : longest > 28 ? 'md' : 'lg'

  return (
    <div className="flex flex-1 animate-rise flex-col">
      <div className="text-center">
        <p className="eyebrow">{TYPE_LABEL[exercise.t]}</p>

        {exercise.t === 'fill' && (
          <>
            <p className="mt-6 text-3xl leading-snug sm:text-4xl">
              {exercise.text.split('___')[0]}
              <span className={`mx-1 inline-block min-w-16 border-b-2 ${done ? 'border-accent text-accent' : 'border-line-strong text-transparent'}`}>
                {done ? typing.state.typed : '·'}
              </span>
              {exercise.text.split('___')[1]}
            </p>
            {(exercise.hint || exercise.es) && (
              <p className="mt-4 text-base text-muted">
                {exercise.hint && <span className="font-mono text-accent">({exercise.hint}) </span>}
                {exercise.es}
              </p>
            )}
          </>
        )}

        {(exercise.t === 'build' || exercise.t === 'translate') && <p className="display mt-6 text-4xl sm:text-5xl">{exercise.es}</p>}

        {exercise.t === 'transform' && (
          <>
            <p className="mt-6 font-mono text-2xl sm:text-3xl">{exercise.from}</p>
            <div className="mt-4">
              <Tag tone="accent">{exercise.instr}</Tag>
            </div>
          </>
        )}

        {exercise.t === 'build' && (
          <div className="mx-auto mt-8 flex max-w-2xl flex-wrap justify-center gap-2">
            {chips.map((c, i) => (
              <span
                key={i}
                className={`rounded-xl border px-3 py-1.5 font-mono text-base transition-all duration-200 ${
                  used[i] ? 'border-line text-faint line-through opacity-40' : 'border-line-strong bg-raised text-fg'
                }`}
              >
                {c}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="my-12">
        <TypingField
          label="Escribe la respuesta"
          state={typing.state}
          onPress={typing.press}
          onHint={typing.hint}
          onReveal={typing.reveal}
          onContinue={finish}
          size={size}
        />
      </div>

      <div className="flex min-h-28 flex-col items-center gap-5">
        {done ? (
          <div className="flex animate-rise flex-col items-center gap-5 text-center">
            {typing.state.missed.length === 0 ? <Tag tone="ok">Perfecto</Tag> : <Tag tone="bad">{typing.state.errors + typing.state.hints} {typing.state.errors + typing.state.hints === 1 ? "fallo" : "fallos"}</Tag>}
            {exercise.t === 'fill' && <p className="text-xl">{fullSentence(exercise, typing.state.typed)}</p>}
            <div className="flex items-center gap-3">
              <SpeakButton text={fullSentence(exercise, typing.state.typed)} withSlow />
              <Button variant="primary" onClick={finish}>
                Siguiente <IconArrowRight size={16} />
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" size="sm" onClick={typing.reveal}>
            Mostrar respuesta
          </Button>
        )}
      </div>

      <Shortcuts
        items={[
          ['Tab', 'pista'],
          ['Esc', 'mostrar'],
          ['Enter', 'siguiente'],
        ]}
      />
    </div>
  )
}
