import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { addCorrectionToDeck } from '../lib/ai'
import { db } from '../lib/db'
import { slug } from '../lib/text'
import type { Correction } from '../lib/types'
import { IconCheck } from './icons'
import { Button, Tag } from './ui'
import { HoverText } from './HoverText'

/** Lista de correcciones: lo que escribiste, la versión correcta y por qué, con opción de llevarlas al mazo. */
export function Corrections({ items }: { items: Correction[] }) {
  const ids = items.map((c) => `err-${slug(c.corrected).slice(0, 60)}`)
  const saved = useLiveQuery(async () => new Set((await db.items.bulkGet(ids)).filter(Boolean).map((i) => i!.id)), [ids.join('|')])
  const [busy, setBusy] = useState(false)
  const pending = items.filter((_, i) => !saved?.has(ids[i]))

  const addAll = async () => {
    setBusy(true)
    for (const c of pending) await addCorrectionToDeck(c)
    setBusy(false)
  }

  if (items.length === 0) return <p className="text-muted">Sin errores que corregir. Muy bien.</p>

  return (
    <div>
      <ol className="space-y-3">
        {items.map((c, i) => (
          <li key={i} className="panel p-5">
            <p className="text-[17px] text-bad line-through decoration-bad/50">{c.original}</p>
            <p className="mt-1.5 text-[17px] text-ok">
              <HoverText text={c.corrected} />
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{c.explanation}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              {c.es ? <p className="text-sm text-faint">{c.es}</p> : <span />}
              {saved?.has(ids[i]) ? (
                <Tag tone="ok">
                  <IconCheck size={13} /> En tu mazo
                </Tag>
              ) : (
                <Button size="sm" onClick={() => void addCorrectionToDeck(c)}>
                  Agregar al mazo
                </Button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {pending.length > 1 && (
        <Button className="mt-4" variant="primary" disabled={busy} onClick={() => void addAll()}>
          Agregar las {pending.length} al mazo
        </Button>
      )}
    </div>
  )
}
