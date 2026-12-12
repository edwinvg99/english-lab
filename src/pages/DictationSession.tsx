import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IconArrowRight, IconSpeaker, IconTurtle } from '../components/icons'
import { SessionHeader } from '../components/SessionHeader'
import { Shortcuts } from '../components/Shortcuts'
import { Summary } from '../components/Summary'
import { ResultTag } from '../components/ResultTag'
import { TypingField } from '../components/TypingField'
import { Button, IconButton } from '../components/ui'
import { sentencesFor } from '../data/sentences'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { useSpeak } from '../hooks/useSpeak'
import { useTyping } from '../hooks/useTyping'
import { db } from '../lib/db'
import { shuffle } from '../lib/random'
import { elapsedMs, isDone, PUNCTUATION, realErrors, typoCount } from '../lib/typing'
import type { Sentence } from '../lib/types'
import { DICTATION_LABEL, type DictationLevel } from './modes'

interface Result {
  sentence: Sentence
  errors: number
  hints: number
  ms: number
  chars: number
}

export function DictationSession() {
  const [params] = useSearchParams()
  const level = (params.get('nivel') as DictationLevel) ?? 'A1'
  const size = Number(params.get('n') ?? 8)
  const sentences = useMemo(() => shuffle(sentencesFor(level)).slice(0, size), [level, size])
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Result[]>([])

  useActivityTimer('dictation', index < sentences.length)

  if (index >= sentences.length) {
    const chars = results.reduce((a, r) => a + r.chars, 0)
    const misses = results.reduce((a, r) => a + r.errors + r.hints, 0)
    const ms = results.reduce((a, r) => a + r.ms, 0)
    const accuracy = chars ? Math.max(0, Math.round(((chars - misses) / chars) * 100)) : 100
    return (
      <Summary
        title={accuracy >= 95 ? 'Oído fino' : 'Dictado completo'}
        subtitle="El dictado entrena a la vez la escucha y la ortografía. Repite las frases difíciles en voz alta."
        stats={[
          { label: 'frases', value: results.length },
          { label: 'precisión', value: `${accuracy}%` },
          { label: 'tiempo', value: `${Math.max(1, Math.round(ms / 60000))} min` },
        ]}
        againTo="/dictado"
      >
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {results.map((r) => (
            <li key={r.sentence.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm">{r.sentence.en}</p>
                <span className={`shrink-0 font-mono text-xs ${r.errors + r.hints ? 'text-bad' : 'text-ok'}`}>
                  {r.errors + r.hints ? r.errors + r.hints : '✓'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted">{r.sentence.es}</p>
            </li>
          ))}
        </ul>
      </Summary>
    )
  }

  const sentence = sentences[index]
  return (
    <>
      <SessionHeader done={index} total={sentences.length} exitTo="/dictado" title={`Dictado ${DICTATION_LABEL[level]}`} />
      <DictationStep
        key={sentence.id}
        sentence={sentence}
        onDone={(r) => {
          setResults((rs) => [...rs, r])
          setIndex((i) => i + 1)
        }}
      />
    </>
  )
}

function DictationStep({ sentence, onDone }: { sentence: Sentence; onDone: (r: Result) => void }) {
  const typing = useTyping([sentence.en], { skip: PUNCTUATION })
  const { say, speaking } = useSpeak()
  const done = isDone(typing.state)
  const sent = useRef(false)
  const [plays, setPlays] = useState(0)

  const play = (slow = false) => {
    setPlays((n) => n + 1)
    say(sentence.en, { slow })
  }

  // La palabra donde va el cursor, para escucharla sola y lento.
  const currentWord = (() => {
    const pos = typing.state.typed.length
    const text = sentence.en
    const start = text.lastIndexOf(' ', pos - 1) + 1
    const end = text.indexOf(' ', pos)
    return text.slice(start, end === -1 ? undefined : end).replace(/[.,!?;:]/g, '')
  })()

  // Reproduce la frase al mostrarla.
  useEffect(() => {
    const t = setTimeout(() => play(), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const complete = async () => {
    if (sent.current || !done) return
    sent.current = true
    const s = typing.state
    const r = { sentence, errors: realErrors(s), hints: s.hints, ms: elapsedMs(s), chars: s.typed.length }
    await db.attempts.add({ itemId: `s:${sentence.id}`, mode: 'dictation', errors: r.errors, typos: typoCount(s), hints: r.hints, ms: r.ms, at: Date.now() })
    onDone(r)
  }

  return (
    <div className="flex flex-1 animate-rise flex-col">
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="eyebrow">Escucha y escribe la frase</p>
        <div className="flex gap-3">
          <IconButton label="Repetir" active={speaking} onClick={() => play()} className="!size-14">
            <IconSpeaker size={22} />
          </IconButton>
          <IconButton label="Repetir lento" onClick={() => play(true)} className="!size-14">
            <IconTurtle size={22} />
          </IconButton>
          {!done && (
            <Button variant="ghost" onClick={() => say(currentWord, { slow: true })} className="!h-14">
              Solo esta palabra
            </Button>
          )}
        </div>
        <p className="text-xs text-faint">
          {plays <= 1 ? 'No hace falta escribir puntos ni comas.' : `Escuchada ${plays} veces`} · Tras 3 intentos en una letra, se muestra sola.
        </p>
      </div>

      <div className="my-14">
        <TypingField
          label="Escribe lo que escuchas"
          state={typing.state}
          onPress={typing.press}
          onHint={typing.hint}
          onReveal={typing.reveal}
          onTypo={typing.markTypo}
          onContinue={complete}
          onReplay={play}
          size="md"
        />
      </div>

      <div className="flex min-h-28 flex-col items-center gap-5">
        {done && (
          <div className="flex animate-rise flex-col items-center gap-5 text-center">
            <ResultTag state={typing.state} />
            <p className="text-lg text-muted">{sentence.es}</p>
            <Button variant="primary" onClick={complete}>
              Siguiente <IconArrowRight size={16} />
            </Button>
          </div>
        )}
      </div>

      <Shortcuts
        items={[
          ['↑', 'repetir'],
          ['↓', 'lento'],
          ['Tab', 'pista'],
          ['Esc', 'mostrar'],
          ['Enter', 'siguiente'],
        ]}
      />
    </div>
  )
}
