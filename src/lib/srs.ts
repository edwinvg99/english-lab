import { createEmptyCard, fsrs, generatorParameters, State, type Card, type Grade } from 'ts-fsrs'
import { db, getSettings } from './db'
import { startOfDay } from './dates'
import type { Attempt, Item, SrsCard } from './types'

/** Planificador FSRS: objetivo de recordar el 90 % de lo que se repasa. */
export const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true }))

/** Crea la tarjeta de un ítem nuevo (lo marca como introducido hoy). */
function newCard(itemId: string, now: Date): SrsCard {
  const empty: Card = createEmptyCard(now)
  return { ...empty, itemId, introducedAt: now.getTime() }
}

export async function introduce(itemId: string, now = new Date()): Promise<void> {
  const exists = await db.cards.get(itemId)
  if (exists) return
  const card = newCard(itemId, now)
  await db.cards.put(card)
}

/** Aplica una calificación y guarda el siguiente repaso. */
export async function applyReview(
  itemId: string,
  grade: Grade,
  attempt: Omit<Attempt, 'itemId' | 'rating' | 'at'>,
  now = new Date(),
): Promise<SrsCard> {
  return (await reviewWithUndo(itemId, grade, attempt, now)).card
}

/**
 * Igual que applyReview, pero devuelve cómo deshacerlo
 * (p. ej. si el usuario marca después que fue un error de tecleo).
 */
export async function reviewWithUndo(
  itemId: string,
  grade: Grade,
  attempt: Omit<Attempt, 'itemId' | 'rating' | 'at'>,
  now = new Date(),
): Promise<{ card: SrsCard; undo: () => Promise<void> }> {
  const previous = await db.cards.get(itemId)
  const current = previous ?? newCard(itemId, now)
  const { card } = scheduler.next(current, now, grade)
  const next = { ...current, ...card, itemId }
  let attemptId = 0
  await db.transaction('rw', db.cards, db.attempts, async () => {
    await db.cards.put(next)
    attemptId = (await db.attempts.add({ ...attempt, itemId, rating: grade, at: now.getTime() })) as number
  })
  const undo = async () => {
    await db.transaction('rw', db.cards, db.attempts, async () => {
      if (previous) await db.cards.put(previous)
      else await db.cards.delete(itemId)
      await db.attempts.delete(attemptId)
    })
  }
  return { card: next, undo }
}

/** Ítems con repaso pendiente, los más atrasados primero. */
export async function dueItems(now = new Date(), limit = 200): Promise<Item[]> {
  const cards = await db.cards.where('due').belowOrEqual(now).limit(limit).sortBy('due')
  const items = await db.items.bulkGet(cards.map((c) => c.itemId))
  return items.filter((i): i is Item => Boolean(i))
}

export async function dueCount(now = new Date()): Promise<number> {
  return db.cards.where('due').belowOrEqual(now).count()
}

/** Cuántas palabras nuevas se introdujeron hoy. */
export async function introducedToday(now = new Date()): Promise<number> {
  const since = startOfDay(now)
  return db.cards.filter((c) => (c.introducedAt ?? 0) >= since).count()
}

/** Próximos ítems nuevos según el límite diario. */
export async function newItemsForToday(now = new Date()): Promise<Item[]> {
  const { newPerDay } = await getSettings()
  const remaining = Math.max(0, newPerDay - (await introducedToday(now)))
  if (remaining === 0) return []
  const known = new Set((await db.cards.toCollection().primaryKeys()) as string[])
  return db.items.orderBy('rank').filter((i) => !known.has(i.id)).limit(remaining).toArray()
}

export type Mastery = 'new' | 'learning' | 'young' | 'mature'

/** Etapa de dominio de una tarjeta. Madura = se recuerda con intervalos de 3 semanas o más. */
export function masteryOf(card: SrsCard | undefined): Mastery {
  if (!card || card.state === State.New) return 'new'
  if (card.state === State.Learning || card.state === State.Relearning) return 'learning'
  return card.stability >= 21 ? 'mature' : 'young'
}

/** Dominio aproximado de 0 a 1 según la estabilidad (días que se recuerda). */
export function masteryProgress(card: SrsCard | undefined): number {
  if (!card || card.state === State.New) return 0
  return Math.min(1, Math.log1p(card.stability) / Math.log1p(60))
}

export const MASTERY_LABEL: Record<Mastery, string> = {
  new: 'Nueva',
  learning: 'Aprendiendo',
  young: 'En progreso',
  mature: 'Dominada',
}

/** Fecha del próximo repaso para cada calificación posible (sin guardar nada). */
export async function previewDue(itemId: string, now = new Date()): Promise<Record<Grade, Date>> {
  const card = (await db.cards.get(itemId)) ?? newCard(itemId, now)
  const preview = scheduler.repeat(card, now)
  return {
    1: preview[1].card.due,
    2: preview[2].card.due,
    3: preview[3].card.due,
    4: preview[4].card.due,
  } as Record<Grade, Date>
}

/** "10 min", "1 día", "3 sem", "2 meses". */
export function formatInterval(due: Date, now = new Date()): string {
  const min = Math.max(1, Math.round((due.getTime() - now.getTime()) / 60000))
  if (min < 60) return `${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h`
  const d = Math.round(h / 24)
  if (d < 14) return d === 1 ? '1 día' : `${d} días`
  if (d < 60) return `${Math.round(d / 7)} sem`
  const m = Math.round(d / 30)
  if (m < 12) return m === 1 ? '1 mes' : `${m} meses`
  const y = Math.round(d / 365)
  return y === 1 ? '1 año' : `${y} años`
}
