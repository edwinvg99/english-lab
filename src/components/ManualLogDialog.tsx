import { useEffect, useRef, useState } from 'react'
import { ACTIVITY_LABEL, logActivity } from '../lib/activity'
import type { ActivityKind } from '../lib/types'
import { Button } from './ui'

const KINDS: { kind: ActivityKind; hint: string }[] = [
  { kind: 'listening', hint: 'Videos, pódcasts, series' },
  { kind: 'reading', hint: 'Documentación, artículos' },
  { kind: 'speaking', hint: 'Shadowing, conversación' },
  { kind: 'handwriting', hint: 'Cuaderno, diario' },
]

const MINUTES = [5, 10, 15, 20, 30, 45]

/** Registrar tiempo de estudio hecho fuera de la app. */
export function ManualLogDialog({ initialKind, onClose }: { initialKind: ActivityKind; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [kind, setKind] = useState<ActivityKind>(initialKind)
  const [minutes, setMinutes] = useState(15)

  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
  }, [])

  const save = async () => {
    await logActivity(kind, minutes * 60, true)
    onClose()
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(92vw,440px)] rounded-3xl border border-line bg-surface p-0 text-fg backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <p className="eyebrow mb-2">Fuera de la app</p>
        <h2 className="display text-3xl">Registrar tiempo</h2>

        <div className="mt-6 grid grid-cols-2 gap-2">
          {KINDS.map((k) => (
            <button
              key={k.kind}
              onClick={() => setKind(k.kind)}
              className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
                kind === k.kind ? 'border-accent/50 bg-accent-soft' : 'border-line hover:border-line-strong'
              }`}
            >
              <p className="text-sm font-medium">{ACTIVITY_LABEL[k.kind]}</p>
              <p className="mt-0.5 text-xs text-muted">{k.hint}</p>
            </button>
          ))}
        </div>

        <p className="eyebrow mb-3 mt-6">Minutos</p>
        <div className="flex flex-wrap gap-2">
          {MINUTES.map((m) => (
            <button
              key={m}
              onClick={() => setMinutes(m)}
              className={`h-9 min-w-12 rounded-full border px-3 font-mono text-sm tabular-nums transition-colors ${
                minutes === m ? 'border-fg bg-fg text-bg' : 'border-line text-muted hover:text-fg'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="mt-8 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={save}>
            Guardar {minutes} min
          </Button>
        </div>
      </div>
    </dialog>
  )
}
