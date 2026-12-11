import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import { Button, PageHeader, Segmented } from '../components/ui'
import { TYPING_MODES, type Source, type TypingMode } from './modes'

const SOURCES: { value: Source; label: string }[] = [
  { value: 'aprendidas', label: 'Aprendidas' },
  { value: 'dificiles', label: 'Difíciles' },
  { value: 'todas', label: 'Todas' },
]

const SIZES = [
  { value: '10', label: '10' },
  { value: '15', label: '15' },
  { value: '25', label: '25' },
]

export function Practice() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<TypingMode>('es-en')
  const [source, setSource] = useState<Source>('aprendidas')
  const [size, setSize] = useState('15')

  const start = () => navigate(`/escritura/sesion?modo=${mode}&fuente=${source}&n=${size}`)

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Letra por letra" title="Escritura" />

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {TYPING_MODES.map((m) => (
          <button
            key={m.value}
            onClick={() => setMode(m.value)}
            aria-pressed={mode === m.value}
            className={`rounded-2xl border p-5 text-left transition-colors ${
              mode === m.value ? 'border-accent/50 bg-accent-soft' : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <p className="font-medium">{m.label}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{m.description}</p>
          </button>
        ))}
      </div>

      <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex items-center gap-3">
            <span className="eyebrow">Palabras</span>
            <Segmented label="Palabras" value={source} options={SOURCES} onChange={setSource} />
          </div>
          <div className="flex items-center gap-3">
            <span className="eyebrow">Cantidad</span>
            <Segmented label="Cantidad" value={size} options={SIZES} onChange={setSize} />
          </div>
        </div>
        <Button variant="primary" size="lg" onClick={start}>
          Empezar <IconArrowRight size={16} />
        </Button>
      </div>

      <aside className="mt-12 max-w-2xl border-l border-line pl-5 text-sm leading-relaxed text-muted">
        <p className="mb-1 font-medium text-fg">Por qué funciona</p>
        Escribir la palabra completa, sin opciones para elegir, obliga a recuperarla de la memoria y a fijarte en cada letra.
        Una tecla incorrecta no avanza: así ves exactamente dónde está el error. Esta práctica no cambia tu calendario de
        repasos, pero registra tus errores para la lista de difíciles.
      </aside>
    </div>
  )
}
