import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Corrections } from '../components/Corrections'
import { Button, ButtonLink } from '../components/ui'
import { scenarioById } from '../data/scenarios'
import { AiError, reviewConversation } from '../lib/ai'
import { db } from '../lib/db'

export function ConversationReview() {
  const id = Number(useParams().id)
  const conv = useLiveQuery(() => db.conversations.get(id), [id])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  if (conv === undefined) return null
  if (!conv) {
    return (
      <p className="py-20 text-center text-muted">
        No encontré esa conversación. <Link to="/conversar" className="text-accent">Volver</Link>
      </p>
    )
  }

  const retry = async () => {
    setBusy(true)
    setError('')
    try {
      await db.conversations.update(id, { review: await reviewConversation(conv.messages) })
    } catch (e) {
      setError(e instanceof AiError ? e.message : 'No se pudo revisar. Intenta de nuevo.')
    }
    setBusy(false)
  }

  return (
    <div className="animate-rise max-w-3xl">
      <Link to="/conversar" className="eyebrow hover:text-fg">
        ← Conversación
      </Link>
      <header className="mt-6 mb-10">
        <h1 className="display text-4xl sm:text-5xl">{scenarioById(conv.scenario)?.title ?? 'Conversación'}</h1>
        <p className="mt-2 text-sm text-faint">
          {new Date(conv.at).toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' })} ·{' '}
          {conv.messages.filter((m) => m.role === 'user').length} mensajes tuyos
        </p>
      </header>

      {conv.review ? (
        <>
          <section className="mb-12 grid gap-3 sm:grid-cols-2">
            <div className="panel p-5">
              <p className="eyebrow mb-2">Resumen</p>
              <p className="leading-relaxed">{conv.review.summary}</p>
            </div>
            {conv.review.strengths && (
              <div className="panel p-5">
                <p className="eyebrow mb-2">Lo que hiciste bien</p>
                <p className="leading-relaxed">{conv.review.strengths}</p>
              </div>
            )}
          </section>
          <p className="eyebrow mb-4">Correcciones</p>
          <Corrections items={conv.review.mistakes} />
        </>
      ) : (
        <div className="panel p-6">
          <p className="font-medium">Esta conversación aún no tiene revisión</p>
          <p className="mt-1 text-sm text-muted">La IA no respondió al terminar. Puedes pedir la revisión ahora.</p>
          {error && <p className="mt-3 text-sm text-bad">{error}</p>}
          <Button className="mt-4" variant="primary" disabled={busy} onClick={() => void retry()}>
            {busy ? 'Revisando…' : 'Revisar ahora'}
          </Button>
        </div>
      )}

      <section className="mt-12">
        <button onClick={() => setOpen((v) => !v)} className="eyebrow hover:text-fg">
          {open ? 'Ocultar' : 'Ver'} la conversación completa
        </button>
        {open && (
          <div className="mt-4 space-y-3 border-l border-line pl-5">
            {conv.messages.map((m, i) => (
              <p key={i} className={m.role === 'user' ? 'text-fg' : 'text-muted'}>
                <span className="mr-2 font-mono text-xs text-faint">{m.role === 'user' ? 'Tú' : 'IA'}</span>
                {m.text}
              </p>
            ))}
          </div>
        )}
      </section>

      <div className="mt-12 flex gap-3">
        <ButtonLink to={`/conversar/sesion?escenario=${conv.scenario}`} variant="primary">
          Otra conversación
        </ButtonLink>
        <ButtonLink to="/repaso">Ir al repaso</ButtonLink>
      </div>
    </div>
  )
}
