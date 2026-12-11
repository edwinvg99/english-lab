import { useCallback, useEffect, useRef, useState } from 'react'
import { IconSpeaker } from '../components/icons'
import { SessionHeader } from '../components/SessionHeader'
import { Shortcuts } from '../components/Shortcuts'
import { Button, ButtonLink, ProgressBar } from '../components/ui'
import { GRAMMAR_QUESTIONS, LISTENING_QUESTIONS, PSEUDO_WORDS, VOCAB_BANDS } from '../data/levelTest'
import { useSpeak } from '../hooks/useSpeak'
import { db } from '../lib/db'
import { composite, estimateVocab, LEVEL_NOTE, levelFrom, MAX_VOCAB, type VocabAnswer } from '../lib/level'
import { shuffle } from '../lib/random'
import { speechSupported } from '../lib/speech'
import type { LevelTest } from '../lib/types'

type Step =
  | { kind: 'vocab'; word: string; band: number | null }
  | { kind: 'grammar' | 'listening'; prompt: string; options: string[]; answer: string }

function buildSteps(): Step[] {
  const vocab: Step[] = shuffle([
    ...VOCAB_BANDS.flatMap((b, i) => b.words.map((word) => ({ kind: 'vocab' as const, word, band: i }))),
    ...PSEUDO_WORDS.map((word) => ({ kind: 'vocab' as const, word, band: null })),
  ])
  const grammar: Step[] = GRAMMAR_QUESTIONS.map((q) => ({
    kind: 'grammar',
    prompt: q.prompt,
    options: shuffle(q.options),
    answer: q.options[0],
  }))
  const listening: Step[] = speechSupported()
    ? LISTENING_QUESTIONS.map((q) => ({ kind: 'listening', prompt: q.prompt, options: shuffle(q.options), answer: q.options[0] }))
    : []
  return [...vocab, ...grammar, ...listening]
}

const SECTION: Record<Step['kind'], { title: string; hint: string }> = {
  vocab: { title: 'Vocabulario', hint: '¿Conoces esta palabra? Responde con honestidad: algunas son inventadas.' },
  grammar: { title: 'Gramática', hint: 'Elige la opción correcta.' },
  listening: { title: 'Escucha', hint: '¿Qué frase escuchaste?' },
}

export function LevelTestSession() {
  const [steps] = useState(buildSteps)
  const [index, setIndex] = useState(0)
  const [vocab, setVocab] = useState<VocabAnswer[]>([])
  const [hits, setHits] = useState({ grammar: 0, listening: 0 })
  const [result, setResult] = useState<LevelTest | null>(null)
  const saved = useRef(false)

  const step = steps[index]

  const finish = useCallback(
    async (vocabAnswers: VocabAnswer[], h: { grammar: number; listening: number }) => {
      if (saved.current) return
      saved.current = true
      const listenTotal = steps.filter((s) => s.kind === 'listening').length
      const { size } = estimateVocab(vocabAnswers)
      const scores = {
        vocabulary: size / MAX_VOCAB,
        grammar: h.grammar / GRAMMAR_QUESTIONS.length,
        listening: listenTotal ? h.listening / listenTotal : null,
      }
      const score = composite(scores)
      const test: LevelTest = {
        at: Date.now(),
        scores: { vocabulary: scores.vocabulary, grammar: scores.grammar, listening: scores.listening ?? -1 },
        vocabSize: size,
        level: levelFrom(score),
      }
      await db.levelTests.add(test)
      setResult(test)
    },
    [steps],
  )

  const advance = (nextVocab: VocabAnswer[], nextHits: typeof hits) => {
    if (index + 1 >= steps.length) void finish(nextVocab, nextHits)
    else setIndex(index + 1)
  }

  const answerVocab = (yes: boolean) => {
    if (step.kind !== 'vocab') return
    const next = [...vocab, { word: step.word, band: step.band, yes }]
    setVocab(next)
    advance(next, hits)
  }

  const answerChoice = (option: string) => {
    if (step.kind === 'vocab') return
    const next = { ...hits, [step.kind]: hits[step.kind] + (option === step.answer ? 1 : 0) }
    setHits(next)
    advance(vocab, next)
  }

  if (result) return <Result test={result} />

  return (
    <div className="flex min-h-[calc(100dvh-6rem)] flex-col">
      <SessionHeader done={index} total={steps.length} exitTo="/nivel" title={`Prueba de nivel · ${SECTION[step.kind].title}`} />
      <div className="flex flex-1 flex-col items-center justify-center pb-16">
        <p className="eyebrow mb-10 text-center">{SECTION[step.kind].hint}</p>
        {step.kind === 'vocab' ? (
          <VocabStep key={index} word={step.word} onAnswer={answerVocab} />
        ) : (
          <ChoiceStep key={index} step={step} onAnswer={answerChoice} />
        )}
      </div>
      <Shortcuts
        items={
          step.kind === 'vocab'
            ? [
                ['S', 'la conozco'],
                ['N', 'no la conozco'],
              ]
            : [['1–3', 'elegir']]
        }
      />
    </div>
  )
}

function VocabStep({ word, onAnswer }: { word: string; onAnswer: (yes: boolean) => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 's' || k === 'arrowright') onAnswer(true)
      if (k === 'n' || k === 'arrowleft') onAnswer(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onAnswer])

  return (
    <div className="flex flex-col items-center animate-rise">
      <p className="mb-14 font-mono text-5xl tracking-tight sm:text-7xl">{word}</p>
      <div className="flex gap-3">
        <Button size="lg" onClick={() => onAnswer(false)} className="min-w-36">
          No la conozco
        </Button>
        <Button size="lg" variant="primary" onClick={() => onAnswer(true)} className="min-w-36">
          Sí, la conozco
        </Button>
      </div>
    </div>
  )
}

function ChoiceStep({
  step,
  onAnswer,
}: {
  step: Extract<Step, { kind: 'grammar' | 'listening' }>
  onAnswer: (option: string) => void
}) {
  const { say, speaking } = useSpeak()
  const listening = step.kind === 'listening'

  useEffect(() => {
    if (!listening) return
    const t = setTimeout(() => say(step.prompt), 350)
    return () => clearTimeout(t)
  }, [listening, say, step.prompt])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key)
      if (n >= 1 && n <= step.options.length) onAnswer(step.options[n - 1])
      if (listening && (e.key === 'ArrowUp' || e.key === ' ')) {
        e.preventDefault()
        say(step.prompt)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, onAnswer, listening, say])

  return (
    <div className="w-full max-w-2xl animate-rise">
      {listening ? (
        <div className="mb-10 flex justify-center">
          <button
            onClick={() => say(step.prompt)}
            aria-label="Escuchar otra vez"
            className={`flex size-20 items-center justify-center rounded-full border transition-colors ${
              speaking ? 'border-accent/50 bg-accent-soft text-accent' : 'border-line-strong text-fg hover:border-accent/50'
            }`}
          >
            <IconSpeaker size={26} />
          </button>
        </div>
      ) : (
        <p className="mb-10 text-center text-3xl leading-snug sm:text-4xl">
          {step.prompt.split('___').map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && <span className="mx-1 inline-block w-20 border-b-2 border-accent align-baseline" />}
            </span>
          ))}
        </p>
      )}
      <div className="grid gap-2">
        {step.options.map((o, i) => (
          <button
            key={o}
            onClick={() => onAnswer(o)}
            className="flex items-center gap-4 rounded-xl border border-line bg-surface px-5 py-4 text-left text-lg transition-colors hover:border-accent/50 hover:bg-accent-soft"
          >
            <span className="font-mono text-sm text-faint">{i + 1}</span>
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

function Result({ test }: { test: LevelTest }) {
  const areas: [string, number][] = [
    ['Vocabulario', test.scores.vocabulary],
    ['Gramática', test.scores.grammar],
  ]
  if (test.scores.listening >= 0) areas.push(['Escucha', test.scores.listening])
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-xl flex-col justify-center py-10 animate-rise">
      <p className="eyebrow mb-4">Tu nivel estimado</p>
      <p className="display text-8xl text-accent">{test.level}</p>
      <p className="mt-5 text-lg leading-relaxed text-muted">{LEVEL_NOTE[test.level]}</p>

      <div className="mt-10 space-y-5">
        <div className="flex items-baseline justify-between border-b border-line pb-4">
          <span className="text-muted">Palabras que conoces (aprox.)</span>
          <span className="font-mono text-2xl tabular-nums">
            {test.vocabSize >= MAX_VOCAB ? `${MAX_VOCAB.toLocaleString('es')}+` : test.vocabSize.toLocaleString('es')}
          </span>
        </div>
        {areas.map(([label, value]) => (
          <div key={label}>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-muted">{label}</span>
              <span className="font-mono tabular-nums">{Math.round(value * 100)}%</span>
            </div>
            <ProgressBar value={value} />
          </div>
        ))}
      </div>

      <p className="mt-8 text-sm text-faint">
        Es una estimación rápida, no un certificado. Repítela cada mes para ver tu evolución con el mismo criterio.
      </p>
      <div className="mt-8 flex gap-3">
        <ButtonLink to="/nivel" variant="primary">
          Ver evolución
        </ButtonLink>
        <ButtonLink to="/">Ir a Hoy</ButtonLink>
      </div>
    </div>
  )
}
