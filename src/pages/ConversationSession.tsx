import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { IconClose, IconMic, IconSend, IconSpeaker, IconStop } from '../components/icons'
import { Button, IconButton } from '../components/ui'
import { scenarioById, type Scenario } from '../data/scenarios'
import { useActivityTimer } from '../hooks/useActivityTimer'
import { useSettings, useSettingsLoaded } from '../hooks/useSettings'
import { useSpeak } from '../hooks/useSpeak'
import { AiError, chat, reviewConversation, userLevel, type ChatMessage } from '../lib/ai'
import { db } from '../lib/db'
import { conversationSystem } from '../lib/prompts'
import { listen, recognitionSupported } from '../lib/recognition'
import { HoverText } from '../components/HoverText'

export function ConversationSession() {
  const [params] = useSearchParams()
  const scenario = scenarioById(params.get('escenario') ?? '')
  const s = useSettingsLoaded()
  if (!scenario) return <Navigate to="/conversar" replace />
  if (!s) return null
  if (!s.aiEndpoint || !s.aiToken) return <Navigate to="/conversar" replace />
  return <Chat scenario={scenario} />
}

function Chat({ scenario }: { scenario: Scenario }) {
  useActivityTimer('speaking')
  const navigate = useNavigate()
  const { autoSpeak } = useSettings()
  const { say } = useSpeak()
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: 'assistant', text: scenario.opener }])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState<'reply' | 'review' | null>(null)
  const [error, setError] = useState('')
  const [recording, setRecording] = useState(false)
  const [voice, setVoice] = useState(autoSpeak)
  const stopRef = useRef<() => void>(() => {})
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const canListen = recognitionSupported()
  const userTurns = messages.filter((m) => m.role === 'user').length

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, busy])

  useEffect(() => {
    if (voice) say(scenario.opener)
    // Solo al abrir la conversación.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => () => stopRef.current(), [])

  const send = async (text: string) => {
    const clean = text.trim()
    if (!clean || busy) return
    const next: ChatMessage[] = [...messages, { role: 'user', text: clean }]
    setMessages(next)
    setDraft('')
    setError('')
    setBusy('reply')
    try {
      const system = conversationSystem(scenario, await userLevel())
      const reply = (await chat(system, next, { temperature: 0.8 })).trim()
      setMessages([...next, { role: 'assistant', text: reply }])
      if (voice) say(reply)
    } catch (e) {
      setError(e instanceof AiError ? e.message : 'Algo falló. Intenta de nuevo.')
      setMessages(messages)
      setDraft(clean)
    } finally {
      setBusy(null)
      inputRef.current?.focus()
    }
  }

  const toggleMic = () => {
    if (recording) {
      stopRef.current()
      return
    }
    setError('')
    setRecording(true)
    stopRef.current = listen({
      onInterim: (t) => setDraft(t),
      onResult: (t) => void send(t),
      onError: (m) => setError(m),
      onEnd: () => setRecording(false),
    })
  }

  const finish = async () => {
    setBusy('review')
    setError('')
    // Si la revisión falla, la conversación se guarda igual y se puede revisar después.
    const review = await reviewConversation(messages).catch(() => undefined)
    const id = await db.conversations.add({ at: Date.now(), scenario: scenario.id, messages, review })
    navigate(`/conversar/${id}`)
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-3rem)] max-w-3xl flex-col">
      <header className="flex items-center gap-4 border-b border-line pb-4">
        <button
          onClick={() => navigate('/conversar')}
          aria-label="Salir"
          className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-fg"
        >
          <IconClose />
        </button>
        <div className="flex-1">
          <p className="eyebrow">Conversación</p>
          <p className="font-medium">{scenario.title}</p>
        </div>
        <IconButton label={voice ? 'Silenciar voz de la IA' : 'Leer en voz alta'} active={voice} onClick={() => setVoice((v) => !v)}>
          <IconSpeaker size={16} />
        </IconButton>
        <Button size="sm" variant="primary" disabled={userTurns < 2 || busy !== null} onClick={() => void finish()}>
          {busy === 'review' ? 'Revisando…' : 'Terminar y corregir'}
        </Button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto py-6">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-rise`}>
            <div
              className={`group max-w-[85%] rounded-2xl px-4 py-3 text-[17px] leading-relaxed ${
                m.role === 'user' ? 'rounded-br-md bg-accent-soft text-fg' : 'rounded-bl-md border border-line bg-surface'
              }`}
            >
              {m.role === 'assistant' ? <HoverText text={m.text} /> : m.text}
              {m.role === 'assistant' && (
                <button
                  onClick={() => say(m.text)}
                  aria-label="Escuchar"
                  className="ml-2 inline-flex align-middle text-faint opacity-0 transition-opacity hover:text-accent group-hover:opacity-100"
                >
                  <IconSpeaker size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
        {busy === 'reply' && (
          <div className="flex gap-1.5 px-2 py-3" aria-label="Escribiendo">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: `${i * 150}ms` }} />
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && <p className="mb-3 rounded-xl border border-bad/30 bg-bad-soft px-4 py-2.5 text-sm text-bad">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void send(draft)
        }}
        className="flex items-end gap-2 border-t border-line pt-4"
      >
        {canListen && (
          <button
            type="button"
            onClick={toggleMic}
            disabled={busy !== null}
            aria-label={recording ? 'Detener' : 'Hablar'}
            className={`flex size-12 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${
              recording ? 'bg-bad text-bg' : 'bg-accent text-bg hover:brightness-110'
            }`}
          >
            {recording ? <IconStop size={18} /> : <IconMic size={20} />}
          </button>
        )}
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send(draft)
            }
          }}
          rows={1}
          autoFocus
          placeholder={recording ? 'Escuchando…' : canListen ? 'Habla o escribe en inglés…' : 'Escribe en inglés…'}
          className="max-h-40 min-h-12 flex-1 resize-none rounded-2xl border border-line bg-surface px-4 py-3 text-[17px] outline-none placeholder:text-faint focus:border-line-strong"
        />
        <IconButton type="submit" label="Enviar" className="size-12" disabled={!draft.trim() || busy !== null}>
          <IconSend size={18} />
        </IconButton>
      </form>
    </div>
  )
}
