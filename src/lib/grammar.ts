import { createEmptyCard, Rating, type Card, type Grade } from 'ts-fsrs'
import { LESSONS, type GrammarExercise, type Lesson } from '../data/grammar'
import { variants } from './contractions'
import { db } from './db'
import { shuffle } from './random'
import { scheduler } from './srs'
import type { GrammarCard } from './types'

/** Todas las respuestas válidas de un ejercicio (con y sin contracciones). */
export function exerciseAnswers(ex: GrammarExercise): string[] {
  const main = ex.t === 'fill' ? ex.answer : ex.t === 'transform' ? ex.to : ex.en
  const all = [main, ...(ex.alt ?? [])].flatMap(variants)
  return [...new Set(all)]
}

/** Palabras de la respuesta, desordenadas, sin puntuación final (ayuda del ejercicio "armar"). */
export function scrambled(sentence: string): string[] {
  const words = sentence.replace(/[.?!,]/g, '').split(' ').filter(Boolean)
  let out = shuffle(words)
  // Evita que quede en el mismo orden.
  for (let i = 0; i < 5 && out.join(' ') === words.join(' ') && words.length > 1; i++) out = shuffle(words)
  return out
}

/** Calificación de repaso según el puntaje de la práctica (0–1). */
export function gradeLesson(score: number): Grade {
  if (score >= 0.95) return Rating.Easy
  if (score >= 0.8) return Rating.Good
  if (score >= 0.6) return Rating.Hard
  return Rating.Again
}

export async function reviewLesson(lessonId: string, score: number, now = new Date()): Promise<GrammarCard> {
  const current: GrammarCard =
    (await db.grammar.get(lessonId)) ?? { ...(createEmptyCard(now) as Card), lessonId, lastScore: 0, completedAt: 0 }
  const { card } = scheduler.next(current, now, gradeLesson(score))
  const next: GrammarCard = { ...current, ...card, lessonId, lastScore: score, completedAt: now.getTime() }
  await db.grammar.put(next)
  return next
}

export async function dueLessons(now = new Date()): Promise<Lesson[]> {
  const cards = await db.grammar.where('due').belowOrEqual(now).sortBy('due')
  return cards.map((c) => LESSONS.find((l) => l.id === c.lessonId)).filter((l): l is Lesson => Boolean(l))
}

/** La primera lección que aún no se ha practicado. */
export function nextLesson(done: Set<string>): Lesson | undefined {
  return LESSONS.find((l) => !done.has(l.id))
}

export interface SessionExercise {
  lessonId: string
  exercise: GrammarExercise
}

/** Ejercicios para repasar lecciones pendientes: unos pocos de cada una, mezclados. */
export function reviewExercises(lessons: Lesson[], perLesson = 3, max = 15): SessionExercise[] {
  const picked = lessons.flatMap((l) => shuffle(l.exercises).slice(0, perLesson).map((exercise) => ({ lessonId: l.id, exercise })))
  return shuffle(picked).slice(0, max)
}
