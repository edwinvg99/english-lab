import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { currentAnswer, isDone, type TypingState } from '../lib/typing'

export type Reveal = 'hidden' | 'faint'

interface Props {
  state: TypingState
  onPress: (key: string) => void
  onHint: () => void
  onReveal: () => void
  /** Enter cuando la respuesta está completa. */
  onContinue?: () => void
  /** Flecha arriba: repetir audio. Flecha abajo: repetir lento. */
  onReplay?: (slow: boolean) => void
  /** `faint`: se ven las letras por escribir (copia). `hidden`: solo su espacio (recordar). */
  reveal?: Reveal
  size?: 'xl' | 'lg' | 'md'
  label: string
}

const SIZE = {
  xl: 'text-4xl sm:text-5xl gap-y-3',
  lg: 'text-2xl sm:text-3xl gap-y-3',
  md: 'text-xl sm:text-2xl gap-y-2.5',
}

/**
 * Campo de escritura estricto: muestra el avance letra por letra.
 * Captura el teclado con un input invisible para que funcione igual en móvil.
 */
export function TypingField({ state, onPress, onHint, onReveal, onContinue, onReplay, reveal = 'hidden', size = 'xl', label }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const done = isDone(state)
  const answer = currentAnswer(state)
  const pos = state.typed.length

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  // Recupera el foco al volver a la pestaña.
  useEffect(() => {
    const refocus = () => inputRef.current?.focus({ preventScroll: true })
    window.addEventListener('focus', refocus)
    return () => window.removeEventListener('focus', refocus)
  }, [])

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Tab') {
      e.preventDefault()
      if (!done) onHint()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (done) onContinue?.()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      if (!done) onReveal()
    } else if (e.key === 'ArrowUp' && onReplay) {
      e.preventDefault()
      onReplay(false)
    } else if (e.key === 'ArrowDown' && onReplay) {
      e.preventDefault()
      onReplay(true)
    }
  }

  // Agrupa por palabras para que los saltos de línea caigan en los espacios.
  const groups: { start: number; chars: string[] }[] = []
  Array.from(answer).forEach((ch, i) => {
    const last = groups[groups.length - 1]
    if (ch === ' ' || !last || answer[i - 1] === ' ') groups.push({ start: i, chars: [ch] })
    else last.chars.push(ch)
  })

  const perfect = done && state.missed.length === 0

  return (
    <div
      className="relative w-full cursor-text"
      onPointerDown={(e) => {
        e.preventDefault()
        inputRef.current?.focus({ preventScroll: true })
      }}
    >
      <input
        ref={inputRef}
        aria-label={label}
        className="absolute inset-0 h-full w-full opacity-0"
        value=""
        onChange={(e) => {
          for (const ch of Array.from(e.target.value)) onPress(ch)
        }}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="next"
      />
      <div
        key={state.wrongTick}
        aria-hidden="true"
        className={`flex flex-wrap justify-center font-mono tracking-tight ${SIZE[size]} ${state.wrongTick ? 'animate-shake' : ''}`}
      >
        {groups.map((g) => (
          <span key={g.start} className="inline-flex">
            {g.chars.map((ch, j) => {
              const i = g.start + j
              const typed = i < pos
              const missed = state.missed.includes(i)
              const current = i === pos && !done
              if (ch === ' ') return <span key={i} className="w-[0.6em]" />
              let cls = 'text-transparent'
              if (typed) cls = perfect ? 'text-ok' : missed ? 'text-bad' : 'text-fg'
              else if (reveal === 'faint') cls = 'text-faint'
              const underline = !typed && reveal === 'hidden'
              return (
                <span
                  key={i}
                  className={`relative inline-block min-w-[0.6em] text-center transition-colors duration-150 ${cls}`}
                >
                  {typed || reveal === 'faint' ? ch : '·'}
                  {underline && (
                    <span
                      className={`absolute inset-x-[0.08em] bottom-[0.05em] h-px ${current && focused ? 'bg-accent' : 'bg-line-strong'}`}
                    />
                  )}
                  {current && focused && (
                    <span className="absolute inset-x-[0.08em] -bottom-[0.18em] h-[2px] animate-pulse rounded-full bg-accent" />
                  )}
                </span>
              )
            })}
          </span>
        ))}
      </div>
      {!focused && !done && (
        <p className="mt-6 text-center text-xs text-muted">Toca aquí para escribir</p>
      )}
    </div>
  )
}
