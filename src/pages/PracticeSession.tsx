import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import { SessionHeader } from '../components/SessionHeader'
import { Shortcuts } from '../components/Shortcuts'
import { SpeakButton } from '../components/SpeakButton'
import { Summary } from '../components/Summary'
import { ResultTag } from '../components/ResultTag'
import { TypingField } from '../components/TypingField'
import { Button } from '../components/ui'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { useSettings } from '../hooks/useSettings'
import { useSpeak } from '../hooks/useSpeak'
import { useTyping } from '../hooks/useTyping'
import { db } from '../lib/db'
import { misses } from '../lib/migrations'
import { shuffle } from '../lib/random'
import { elapsedMs, isDone, realErrors, typoCount, type TypingState } from '../lib/typing'
import type { Item } from '../lib/types'
import { TYPING_MODES, type Source, type TypingMode } from './modes'

/** Elige las palabras de la sesión según la fuente. */
async function pickItems(source: Source, n: number): Promise<Item[]> {
  if (source === 'dificiles') {
    const attempts = await db.attempts.where('at').above(Date.now() - 30 * 864e5).toArray()
    const score = new Map<string, number>()
    for (const a of attempts) {
      if (a.itemId.startsWith('s:') || a.itemId.startsWith('g:')) continue
      score.set(a.itemId, (score.get(a.itemId) ?? 0) + misses(a, 2))
    }
    const ids = [...score.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id)
    const items = (await db.items.bulkGet(ids)).filter((i): i is Item => Boolean(i))
    if (items.length >= 3) return shuffle(items)
  }
  if (source === 'aprendidas' || source === 'dificiles') {
    const ids = (await db.cards.toCollection().primaryKeys()) as string[]
    if (ids.length >= 5) {
      const items = (await db.items.bulkGet(shuffle(ids).slice(0, n))).filter((i): i is Item => Boolean(i))
      return items
    }
  }
  if (source === 'todas') return shuffle(await db.items.toArray()).slice(0, n)
  // Si aún no hay suficientes aprendidas, usa las primeras del orden de aprendizaje.
  return shuffle(await db.items.orderBy('rank').limit(n).toArray())
}

interface Result {
  item: Item
  errors: number
  hints: number
  ms: number
  chars: number
}

export function PracticeSession() {
  const [params] = useSearchParams()
  const mode = (params.get('modo') as TypingMode) ?? 'es-en'
  const source = (params.get('fuente') as Source) ?? 'aprendidas'
  const size = Number(params.get('n') ?? 15)
  const [items, setItems] = useState<Item[] | null>(null)
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Result[]>([])

  useActivityTimer('typing', items !== null && index < (items?.length ?? 0))

  useEffect(() => {
    void pickItems(source, size).then(setItems)
  }, [source, size])

  if (!items) return null

  if (index >= items.length) {
    const chars = results.reduce((a, r) => a + r.chars, 0)
    const ms = results.reduce((a, r) => a + r.ms, 0)
    const clean = results.filter((r) => r.errors + r.hints === 0).length
    const wpm = ms > 0 ? Math.round(chars / 5 / (ms / 60000)) : 0
    const hard = results.filter((r) => r.errors + r.hints > 0).sort((a, b) => b.errors + b.hints - (a.errors + a.hints))
    return (
      <Summary
        title={clean === results.length ? 'Sin errores' : 'Sesión completa'}
        stats={[
          { label: 'sin errores', value: `${clean}/${results.length}` },
          { label: 'palabras por min', value: wpm },
          { label: 'tiempo', value: `${Math.max(1, Math.round(ms / 60000))} min` },
        ]}
        againTo="/escritura"
      >
        {hard.length > 0 && (
          <div>
            <p className="eyebrow mb-3">Con errores</p>
            <ul className="divide-y divide-line rounded-2xl border border-line">
              {hard.map((r) => (
                <li key={r.item.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span>
                    <span className="font-mono">{r.item.en}</span>
                    <span className="ml-3 text-muted">{r.item.es}</span>
                  </span>
                  <span className="font-mono text-xs text-bad">
                    {r.errors} {r.errors === 1 ? 'error' : 'errores'}
                    {r.hints > 0 && ` · ${r.hints} pista${r.hints > 1 ? 's' : ''}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Summary>
    )
  }

  const item = items[index]
  const label = TYPING_MODES.find((m) => m.value === mode)?.label ?? 'Escritura'

  return (
    <>
      <SessionHeader done={index} total={items.length} exitTo="/escritura" title={label} />
      <PracticeStep
        key={`${index}-${item.id}`}
        item={item}
        mode={mode}
        onDone={(r) => {
          setResults((rs) => [...rs, r])
          setIndex((i) => i + 1)
        }}
      />
    </>
  )
}

/* ---------- Un ejercicio ---------- */

function answersEn(item: Item) {
  return [item.en, ...(item.enAlt ?? [])]
}
function answersEs(item: Item) {
  return [item.es, ...(item.esAlt ?? [])]
}

function PracticeStep({ item, mode, onDone }: { item: Item; mode: TypingMode; onDone: (r: Result) => void }) {
  // En "ambos" hay dos fases: copiar en inglés y luego escribir en español.
  const [phase, setPhase] = useState<0 | 1>(0)
  const first = useRef<TypingState | null>(null)

  const finish = async (last: TypingState) => {
    const states = first.current ? [first.current, last] : [last]
    const errors = states.reduce((a, s) => a + realErrors(s), 0)
    const typos = states.reduce((a, s) => a + typoCount(s), 0)
    const hints = states.reduce((a, s) => a + s.hints, 0)
    const ms = states.reduce((a, s) => a + elapsedMs(s), 0)
    const chars = states.reduce((a, s) => a + s.typed.length, 0)
    await db.attempts.add({ itemId: item.id, mode, errors, typos, hints, ms, at: Date.now() })
    onDone({ item, errors, hints, ms, chars })
  }

  if (mode === 'both' && phase === 0) {
    return (
      <Exercise
        key="en"
        item={item}
        prompt={<PromptWord eyebrow="Copia en inglés" text={item.es} small />}
        answers={[item.en]}
        reveal="faint"
        speakOnStart
        onComplete={(s) => {
          first.current = s
          setPhase(1)
        }}
      />
    )
  }

  const config = {
    'es-en': { prompt: <PromptWord eyebrow="Escribe en inglés" text={item.es} />, answers: answersEn(item), reveal: 'hidden' as const },
    'en-es': { prompt: <PromptWord eyebrow="Escribe en español" text={item.en} mono />, answers: answersEs(item), reveal: 'hidden' as const },
    copy: { prompt: <PromptWord eyebrow="Copia" text={item.es} small />, answers: [item.en], reveal: 'faint' as const },
    listen: { prompt: <PromptWord eyebrow="Escucha y escribe" text="" />, answers: answersEn(item), reveal: 'hidden' as const },
    both: { prompt: <PromptWord eyebrow="Ahora en español" text={item.en} mono />, answers: answersEs(item), reveal: 'hidden' as const },
  }[mode]

  return (
    <Exercise
      key="main"
      item={item}
      prompt={config.prompt}
      answers={config.answers}
      reveal={config.reveal}
      speakOnStart={mode === 'listen' || mode === 'en-es' || mode === 'copy'}
      showMeaningWhenDone={mode === 'listen'}
      onComplete={finish}
      waitForEnter
    />
  )
}

function PromptWord({ eyebrow, text, mono = false, small = false }: { eyebrow: string; text: string; mono?: boolean; small?: boolean }) {
  return (
    <div className="text-center">
      <p className="eyebrow">{eyebrow}</p>
      {text && (
        <p
          className={`mt-5 ${mono ? 'font-mono text-4xl tracking-tight sm:text-5xl' : small ? 'text-2xl text-muted' : 'display text-5xl sm:text-6xl'}`}
        >
          {text}
        </p>
      )}
    </div>
  )
}

function Exercise({
  item,
  prompt,
  answers,
  reveal,
  speakOnStart = false,
  showMeaningWhenDone = false,
  waitForEnter = false,
  onComplete,
}: {
  item: Item
  prompt: ReactNode
  answers: string[]
  reveal: 'hidden' | 'faint'
  speakOnStart?: boolean
  showMeaningWhenDone?: boolean
  waitForEnter?: boolean
  onComplete: (s: TypingState) => void
}) {
  const typing = useTyping(answers)
  const { say } = useSpeak()
  const { autoSpeak } = useSettings()
  const done = isDone(typing.state)
  const sent = useRef(false)
  // Si el ejercicio pide escribir el inglés sin verlo, el audio solo se ofrece al terminar.
  const canHear = speakOnStart || done

  useEffect(() => {
    if (speakOnStart) say(item.en)
  }, [speakOnStart, say, item.en])

  const complete = () => {
    if (sent.current) return
    sent.current = true
    onComplete(typing.state)
  }

  // Sin esperar Enter: pasa solo tras un instante (fase intermedia de "ambos").
  useEffect(() => {
    if (!done) return
    if (autoSpeak && !speakOnStart) say(item.en)
    if (!waitForEnter) {
      const t = setTimeout(complete, 450)
      return () => clearTimeout(t)
    }
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const longest = Math.max(...answers.map((a) => a.length))

  return (
    <div className="flex flex-1 animate-rise flex-col">
      {prompt}
      <div className="my-14">
        <TypingField
          label="Escribe la respuesta"
          state={typing.state}
          onPress={typing.press}
          onHint={typing.hint}
          onReveal={typing.reveal}
          onTypo={typing.markTypo}
          onContinue={complete}
          onReplay={canHear ? (slow) => say(item.en, { slow }) : undefined}
          reveal={reveal}
          size={longest > 14 ? 'lg' : 'xl'}
        />
      </div>

      <div className="flex min-h-32 flex-col items-center gap-5">
        {done && waitForEnter ? (
          <div className="flex animate-rise flex-col items-center gap-5 text-center">
            <ResultTag state={typing.state} />
            {showMeaningWhenDone && <p className="text-xl text-muted">{item.es}</p>}
            <div className="flex items-center gap-3">
              <SpeakButton text={item.en} withSlow />
              <Button variant="primary" onClick={complete}>
                Siguiente <IconArrowRight size={16} />
              </Button>
            </div>
          </div>
        ) : (
          !done && canHear && <SpeakButton text={item.en} withSlow />
        )}
      </div>

      <Shortcuts
        items={[
          ...(canHear ? ([['↑', 'escuchar'], ['↓', 'lento']] as [string, string][]) : []),
          ['Tab', 'pista'],
          ['Esc', 'mostrar'],
          ['Enter', 'siguiente'],
        ]}
      />
    </div>
  )
}
