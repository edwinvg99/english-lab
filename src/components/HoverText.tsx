import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { segment, sentenceAt } from '../lib/reading'
import { canTranslateWithAi, translateWord, type WordTranslation } from '../lib/translate'

interface Tip {
  word: string
  rect: DOMRect
  result?: WordTranslation | null
  /** La palabra no está guardada y se puede traducir con la IA al hacer clic. */
  askAi?: boolean
}

/**
 * Texto en inglés donde cada palabra muestra su traducción al pasar el cursor (o al tocarla en el celular).
 * Usa el mazo y el glosario al instante, y la IA para las palabras desconocidas.
 */
export function HoverText({
  text,
  glossary,
  className = '',
  onWordClick,
}: {
  text: string
  glossary?: Record<string, string>
  className?: string
  /** Si se da, el clic llama esto (p. ej. abrir la ficha para agregar al mazo) en lugar de fijar la traducción. */
  onWordClick?: (word: string, start: number) => void
}) {
  const [tip, setTip] = useState<Tip | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const current = useRef<string | null>(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (!tip) return
    const close = () => setTip(null)
    window.addEventListener('scroll', close, true)
    return () => window.removeEventListener('scroll', close, true)
  }, [tip])

  /** Al pasar el cursor no se usa la IA; con clic sí (una consulta por palabra, que queda guardada). */
  const show = (el: HTMLElement, word: string, start: number, allowAi: boolean) => {
    const id = `${word}@${start}`
    current.current = id
    setTip({ word, rect: el.getBoundingClientRect() })
    void translateWord(word, sentenceAt(text, start), glossary, allowAi).then(async (result) => {
      const askAi = !result && !allowAi && (await canTranslateWithAi())
      if (current.current === id) setTip((t) => (t ? { ...t, result, askAi } : t))
    })
  }

  const hide = () => {
    clearTimeout(timer.current)
    current.current = null
    setTip(null)
  }

  return (
    <span className={className}>
      {segment(text, glossary ? Object.keys(glossary) : []).map((s, i) =>
        s.key ? (
          <span
            key={i}
            onMouseEnter={(e) => {
              const el = e.currentTarget
              clearTimeout(timer.current)
              timer.current = setTimeout(() => show(el, s.text, s.start, false), 250)
            }}
            onMouseLeave={hide}
            onClick={(e) => {
              e.stopPropagation()
              if (onWordClick) {
                hide()
                onWordClick(s.text, s.start)
              } else if (tip?.word === s.text && !tip.askAi) hide()
              else show(e.currentTarget, s.text, s.start, true)
            }}
            className={`cursor-help rounded-[4px] transition-colors hover:bg-accent-soft hover:text-accent ${
              tip?.word === s.text ? 'bg-accent-soft text-accent' : ''
            } ${s.text.includes(' ') ? 'underline decoration-line-strong decoration-dotted underline-offset-[6px]' : ''}`}
          >
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
      {tip && createPortal(<Tooltip tip={tip} />, document.body)}
    </span>
  )
}

function Tooltip({ tip }: { tip: Tip }) {
  const { rect, result, askAi } = tip
  const above = rect.top > 90
  const left = Math.min(Math.max(rect.left + rect.width / 2, 110), window.innerWidth - 110)
  return (
    <div
      role="tooltip"
      style={{ left, top: above ? rect.top - 8 : rect.bottom + 8 }}
      className={`pointer-events-none fixed z-50 max-w-56 -translate-x-1/2 rounded-xl border border-line-strong bg-raised px-3.5 py-2.5 text-left shadow-xl shadow-black/50 ${
        above ? '-translate-y-full' : ''
      }`}
    >
      {result === undefined ? (
        <p className="text-sm text-muted">Traduciendo…</p>
      ) : result === null ? (
        <p className="text-sm text-muted">{askAi ? 'Haz clic para traducir con IA' : 'Sin traducción'}</p>
      ) : (
        <>
          <p className="text-[15px] font-medium leading-snug text-accent">{result.es}</p>
          <p className="mt-0.5 font-mono text-xs text-faint">
            {result.base}
            {result.source === 'ia' ? ' · IA' : result.source === 'mazo' ? ' · tu mazo' : result.source === 'diccionario' ? ' · diccionario' : ''}
          </p>
        </>
      )}
    </div>
  )
}
