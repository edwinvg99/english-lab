import { useLiveQuery } from 'dexie-react-hooks'
import { IconArrowRight } from '../components/icons'
import { ButtonLink, EmptyState, PageHeader, Stat } from '../components/ui'
import { db } from '../lib/db'
import { composite, daysSince, LEVEL_NOTE, MAX_VOCAB } from '../lib/level'
import type { LevelTest as Test } from '../lib/types'

const THRESHOLDS: [number, string][] = [
  [0, 'A1'],
  [0.25, 'A2'],
  [0.45, 'B1'],
  [0.65, 'B2'],
  [0.82, 'C1'],
]

const scoreOf = (t: Test) =>
  composite({ ...t.scores, listening: t.scores.listening < 0 ? null : t.scores.listening })

const fmtDate = (at: number) => new Date(at).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })
const fmtVocab = (n: number) => (n >= MAX_VOCAB ? `${MAX_VOCAB.toLocaleString('es')}+` : n.toLocaleString('es'))

export function LevelTest() {
  const tests = useLiveQuery(() => db.levelTests.orderBy('at').toArray(), [])
  if (!tests) return null
  const last = tests[tests.length - 1]
  const first = tests[0]
  const days = daysSince(last?.at)
  const due = days === null || days >= 30

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Vocabulario, gramática y escucha" title="Nivel">
        <ButtonLink to="/nivel/sesion" variant={due ? 'primary' : 'secondary'}>
          {last ? 'Hacer la prueba otra vez' : 'Hacer la prueba'} <IconArrowRight size={16} />
        </ButtonLink>
      </PageHeader>

      {!last ? (
        <EmptyState title="Aún no sabes tu punto de partida">
          Una prueba de unos 10 minutos estima tu nivel (A1 a C1) y cuántas palabras conoces. Repítela cada mes para ver tu
          evolución con el mismo criterio.
        </EmptyState>
      ) : (
        <>
          {due && (
            <p className="mb-8 rounded-2xl border border-accent/30 bg-accent-soft px-5 py-4 text-sm text-fg">
              Ya pasó un mes desde tu última prueba: es buen momento para medir cuánto avanzaste.
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-3">
            <Stat label="Nivel estimado" value={<span className="text-accent">{last.level}</span>} hint={fmtDate(last.at)} />
            <Stat
              label="Palabras que conoces"
              value={fmtVocab(last.vocabSize)}
              hint={
                tests.length > 1
                  ? `${last.vocabSize - first.vocabSize >= 0 ? '+' : ''}${(last.vocabSize - first.vocabSize).toLocaleString('es')} desde la primera prueba`
                  : 'Aproximado'
              }
            />
            <Stat
              label="Próxima prueba"
              value={due ? 'Hoy' : `${30 - (days ?? 0)} d`}
              hint="Una vez al mes"
            />
          </div>
          <p className="mt-6 max-w-2xl text-muted">{LEVEL_NOTE[last.level]}</p>

          <section className="mt-12 grid gap-6 lg:grid-cols-2">
            <div className="panel p-6">
              <p className="eyebrow mb-6">Evolución del nivel</p>
              <LevelChart tests={tests} />
            </div>
            <div className="panel p-6">
              <p className="eyebrow mb-6">Por área en la última prueba</p>
              <div className="space-y-5">
                {(
                  [
                    ['Vocabulario', last.scores.vocabulary],
                    ['Gramática', last.scores.grammar],
                    ['Escucha', last.scores.listening],
                  ] as const
                ).map(([label, v]) => (
                  <div key={label}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-muted">{label}</span>
                      <span className="font-mono tabular-nums">{v < 0 ? '—' : `${Math.round(v * 100)}%`}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(0, v) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mt-12">
            <p className="eyebrow mb-4">Historial</p>
            <div className="divide-y divide-line border-y border-line">
              {[...tests].reverse().map((t) => (
                <div key={t.id} className="flex items-center gap-4 py-3 text-sm">
                  <span className="w-32 text-muted">{fmtDate(t.at)}</span>
                  <span className="w-10 font-medium text-accent">{t.level}</span>
                  <span className="flex-1 font-mono tabular-nums text-muted">{Math.round(scoreOf(t) * 100)}%</span>
                  <span className="font-mono tabular-nums">{fmtVocab(t.vocabSize)} palabras</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

/** Línea del puntaje global con las franjas de nivel como referencia. */
function LevelChart({ tests }: { tests: Test[] }) {
  const W = 520
  const H = 200
  const padL = 34
  const padR = 12
  const padY = 10
  const y = (v: number) => padY + (1 - v) * (H - padY * 2)
  const x = (i: number) => (tests.length === 1 ? (padL + W - padR) / 2 : padL + (i / (tests.length - 1)) * (W - padL - padR))
  const pts = tests.map((t, i) => [x(i), y(scoreOf(t))] as const)

  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full" role="img" aria-label="Evolución del puntaje de nivel">
      {THRESHOLDS.map(([v, label]) => (
        <g key={label}>
          <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} className="stroke-line" strokeDasharray={v ? '2 4' : undefined} />
          <text x={0} y={y(v) - 4} className="fill-faint font-mono" fontSize={11}>
            {label}
          </text>
        </g>
      ))}
      {pts.length > 1 && (
        <polyline
          points={pts.map((p) => p.join(',')).join(' ')}
          fill="none"
          className="stroke-accent"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      {pts.map(([px, py], i) => (
        <g key={i}>
          <circle cx={px} cy={py} r={4} className="fill-bg stroke-accent" strokeWidth={2}>
            <title>{`${fmtDate(tests[i].at)} · ${tests[i].level} · ${Math.round(scoreOf(tests[i]) * 100)}%`}</title>
          </circle>
          <text x={px} y={H + 16} textAnchor="middle" className="fill-faint" fontSize={11}>
            {new Date(tests[i].at).toLocaleDateString('es', { month: 'short' })}
          </text>
        </g>
      ))}
    </svg>
  )
}
