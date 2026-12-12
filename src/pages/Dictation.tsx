import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import { Button, PageHeader } from '../components/ui'
import { useLiveQuery } from 'dexie-react-hooks'
import { sentencesFor } from '../data/sentences'
import { db } from '../lib/db'
import { recommendedDictation } from '../lib/plan'
import { useSpeak } from '../hooks/useSpeak'
import { DICTATION_LABEL, DICTATION_LEVELS, type DictationLevel } from './modes'

const LEVEL_TEXT: Record<DictationLevel, string> = {
  inicio: 'Frases de 2 a 4 palabras. Para empezar a entrenar el oído.',
  A1: 'Frases cortas y presentes. Para calentar el oído.',
  A2: 'Pasado, futuro y frases del día a día en el trabajo.',
  B1: 'Presente perfecto, condicionales y frases más largas.',
}

export function Dictation() {
  const navigate = useNavigate()
  const { supported } = useSpeak()
  const recommended = useLiveQuery(async () => recommendedDictation(await db.attempts.where('mode').equals('dictation').toArray()), [])
  const [picked, setPicked] = useState<DictationLevel | null>(null)
  const level = picked ?? recommended ?? 'inicio'
  const setLevel = setPicked

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Escucha y escribe" title="Dictado" />

      {!supported && (
        <p className="mb-6 rounded-2xl border border-bad/30 bg-bad-soft px-5 py-4 text-sm text-bad">
          Tu navegador no tiene voz de lectura. Prueba con Chrome, Edge o Safari.
        </p>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {DICTATION_LEVELS.map((l) => (
          <button
            key={l}
            onClick={() => setLevel(l)}
            aria-pressed={level === l}
            className={`rounded-2xl border p-5 text-left transition-colors ${
              level === l ? 'border-accent/50 bg-accent-soft' : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <div className="flex items-baseline justify-between">
              <p className="display text-3xl">{DICTATION_LABEL[l]}</p>
              <span className="font-mono text-xs text-faint">
                {l === recommended && <span className="mr-2 text-accent">recomendado</span>}
                {sentencesFor(l).length} frases
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{LEVEL_TEXT[l]}</p>
          </button>
        ))}
      </div>

      <div className="mt-8 flex justify-end">
        <Button variant="primary" size="lg" disabled={!supported} onClick={() => navigate(`/dictado/sesion?nivel=${level}`)}>
          Empezar <IconArrowRight size={16} />
        </Button>
      </div>

      <aside className="mt-12 max-w-2xl border-l border-line pl-5 text-sm leading-relaxed text-muted">
        <p className="mb-1 font-medium text-fg">Consejo</p>
        Escucha la frase completa antes de escribir. Si no la captas, repítela con <span className="font-mono">↑</span> o en
        modo lento con <span className="font-mono">↓</span>. Al terminar, dila tú en voz alta imitando la entonación.
      </aside>
    </div>
  )
}
