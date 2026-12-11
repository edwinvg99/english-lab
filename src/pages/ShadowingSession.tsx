import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IconArrowRight, IconMic, IconSpeaker, IconStop, IconTurtle } from '../components/icons'
import { SessionHeader } from '../components/SessionHeader'
import { Shortcuts } from '../components/Shortcuts'
import { Summary } from '../components/Summary'
import { Button, IconButton, Tag } from '../components/ui'
import { SENTENCES } from '../data/sentences'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { useSettings } from '../hooks/useSettings'
import { useSpeak } from '../hooks/useSpeak'
import { compareSpeech, tokens, type WordMatch } from '../lib/compare'
import { db } from '../lib/db'
import { shuffle } from '../lib/random'
import { listen, recognitionSupported } from '../lib/recognition'
import { soundError, soundSuccess } from '../lib/sound'
import type { ShadowSource } from './modes'
import { HoverText } from '../components/HoverText'

interface Line {
  id: string
  en: string
  es: string
}

async function loadLines(source: ShadowSource, n: number): Promise<Line[]> {
  if (source === 'frases') {
    const chunks = (await db.items.toArray()).filter((i) => i.kind === 'chunk')
    return shuffle(chunks.filter((i) => i.example))
      .slice(0, n)
      .map((i) => ({ id: i.id, en: i.example!, es: i.exampleEs ?? i.es }))
  }
  return shuffle(SENTENCES.filter((s) => s.level === source)).slice(0, n)
}

/** Guarda cuántas veces no se reconoció cada palabra. */
async function recordMisses(words: WordMatch[]) {
  const missed = words.filter((w) => !w.ok).flatMap((w) => tokens(w.word))
  if (!missed.length) return
  const row = await db.kv.get('shadowMisses')
  const map = { ...((row?.value as Record<string, number>) ?? {}) }
  for (const w of missed) map[w] = (map[w] ?? 0) + 1
  await db.kv.put({ key: 'shadowMisses', value: map })
}

interface Result {
  line: Line
  score: number
  tries: number
}

export function ShadowingSession() {
  const [params] = useSearchParams()
  const source = (params.get('fuente') as ShadowSource) ?? 'A1'
  const showText = params.get('texto') !== 'no'
  const [lines, setLines] = useState<Line[] | null>(null)
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Result[]>([])

  useActivityTimer('speaking', lines !== null && index < (lines?.length ?? 0))

  useEffect(() => {
    void loadLines(source, 8).then(setLines)
  }, [source])

  if (!lines) return null

  if (index >= lines.length) {
    const avg = results.reduce((a, r) => a + r.score, 0) / Math.max(1, results.length)
    return (
      <Summary
        title={avg >= 0.9 ? 'Muy claro' : 'Buena práctica'}
        subtitle="Hablar en voz alta todos los días es lo que más acelera la fluidez. Repite mañana las frases que te costaron."
        stats={[
          { label: 'frases', value: results.length },
          { label: 'entendido', value: `${Math.round(avg * 100)}%` },
          { label: 'intentos', value: results.reduce((a, r) => a + r.tries, 0) },
        ]}
        againTo="/hablar"
      >
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {results.map((r) => (
            <li key={r.line.id} className="flex items-start justify-between gap-4 px-4 py-3">
              <div>
                <p className="text-sm">{r.line.en}</p>
                <p className="mt-0.5 text-xs text-muted">{r.line.es}</p>
              </div>
              <span className={`shrink-0 font-mono text-xs ${r.score >= 0.9 ? 'text-ok' : 'text-bad'}`}>{Math.round(r.score * 100)}%</span>
            </li>
          ))}
        </ul>
      </Summary>
    )
  }

  const line = lines[index]
  return (
    <>
      <SessionHeader done={index} total={lines.length} exitTo="/hablar" title="Shadowing" />
      <ShadowStep
        key={line.id}
        line={line}
        showText={showText}
        onDone={(r) => {
          setResults((rs) => [...rs, r])
          setIndex((i) => i + 1)
        }}
      />
    </>
  )
}

type Phase = 'ready' | 'recording' | 'result'

function ShadowStep({ line, showText, onDone }: { line: Line; showText: boolean; onDone: (r: Result) => void }) {
  const { say, speaking } = useSpeak()
  const { soundVolume } = useSettings()
  const supported = recognitionSupported()
  const [phase, setPhase] = useState<Phase>('ready')
  const [heard, setHeard] = useState('')
  const [error, setError] = useState('')
  const [match, setMatch] = useState<{ words: WordMatch[]; score: number } | null>(null)
  const [best, setBest] = useState(0)
  const [tries, setTries] = useState(0)
  const stopRef = useRef<() => void>(() => {})
  const sent = useRef(false)

  useEffect(() => {
    const t = setTimeout(() => say(line.en), 350)
    return () => {
      clearTimeout(t)
      stopRef.current()
    }
  }, [line.en, say])

  const record = useCallback(() => {
    if (phase === 'recording') {
      stopRef.current()
      return
    }
    setError('')
    setHeard('')
    setPhase('recording')
    let got = ''
    stopRef.current = listen({
      onInterim: setHeard,
      onResult: (text) => {
        got = text
      },
      onError: setError,
      onEnd: () => {
        const r = compareSpeech(line.en, got)
        setHeard(got)
        setMatch(r)
        setTries((n) => n + 1)
        setBest((b) => Math.max(b, r.score))
        setPhase('result')
        if (got) {
          if (r.score >= 0.9) soundSuccess(soundVolume, r.score === 1)
          else soundError(soundVolume)
          void recordMisses(r.words)
        }
      },
    })
  }, [phase, line.en, soundVolume])

  const finish = useCallback(
    async (selfScore?: number) => {
      if (sent.current) return
      sent.current = true
      const score = selfScore ?? best
      await db.attempts.add({
        itemId: `sh:${line.id}`,
        mode: 'shadowing',
        errors: match ? match.words.filter((w) => !w.ok).length : 0,
        hints: 0,
        ms: 0,
        at: Date.now(),
      })
      onDone({ line, score, tries: Math.max(1, tries) })
    },
    [best, line, match, onDone, tries],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'Space') {
        e.preventDefault()
        if (supported) record()
      } else if (e.key === 'Enter' && phase === 'result') {
        e.preventDefault()
        void finish()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        say(line.en)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        say(line.en, { slow: true })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [record, finish, phase, say, line.en, supported])

  const revealText = showText || phase === 'result'

  return (
    <div className="flex flex-1 animate-rise flex-col">
      <div className="flex flex-col items-center text-center">
        <p className="eyebrow">{phase === 'recording' ? 'Te escucho…' : 'Escucha y repite'}</p>
        <div className="mt-8 min-h-28 max-w-3xl">
          {revealText ? (
            <p className="text-3xl leading-snug sm:text-[2.6rem]">
              {match
                ? match.words.map((w, i) => (
                    <span key={i} className={w.ok ? 'text-ok' : 'text-bad underline decoration-bad/50 decoration-2 underline-offset-8'}>
                      {w.word}{' '}
                    </span>
                  ))
                : <HoverText text={line.en} />}
            </p>
          ) : (
            <p className="text-lg text-faint">Texto oculto: escucha con atención</p>
          )}
          {revealText && <p className="mt-4 text-base text-muted">{line.es}</p>}
        </div>

        <div className="mt-8 flex items-center gap-3">
          <IconButton label="Escuchar" active={speaking} onClick={() => say(line.en)} className="!size-12">
            <IconSpeaker size={20} />
          </IconButton>
          {supported && (
            <button
              onClick={record}
              aria-label={phase === 'recording' ? 'Detener' : 'Hablar'}
              className={`relative flex size-20 items-center justify-center rounded-full transition-all duration-300 ${
                phase === 'recording' ? 'bg-bad text-bg' : 'bg-accent text-bg hover:scale-105'
              }`}
            >
              {phase === 'recording' && <span className="absolute inset-0 animate-ping rounded-full bg-bad/40" />}
              {phase === 'recording' ? <IconStop size={26} /> : <IconMic size={28} />}
            </button>
          )}
          <IconButton label="Escuchar lento" onClick={() => say(line.en, { slow: true })} className="!size-12">
            <IconTurtle size={20} />
          </IconButton>
        </div>

        <div className="mt-8 min-h-16 max-w-2xl">
          {phase === 'recording' && <p className="font-mono text-lg text-muted">{heard || '…'}</p>}
          {phase === 'result' && (
            <div className="flex animate-rise flex-col items-center gap-3">
              {heard ? (
                <>
                  <Tag tone={match && match.score >= 0.9 ? 'ok' : 'bad'}>{Math.round((match?.score ?? 0) * 100)}% entendido</Tag>
                  <p className="text-sm text-muted">
                    La app escuchó: <span className="font-mono text-fg">“{heard}”</span>
                  </p>
                </>
              ) : (
                <p className="text-sm text-bad">{error || 'No se escuchó nada. Intenta otra vez.'}</p>
              )}
            </div>
          )}
          {error && phase !== 'result' && <p className="text-sm text-bad">{error}</p>}
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-3">
        {supported ? (
          phase === 'result' && (
            <>
              <Button onClick={record}>Otra vez</Button>
              <Button variant="primary" onClick={() => void finish()}>
                Siguiente <IconArrowRight size={16} />
              </Button>
            </>
          )
        ) : (
          <>
            <Button onClick={() => void finish(0.5)}>Me costó</Button>
            <Button variant="primary" onClick={() => void finish(1)}>
              Lo dije bien
            </Button>
          </>
        )}
      </div>

      <Shortcuts
        items={[
          ['Espacio', 'hablar / detener'],
          ['↑', 'escuchar'],
          ['↓', 'lento'],
          ['Enter', 'siguiente'],
        ]}
      />
    </div>
  )
}
