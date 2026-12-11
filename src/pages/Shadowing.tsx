import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconArrowRight } from '../components/icons'
import { Button, PageHeader, Segmented } from '../components/ui'
import { db } from '../lib/db'
import { recognitionSupported } from '../lib/recognition'
import { SHADOW_SOURCES, type ShadowSource } from './modes'

export function Shadowing() {
  const navigate = useNavigate()
  const [source, setSource] = useState<ShadowSource>('A1')
  const [text, setText] = useState<'si' | 'no'>('si')
  const supported = recognitionSupported()
  const misses = useLiveQuery(async () => {
    const row = await db.kv.get('shadowMisses')
    return Object.entries((row?.value as Record<string, number>) ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
  }, [])

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Escucha y repite en voz alta" title="Shadowing" />

      {!supported && (
        <p className="mb-6 rounded-2xl border border-bad/30 bg-bad-soft px-5 py-4 text-sm text-bad">
          Tu navegador no reconoce voz. Usa Chrome o Edge para que la app te escuche. Igual puedes practicar escuchando y
          repitiendo, y calificarte tú.
        </p>
      )}

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {SHADOW_SOURCES.map((s) => (
          <button
            key={s.value}
            onClick={() => setSource(s.value)}
            aria-pressed={source === s.value}
            className={`rounded-2xl border p-5 text-left transition-colors ${
              source === s.value ? 'border-accent/50 bg-accent-soft' : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <p className="font-medium">{s.label}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.description}</p>
          </button>
        ))}
      </div>

      <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Ver el texto</span>
          <Segmented
            label="Ver el texto"
            value={text}
            onChange={setText}
            options={[
              { value: 'si', label: 'Sí' },
              { value: 'no', label: 'No, solo escuchar' },
            ]}
          />
        </div>
        <Button variant="primary" size="lg" onClick={() => navigate(`/hablar/sesion?fuente=${source}&texto=${text}`)}>
          Empezar <IconArrowRight size={16} />
        </Button>
      </div>

      {misses && misses.length > 0 && (
        <section className="mt-12">
          <p className="eyebrow mb-4">Palabras que la app no te entendió</p>
          <div className="flex flex-wrap gap-2">
            {misses.map(([w, n]) => (
              <span key={w} className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 font-mono text-sm">
                {w}
                <span className="text-xs text-bad">{n}</span>
              </span>
            ))}
          </div>
        </section>
      )}

      <aside className="mt-12 max-w-2xl border-l border-line pl-5 text-sm leading-relaxed text-muted">
        <p className="mb-1 font-medium text-fg">Cómo hacerlo</p>
        Escucha la frase, presiona el micrófono y repítela imitando el ritmo y la entonación, no solo las palabras. La app
        marca en verde lo que entendió y en rojo lo que no. Si una palabra sale roja varias veces, escúchala lenta y repítela
        sola. Con el texto oculto, el ejercicio entrena además el oído.
      </aside>
    </div>
  )
}
