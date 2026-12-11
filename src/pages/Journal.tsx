import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Corrections } from '../components/Corrections'
import { Button, PageHeader } from '../components/ui'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { useSettingsLoaded } from '../hooks/useSettings'
import { AiError, chat, cleanCorrections, parseJson } from '../lib/ai'
import { dayKey } from '../lib/dates'
import { db } from '../lib/db'
import { JOURNAL_SYSTEM } from '../lib/prompts'
import type { JournalEntry } from '../lib/types'
import { HoverText } from '../components/HoverText'

const PROMPTS = [
  'What did you work on today?',
  'What problem did you solve this week, and how?',
  'What are you planning to learn next, and why?',
  'Describe a project you are proud of.',
  'What did you do last weekend?',
  'Explain a technical concept you used recently, as if to a junior developer.',
  'What would you improve in your current project?',
]

export function Journal() {
  useActivityTimer('handwriting')
  const s = useSettingsLoaded()
  const aiReady = Boolean(s?.aiEndpoint && s.aiToken)
  const entries = useLiveQuery(() => db.journal.orderBy('at').reverse().toArray(), [])
  const [text, setText] = useState('')
  const [current, setCurrent] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [promptIndex, setPromptIndex] = useState(() => new Date().getDate() % PROMPTS.length)

  const entry = entries?.find((e) => e.id === current)
  const sentences = text.split(/[.!?]+/).filter((p) => p.trim().split(/\s+/).length >= 3).length

  const save = async (): Promise<number> => {
    const clean = text.trim()
    if (current !== null) {
      await db.journal.update(current, { text: clean, corrected: undefined, feedback: undefined, summary: undefined })
      return current
    }
    const id = (await db.journal.add({ at: Date.now(), day: dayKey(), text: clean })) as number
    setCurrent(id)
    return id
  }

  const correct = async () => {
    setBusy(true)
    setError('')
    try {
      const id = await save()
      const raw = parseJson<{ corrected?: string; summary?: string; feedback?: unknown }>(
        await chat(JOURNAL_SYSTEM, [{ role: 'user', text: text.trim() }], { json: true, temperature: 0.2 }),
      )
      await db.journal.update(id, {
        corrected: String(raw.corrected ?? ''),
        summary: String(raw.summary ?? ''),
        feedback: cleanCorrections(raw.feedback),
      })
    } catch (e) {
      setError(e instanceof AiError ? e.message : 'No se pudo corregir. Tu texto quedó guardado.')
    }
    setBusy(false)
  }

  const startNew = () => {
    setCurrent(null)
    setText('')
    setError('')
  }

  const open = (e: JournalEntry) => {
    setCurrent(e.id ?? null)
    setText(e.text)
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Escribe un poco cada día" title="Diario">
        {current !== null && <Button onClick={startNew}>Nueva entrada</Button>}
      </PageHeader>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <section>
          <button
            onClick={() => setPromptIndex((i) => (i + 1) % PROMPTS.length)}
            className="mb-3 text-left text-lg text-muted hover:text-fg"
            title="Otra idea"
          >
            <span className="eyebrow mr-3">Idea</span>
            {PROMPTS[promptIndex]}
          </button>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            spellCheck={false}
            placeholder="Escribe 3 a 5 frases en inglés. Si una palabra no te sale, escríbela en español: la corrección te dará la forma en inglés."
            className="w-full resize-y rounded-2xl border border-line bg-surface p-5 text-xl leading-relaxed outline-none placeholder:text-base placeholder:text-faint focus:border-line-strong"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="mr-auto font-mono text-xs text-faint">
              {sentences} {sentences === 1 ? 'frase' : 'frases'}
            </span>
            <Button disabled={!text.trim() || busy} onClick={() => void save()}>
              Guardar
            </Button>
            {aiReady && (
              <Button variant="primary" disabled={!text.trim() || busy} onClick={() => void correct()}>
                {busy ? 'Corrigiendo…' : 'Corregir con IA'}
              </Button>
            )}
          </div>
          {s && !aiReady && (
            <p className="mt-3 text-sm text-faint">
              Tus entradas se guardan aquí. Para que la IA las corrija, conecta el backend en Ajustes.
            </p>
          )}
          {error && <p className="mt-3 text-sm text-bad">{error}</p>}

          {entry?.corrected && (
            <div className="mt-10 animate-rise">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="panel p-5">
                  <p className="eyebrow mb-3">Lo que escribiste</p>
                  <p className="whitespace-pre-wrap leading-relaxed text-muted">{entry.text}</p>
                </div>
                <div className="panel border-accent/30 p-5">
                  <p className="eyebrow mb-3 text-accent">Versión corregida</p>
                  <p className="whitespace-pre-wrap leading-relaxed">
                    <HoverText text={entry.corrected} />
                  </p>
                </div>
              </div>
              {entry.summary && <p className="mt-6 border-l border-accent/40 pl-4 leading-relaxed">{entry.summary}</p>}
              <p className="eyebrow mt-10 mb-4">Cambios</p>
              <Corrections items={entry.feedback ?? []} />
            </div>
          )}
        </section>

        <aside>
          <p className="eyebrow mb-4">Entradas</p>
          {entries && entries.length > 0 ? (
            <div className="divide-y divide-line border-y border-line">
              {entries.map((e) => (
                <button
                  key={e.id}
                  onClick={() => open(e)}
                  className={`block w-full py-3 text-left transition-colors hover:text-fg ${e.id === current ? 'text-accent' : 'text-muted'}`}
                >
                  <span className="flex items-baseline justify-between gap-2 text-xs">
                    <span>{new Date(e.at).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    {e.corrected && <span className="text-ok">corregida</span>}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-sm">{e.text}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-faint">Aún no hay entradas.</p>
          )}
        </aside>
      </div>
    </div>
  )
}
