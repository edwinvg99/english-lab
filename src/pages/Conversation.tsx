import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { AiSetup } from '../components/AiSetup'
import { IconArrowRight } from '../components/icons'
import { PageHeader } from '../components/ui'
import { SCENARIOS, scenarioById } from '../data/scenarios'
import { useSettingsLoaded } from '../hooks/useSettings'
import { db } from '../lib/db'

export function Conversation() {
  const s = useSettingsLoaded()
  const ready = Boolean(s?.aiEndpoint && s.aiToken)
  const history = useLiveQuery(() => db.conversations.orderBy('at').reverse().limit(20).toArray(), [])

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Habla de trabajo con la IA" title="Conversación" />
      <p className="-mt-4 mb-10 max-w-2xl text-muted">
        Elige una situación y conversa por voz o por texto. La IA no te interrumpe para corregir: al terminar recibes tus
        errores con la versión correcta, y cada uno puede volverse tarjeta de tu mazo.
      </p>

      {!s ? null : !ready ? (
        <AiSetup what="La conversación" />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SCENARIOS.map((sc) => (
            <Link
              key={sc.id}
              to={`/conversar/sesion?escenario=${sc.id}`}
              className="group flex flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-accent/40"
            >
              <p className="text-lg font-medium">{sc.title}</p>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{sc.description}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm text-faint transition-colors group-hover:text-accent">
                Empezar <IconArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      )}

      {history && history.length > 0 && (
        <section className="mt-14">
          <p className="eyebrow mb-4">Historial</p>
          <div className="divide-y divide-line border-y border-line">
            {history.map((c) => (
              <Link key={c.id} to={`/conversar/${c.id}`} className="flex items-center gap-4 py-3 text-sm hover:text-accent">
                <span className="w-32 text-muted">
                  {new Date(c.at).toLocaleDateString('es', { day: 'numeric', month: 'short' })}
                </span>
                <span className="flex-1">{scenarioById(c.scenario)?.title ?? c.scenario}</span>
                <span className="font-mono text-xs text-muted">
                  {c.review ? `${c.review.mistakes.length} correcciones` : 'sin revisar'}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
