import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { ManualLogDialog } from '../components/ManualLogDialog'
import { IconArrowRight, IconCheck, IconFlame, IconGrammar, IconHeadphones, IconKeyboard, IconMic, IconPen, IconPlus, IconReview, IconTarget } from '../components/icons'
import { Button, ProgressBar } from '../components/ui'
import { useSettings } from '../hooks/useSettings'
import { db } from '../lib/db'
import { dayKey, formatMinutes, streak } from '../lib/dates'
import { daysSince } from '../lib/level'
import { dueCount, newItemsForToday } from '../lib/srs'
import { lessonById } from '../data/grammar'
import { dueLessons, nextLesson } from '../lib/grammar'
import { adaptPlan, lessonFromMistakes, SKILL_LABEL, skillStats } from '../lib/plan'
import type { ActivityKind } from '../lib/types'

interface Block {
  id: string
  title: string
  why: string
  minutes: number
  kinds: ActivityKind[]
  icon: ComponentType<{ size?: number }>
  to?: string
  manualKind?: ActivityKind
}

/**
 * Plan de una hora basado en la evidencia:
 * recuperación espaciada, producción escrita, input comprensible, habla y escritura a mano.
 */
const PLAN: Block[] = [
  {
    id: 'review',
    title: 'Repaso espaciado',
    why: 'Recordar justo antes de olvidar fija el vocabulario a largo plazo.',
    minutes: 10,
    kinds: ['review'],
    icon: IconReview,
    to: '/repaso',
  },
  {
    id: 'grammar',
    title: 'Bases de gramática',
    why: 'Una estructura a la vez: entenderla, armar frases y transformarlas.',
    minutes: 15,
    kinds: ['grammar'],
    icon: IconGrammar,
    to: '/gramatica',
  },
  {
    id: 'write',
    title: 'Escritura y dictado',
    why: 'Producir la palabra letra por letra y unir sonido con ortografía.',
    minutes: 10,
    kinds: ['typing', 'dictation'],
    icon: IconKeyboard,
    to: '/escritura',
  },
  {
    id: 'input',
    title: 'Escuchar o leer',
    why: 'Un texto corto de trabajo en Lectura, o un video técnico que entiendas casi todo.',
    minutes: 10,
    kinds: ['listening', 'reading'],
    icon: IconHeadphones,
    to: '/lectura',
    manualKind: 'listening',
  },
  {
    id: 'speak',
    title: 'Hablar',
    why: 'Shadowing: escucha una frase, repítela y la app te dice qué entendió.',
    minutes: 10,
    kinds: ['speaking'],
    icon: IconMic,
    to: '/hablar',
    manualKind: 'speaking',
  },
  {
    id: 'hand',
    title: 'Escribir',
    why: 'Tres a cinco frases sobre tu día o tu trabajo: en el Diario o en un cuaderno.',
    minutes: 5,
    kinds: ['handwriting'],
    icon: IconPen,
    to: '/diario',
    manualKind: 'handwriting',
  },
]

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

export function Today() {
  const settings = useSettings()
  const today = dayKey()
  const [logOpen, setLogOpen] = useState<ActivityKind | null>(null)

  const logs = useLiveQuery(() => db.activity.where('day').equals(today).toArray(), [today]) ?? []
  const days = useLiveQuery(async () => new Set((await db.activity.orderBy('day').uniqueKeys()) as string[]), [])
  const due = useLiveQuery(() => dueCount(), []) ?? 0
  const fresh = useLiveQuery(() => newItemsForToday().then((i) => i.length), [settings.newPerDay]) ?? 0
  const known = useLiveQuery(() => db.cards.count(), []) ?? 0
  const lastTest = useLiveQuery(async () => (await db.levelTests.orderBy('at').last()) ?? null, [])
  const testDays = lastTest === undefined ? 0 : daysSince(lastTest?.at)
  const testDue = testDays === null || testDays >= 30

  // Plan adaptativo: minutos según tus resultados de la semana y lección según tus errores.
  const stats = useLiveQuery(async () => skillStats(await db.attempts.where('at').above(Date.now() - 7 * 864e5).toArray()), [])
  const base = Object.fromEntries(PLAN.map((b) => [b.id, b.minutes]))
  const { minutes, adjustment } = stats ? adaptPlan(base, stats) : { minutes: base, adjustment: null }
  const lesson = useLiveQuery(async () => {
    const done = new Set((await db.grammar.toCollection().primaryKeys()) as string[])
    const texts = [
      ...(await db.journal.orderBy('at').reverse().limit(10).toArray()).map((j) => j.text),
      ...(await db.conversations.orderBy('at').reverse().limit(5).toArray()).flatMap((c) => c.messages.filter((m) => m.role === 'user').map((m) => m.text)),
    ]
    const fromMistakes = lessonFromMistakes(texts)
    if (fromMistakes && !done.has(fromMistakes)) return { lesson: lessonById(fromMistakes)!, why: 'por un error que repites al escribir' }
    const due = (await dueLessons())[0]
    if (due) return { lesson: due, why: 'toca repasarla' }
    const next = nextLesson(done)
    return next ? { lesson: next, why: 'siguiente en la ruta' } : null
  }, [])

  const secondsBy = (kinds: ActivityKind[]) => logs.filter((l) => kinds.includes(l.kind)).reduce((a, l) => a + l.seconds, 0)
  const total = logs.reduce((a, l) => a + l.seconds, 0)
  const goal = settings.dailyGoalMinutes * 60
  const currentStreak = days ? streak(days, today) : 0

  return (
    <div className="animate-rise">
      <header className="mb-12">
        <p className="eyebrow mb-3">
          {new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <h1 className="display text-5xl sm:text-6xl">
          {greeting()}, <span className="italic text-accent">Edwin</span>
        </h1>
      </header>

      <section className="grid grid-cols-3 gap-3">
        <div className="panel col-span-2 p-5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Hoy</p>
            <p className="font-mono text-[11px] tabular-nums text-muted sm:text-xs">
              {formatMinutes(total)} / {settings.dailyGoalMinutes} min
            </p>
          </div>
          <p className="mt-4 font-mono text-4xl tabular-nums tracking-tight">
            {Math.min(100, Math.round((total / goal) * 100))}
            <span className="text-xl text-muted">%</span>
          </p>
          <ProgressBar value={total / goal} className="mt-5" />
        </div>
        <div className="panel flex flex-col justify-between p-5">
          <p className="eyebrow">Racha</p>
          <p className="mt-4 flex items-center gap-2 font-mono text-4xl tabular-nums tracking-tight">
            <IconFlame size={26} className={currentStreak ? 'text-accent' : 'text-faint'} />
            {currentStreak}
          </p>
          <p className="mt-2 text-xs text-muted">{currentStreak === 1 ? 'día seguido' : 'días seguidos'}</p>
        </div>
      </section>

      <Link
        to="/repaso"
        className="group mt-3 flex items-center justify-between rounded-2xl border border-accent/25 bg-accent-soft px-5 py-5 transition-colors hover:border-accent/50"
      >
        <div>
          <p className="text-[15px] font-medium">
            {due + fresh > 0 ? 'Empieza por el repaso' : 'Repaso al día'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {due} pendientes · {fresh} nuevas · {known} palabras en tu mazo
          </p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-full bg-fg text-bg transition-transform group-hover:translate-x-0.5">
          <IconArrowRight size={18} />
        </span>
      </Link>

      {testDue && (
        <Link
          to="/nivel"
          className="group mt-3 flex items-center justify-between rounded-2xl border border-line px-5 py-4 transition-colors hover:border-line-strong"
        >
          <div className="flex items-center gap-4">
            <IconTarget size={20} className="text-accent" />
            <div>
              <p className="text-[15px] font-medium">{lastTest ? 'Toca la prueba mensual de nivel' : 'Mide tu punto de partida'}</p>
              <p className="mt-0.5 text-sm text-muted">10 minutos: vocabulario, gramática y escucha.</p>
            </div>
          </div>
          <IconArrowRight size={16} className="text-muted transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      <section className="mt-14">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="eyebrow mb-2">Tu hora</p>
            <h2 className="display text-3xl">Plan del día</h2>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setLogOpen('listening')}>
            <IconPlus size={15} /> Registrar tiempo
          </Button>
        </div>

        <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {PLAN.map((b, i) => {
            const done = secondsBy(b.kinds)
            const mins = minutes[b.id] ?? b.minutes
            const target = mins * 60
            const to = b.id === 'grammar' && lesson ? `/gramatica/${lesson.lesson.id}` : b.id === 'write' && adjustment?.to === 'write' ? '/dictado' : b.to
            const note =
              adjustment?.to === b.id
                ? `+${adjustment.minutes} min: tu ${SKILL_LABEL[adjustment.stat.skill]} va en ${Math.round(adjustment.stat.rate * 100)} % limpio esta semana`
                : adjustment?.from === b.id
                  ? `−${adjustment.minutes} min: pasan a ${PLAN.find((x) => x.id === adjustment.to)?.title.toLowerCase()}`
                  : b.id === 'grammar' && lesson
                    ? `Hoy: ${lesson.lesson.title} (${lesson.why})`
                    : null
            const complete = done >= target
            const Icon = b.icon
            return (
              <li key={b.id} className="flex items-center gap-4 bg-surface px-5 py-5">
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-full border ${
                    complete ? 'border-ok/40 bg-ok-soft text-ok' : 'border-line text-muted'
                  }`}
                >
                  {complete ? <IconCheck size={17} /> : <Icon size={17} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[11px] text-faint">0{i + 1}</span>
                    <p className="text-[15px] font-medium">{b.title}</p>
                  </div>
                  <p className="mt-0.5 hidden text-sm text-muted sm:block">{b.why}</p>
                  {note && <p className="mt-1 text-xs text-accent">{note}</p>}
                  <div className="mt-2.5 flex items-center gap-3">
                    <ProgressBar value={done / target} tone={complete ? 'ok' : 'accent'} className="max-w-40" />
                    <span className="whitespace-nowrap font-mono text-[11px] tabular-nums text-muted">
                      {Math.round(done / 60)}/{mins} min
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  {b.manualKind && (
                    <Button variant="ghost" size="sm" onClick={() => setLogOpen(b.manualKind!)} aria-label={`Registrar tiempo de ${b.title}`}>
                      <IconPlus size={15} />
                      <span className="hidden sm:inline">Registrar</span>
                    </Button>
                  )}
                  {to && (
                    <Link
                      to={to}
                      aria-label={`Abrir ${b.title}`}
                      className="flex size-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-fg"
                    >
                      <IconArrowRight size={15} />
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
        <p className="mt-4 text-xs text-faint">
          El tiempo de repaso, escritura y dictado se mide solo. Lo que hagas fuera de la app, regístralo a mano.
        </p>
      </section>

      {logOpen && <ManualLogDialog initialKind={logOpen} onClose={() => setLogOpen(null)} />}
    </div>
  )
}
