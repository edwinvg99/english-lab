import { useLiveQuery } from 'dexie-react-hooks'
import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { IconClose, IconPlus, IconSearch, IconSpeaker } from '../components/icons'
import { Button, PageHeader, Segmented } from '../components/ui'
import { DECKS } from '../data/vocab'
import { useSpeak } from '../hooks/useSpeak'
import { db } from '../lib/db'
import { MASTERY_LABEL, masteryOf, masteryProgress, type Mastery } from '../lib/srs'
import { fold, slug, tidy } from '../lib/text'
import type { Item, SrsCard } from '../lib/types'

type Filter = 'all' | Mastery

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'new', label: 'Nuevas' },
  { value: 'learning', label: 'Aprendiendo' },
  { value: 'young', label: 'En progreso' },
  { value: 'mature', label: 'Dominadas' },
]

const MASTERY_COLOR: Record<Mastery, string> = {
  new: 'text-faint',
  learning: 'text-muted',
  young: 'text-fg',
  mature: 'text-accent',
}

export function Library() {
  const { say } = useSpeak()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [deck, setDeck] = useState('all')
  const [adding, setAdding] = useState(false)
  const q = useDeferredValue(fold(query.trim()))

  const items = useLiveQuery(() => db.items.orderBy('rank').toArray(), []) ?? []
  const cards = useLiveQuery(async () => new Map((await db.cards.toArray()).map((c) => [c.itemId, c])), []) ?? new Map<string, SrsCard>()

  const visible = items.filter((i) => {
    if (deck === 'user' ? i.source !== 'user' : deck !== 'all' && !i.tags.includes(deck)) return false
    if (filter !== 'all' && masteryOf(cards.get(i.id)) !== filter) return false
    if (q && !fold(i.en).includes(q) && !fold(i.es).includes(q)) return false
    return true
  })

  const counts = items.reduce(
    (acc, i) => {
      acc[masteryOf(cards.get(i.id))]++
      return acc
    },
    { new: 0, learning: 0, young: 0, mature: 0 } as Record<Mastery, number>,
  )

  return (
    <div className="animate-rise">
      <PageHeader eyebrow={`${items.length} palabras y frases`} title="Biblioteca">
        <Button variant="primary" onClick={() => setAdding(true)}>
          <IconPlus size={16} /> Agregar
        </Button>
      </PageHeader>

      <div className="mb-8 flex h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
        {(['mature', 'young', 'learning'] as Mastery[]).map((m) => (
          <div
            key={m}
            className={`h-full ${m === 'mature' ? 'bg-accent' : m === 'young' ? 'bg-fg/60' : 'bg-fg/25'} border-r-2 border-bg last:border-r-0`}
            style={{ width: `${(counts[m] / Math.max(1, items.length)) * 100}%` }}
          />
        ))}
      </div>

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative block lg:w-72">
          <IconSearch size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar en inglés o español"
            className="h-10 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-sm placeholder:text-faint focus:border-line-strong focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={deck}
            onChange={(e) => setDeck(e.target.value)}
            aria-label="Mazo"
            className="h-10 rounded-full border border-line bg-surface px-4 text-[13px] text-fg focus:border-line-strong focus:outline-none"
          >
            <option value="all">Todos los mazos</option>
            {DECKS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
            <option value="user">Mis palabras</option>
          </select>
          <Segmented
            label="Estado"
            value={filter}
            onChange={setFilter}
            options={FILTERS.map((f) => ({ ...f, label: f.value === 'all' ? f.label : `${f.label} ${counts[f.value as Mastery]}` }))}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">No hay resultados.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {visible.map((item) => {
            const card = cards.get(item.id)
            const m = masteryOf(card)
            return (
              <li key={item.id} className="group flex items-center gap-4 bg-surface px-4 py-3.5 sm:px-5">
                <button
                  onClick={() => say(item.en)}
                  aria-label={`Escuchar ${item.en}`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-full text-faint transition-colors hover:bg-raised hover:text-fg"
                >
                  <IconSpeaker size={16} />
                </button>
                <div className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:gap-4">
                  <p className="truncate font-mono text-[15px]">{item.en}</p>
                  <p className="truncate text-sm text-muted">{item.es}</p>
                </div>
                <div className="hidden w-36 shrink-0 sm:block">
                  <div className="h-1 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-current transition-[width]" style={{ width: `${masteryProgress(card) * 100}%`, color: 'var(--color-accent)' }} />
                  </div>
                </div>
                <span className={`w-24 shrink-0 text-right text-xs ${MASTERY_COLOR[m]}`}>{MASTERY_LABEL[m]}</span>
                {item.source === 'user' && (
                  <button
                    onClick={() => void deleteItem(item.id)}
                    aria-label={`Eliminar ${item.en}`}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full text-faint opacity-0 transition hover:text-bad group-hover:opacity-100 focus:opacity-100"
                  >
                    <IconClose size={14} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {adding && <AddItemDialog onClose={() => setAdding(false)} />}
    </div>
  )
}

async function deleteItem(id: string) {
  if (!confirm('¿Eliminar esta palabra y su progreso?')) return
  await db.transaction('rw', db.items, db.cards, async () => {
    await db.items.delete(id)
    await db.cards.delete(id)
  })
}

function AddItemDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [en, setEn] = useState('')
  const [es, setEs] = useState('')
  const [example, setExample] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
  }, [])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const enT = tidy(en)
    const esT = tidy(es)
    if (!enT || !esT) return setError('Escribe la palabra en inglés y su significado.')
    const id = slug(enT)
    if (await db.items.get(id)) return setError('Esa palabra ya está en tu biblioteca.')
    const [esMain, ...esAlt] = esT.split('/').map((s) => s.trim()).filter(Boolean)
    const item: Item = {
      id,
      en: enT,
      es: esMain,
      esAlt: esAlt.length ? esAlt : undefined,
      example: tidy(example) || undefined,
      kind: enT.includes(' ') ? 'chunk' : 'word',
      level: 'A2',
      tags: ['propias'],
      // Negativo: tus palabras se aprenden antes que las del banco.
      rank: -Date.now(),
      source: 'user',
      createdAt: Date.now(),
    }
    await db.items.add(item)
    onClose()
  }

  const field =
    'mt-2 h-11 w-full rounded-xl border border-line bg-bg px-4 text-[15px] placeholder:text-faint focus:border-line-strong focus:outline-none'

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(92vw,460px)] rounded-3xl border border-line bg-surface p-0 text-fg backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={save} className="p-6">
        <p className="eyebrow mb-2">Mis palabras</p>
        <h2 className="display text-3xl">Agregar palabra</h2>
        <p className="mt-2 text-sm text-muted">Se agregará al frente de la fila: será de las próximas nuevas en tu repaso.</p>

        <label className="mt-6 block text-sm">
          Inglés
          <input autoFocus value={en} onChange={(e) => setEn(e.target.value)} placeholder="e.g. throughput" className={`${field} font-mono`} />
        </label>
        <label className="mt-4 block text-sm">
          Español <span className="text-faint">(separa sinónimos con /)</span>
          <input value={es} onChange={(e) => setEs(e.target.value)} placeholder="rendimiento / capacidad" className={field} />
        </label>
        <label className="mt-4 block text-sm">
          Ejemplo <span className="text-faint">(opcional)</span>
          <input value={example} onChange={(e) => setExample(e.target.value)} placeholder="We doubled the throughput." className={field} />
        </label>

        {error && <p className="mt-4 text-sm text-bad">{error}</p>}

        <div className="mt-8 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            Guardar
          </Button>
        </div>
      </form>
    </dialog>
  )
}
