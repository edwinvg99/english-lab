import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, PageHeader } from '../components/ui'
import { useSettings } from '../hooks/useSettings'
import { db, saveSettings } from '../lib/db'
import { englishVoices, speak } from '../lib/speech'
import { soundError, soundKey, soundSuccess } from '../lib/sound'
import { ensureSeed } from '../lib/seed'

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-md">
        <p className="text-[15px] font-medium">{title}</p>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">{children}</div>
    </div>
  )
}

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-line-strong'}`}
    >
      <span className={`absolute top-0.5 size-5 rounded-full bg-bg transition-[left] ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

function testSounds(volume: number) {
  soundKey(volume)
  setTimeout(() => soundKey(volume), 110)
  setTimeout(() => soundError(volume), 320)
  setTimeout(() => soundSuccess(volume, true), 700)
}

const select =
  'h-10 max-w-64 rounded-full border border-line bg-surface px-4 text-[13px] text-fg focus:border-line-strong focus:outline-none'

export function Settings() {
  const s = useSettings()
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [message, setMessage] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void englishVoices().then(setVoices)
  }, [])

  const exportData = async () => {
    const data = {
      app: 'english-lab',
      version: 1,
      exportedAt: new Date().toISOString(),
      items: await db.items.toArray(),
      cards: await db.cards.toArray(),
      attempts: await db.attempts.toArray(),
      activity: await db.activity.toArray(),
      kv: await db.kv.toArray(),
    }
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `english-lab-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importData = async (file: File) => {
    try {
      const data = JSON.parse(await file.text())
      if (data.app !== 'english-lab') throw new Error('formato')
      if (!confirm('Esto reemplaza tu progreso actual por el del archivo. ¿Continuar?')) return
      await db.transaction('rw', [db.items, db.cards, db.attempts, db.activity, db.kv], async () => {
        await Promise.all([db.items.clear(), db.cards.clear(), db.attempts.clear(), db.activity.clear(), db.kv.clear()])
        // Las fechas se guardan como texto en JSON: hay que volver a convertirlas.
        const cards = (data.cards ?? []).map((c: Record<string, unknown>) => ({
          ...c,
          due: new Date(c.due as string),
          last_review: c.last_review ? new Date(c.last_review as string) : undefined,
        }))
        await db.items.bulkPut(data.items ?? [])
        await db.cards.bulkPut(cards)
        await db.attempts.bulkPut(data.attempts ?? [])
        await db.activity.bulkPut(data.activity ?? [])
        await db.kv.bulkPut(data.kv ?? [])
      })
      setMessage('Progreso importado.')
    } catch {
      setMessage('No se pudo leer el archivo. ¿Es una exportación de English Lab?')
    }
  }

  const reset = async () => {
    if (!confirm('Se borrará todo tu progreso. Esta acción no se puede deshacer. ¿Continuar?')) return
    await db.delete()
    await db.open()
    await ensureSeed()
    setMessage('Progreso borrado.')
  }

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Preferencias" title="Ajustes" />

      <section className="mb-10">
        <p className="eyebrow mb-1">Estudio</p>
        <div className="divide-y divide-line border-y border-line">
          <Row title="Palabras nuevas por día" hint="Entre 5 y 15 es sostenible. Más nuevas = más repasos mañana.">
            <select className={select} value={s.newPerDay} onChange={(e) => void saveSettings({ newPerDay: Number(e.target.value) })}>
              {[0, 5, 8, 10, 12, 15, 20, 30].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Row>
          <Row title="Meta diaria" hint="Minutos de estudio al día, sumando todas las actividades.">
            <select className={select} value={s.dailyGoalMinutes} onChange={(e) => void saveSettings({ dailyGoalMinutes: Number(e.target.value) })}>
              {[20, 30, 45, 60, 90].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </Row>
        </div>
      </section>

      <section className="mb-10">
        <p className="eyebrow mb-1">Voz</p>
        <div className="divide-y divide-line border-y border-line">
          <Row title="Voz en inglés" hint="Las voces dependen de tu sistema. Las que dicen Google, Natural u Online suelen sonar mejor.">
            <select className={select} value={s.voiceURI ?? ''} onChange={(e) => void saveSettings({ voiceURI: e.target.value || null })}>
              <option value="">Automática</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
            <Button size="sm" onClick={() => speak('Hi! I am learning English to grow as a software engineer.', { voiceURI: s.voiceURI, rate: s.rate })}>
              Probar
            </Button>
          </Row>
          <Row title="Velocidad" hint="1 es la velocidad normal.">
            <input
              type="range"
              min={0.6}
              max={1.2}
              step={0.05}
              value={s.rate}
              onChange={(e) => void saveSettings({ rate: Number(e.target.value) })}
              className="w-40 accent-[var(--color-accent)]"
              aria-label="Velocidad de la voz"
            />
            <span className="w-10 font-mono text-sm tabular-nums text-muted">{s.rate.toFixed(2)}</span>
          </Row>
          <Row title="Pronunciar automáticamente" hint="Reproduce la palabra al presentarla y al responderla.">
            <Switch on={s.autoSpeak} label="Pronunciar automáticamente" onChange={(v) => void saveSettings({ autoSpeak: v })} />
          </Row>
        </div>
      </section>

      <section className="mb-10">
        <p className="eyebrow mb-1">Sonido</p>
        <div className="divide-y divide-line border-y border-line">
          <Row title="Volumen de efectos" hint="Confirmación al acertar, aviso al fallar y clic de teclas. En 0 queda en silencio.">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.soundVolume}
              onChange={(e) => void saveSettings({ soundVolume: Number(e.target.value) })}
              onPointerUp={() => testSounds(s.soundVolume)}
              className="w-40 accent-[var(--color-accent)]"
              aria-label="Volumen de efectos"
            />
            <span className="w-10 font-mono text-sm tabular-nums text-muted">{Math.round(s.soundVolume * 100)}</span>
            <Button size="sm" onClick={() => testSounds(s.soundVolume)}>
              Probar
            </Button>
          </Row>
          <Row title="Sonido al escribir" hint="Un clic suave con cada letra correcta.">
            <Switch on={s.keySounds} label="Sonido al escribir" onChange={(v) => void saveSettings({ keySounds: v })} />
          </Row>
        </div>
      </section>

      <section>
        <p className="eyebrow mb-1">Datos</p>
        <div className="divide-y divide-line border-y border-line">
          <Row title="Copia de seguridad" hint="Tu progreso vive en este navegador. Exporta un archivo para guardarlo o pasarlo a otro dispositivo.">
            <Button size="sm" onClick={() => void exportData()}>
              Exportar
            </Button>
            <Button size="sm" onClick={() => fileRef.current?.click()}>
              Importar
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void importData(f)
                e.target.value = ''
              }}
            />
          </Row>
          <Row title="Borrar progreso" hint="Elimina repasos, tiempos y palabras propias.">
            <Button size="sm" variant="ghost" className="!text-bad" onClick={() => void reset()}>
              Borrar todo
            </Button>
          </Row>
        </div>
        {message && <p className="mt-4 text-sm text-accent">{message}</p>}
      </section>
    </div>
  )
}
