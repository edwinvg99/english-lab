import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useSettings } from '../hooks/useSettings'
import { soundError, soundKey, soundSuccess } from '../lib/sound'
import { canMarkTypo, currentAnswer, isDone, realErrors, skippable, typoCount, type TypingState } from '../lib/typing'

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
  /** Tecla T al terminar: los errores fueron de tecleo, no de conocimiento. */
  onTypo?: () => void
  /** `faint`: se ven las letras por escribir (copia). `hidden`: solo su espacio (recordar). */
  reveal?: Reveal
  size?: 'xl' | 'lg' | 'md'
  label: string
}

const SIZE = {
  xl: 'text-5xl sm:text-7xl gap-y-4',
  lg: 'text-4xl sm:text-5xl gap-y-4',
  md: 'text-2xl sm:text-4xl gap-y-3.5',
}

/**
 * Campo de escritura estricto: muestra el avance letra por letra.
 * Captura el teclado con un input invisible para que funcione igual en móvil.
 */
export function TypingField({ state, onPress, onHint, onReveal, onContinue, onReplay, onTypo, reveal = 'hidden', size = 'xl', label }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const done = isDone(state)
  const answer = currentAnswer(state)
  const pos = state.typed.length
  const { soundVolume, keySounds } = useSettings()

  // Foco automático al empezar cada ejercicio (también si el botón anterior se quedó con el foco).
  const answersKey = state.answers.join('|')
  useEffect(() => {
    const focus = () => inputRef.current?.focus({ preventScroll: true })
    focus()
    const t = setTimeout(focus, 60)
    return () => clearTimeout(t)
  }, [answersKey])

  // Si el foco se perdió, cualquier letra que escribas vuelve al campo sin perderse.
  const pressRef = useRef(onPress)
  const typoRef = useRef<(() => void) | undefined>(undefined)
  const showTypo = done && !!onTypo && canMarkTypo(state)
  useEffect(() => {
    pressRef.current = onPress
    typoRef.current = showTypo ? onTypo : undefined
  }, [onPress, onTypo, showTypo])
  useEffect(() => {
    const onWindowKey = (e: globalThis.KeyboardEvent) => {
      const input = inputRef.current
      if (!input || document.activeElement === input || e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (e.key.length !== 1 || e.key === ' ') return
      e.preventDefault()
      if ((e.key === 't' || e.key === 'T') && typoRef.current) return typoRef.current()
      input.focus({ preventScroll: true })
      pressRef.current(e.key)
    }
    window.addEventListener('keydown', onWindowKey)
    return () => window.removeEventListener('keydown', onWindowKey)
  }, [])

  // Sonidos: clic por letra, golpe grave al fallar y acorde al terminar.
  const prev = useRef({ pos, wrongTick: state.wrongTick, done })
  useEffect(() => {
    const p = prev.current
    if (done && !p.done) soundSuccess(soundVolume, realErrors(state) === 0 && state.hints === 0)
    else if (state.wrongTick > p.wrongTick) soundError(soundVolume)
    else if (pos > p.pos && keySounds) soundKey(soundVolume)
    prev.current = { pos, wrongTick: state.wrongTick, done }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, state.wrongTick, done, soundVolume, keySounds])

  // Recupera el foco al volver a la pestaña.
  useEffect(() => {
    const refocus = () => inputRef.current?.focus({ preventScroll: true })
    window.addEventListener('focus', refocus)
    return () => window.removeEventListener('focus', refocus)
  }, [])

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if ((e.key === 't' || e.key === 'T') && done && typoRef.current) {
      e.preventDefault()
      typoRef.current()
    } else if (e.key === 'Tab') {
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

  // Los errores de tecleo no tiñen la palabra de rojo.
  const perfect = done && realErrors(state) === 0 && state.hints === 0
  const typos = typoCount(state)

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
              const caret = current && (
                <span
                  key={pos}
                  className={`absolute -left-[0.06em] top-[0.12em] bottom-[0.08em] w-[3px] rounded-full bg-accent ${
                    focused ? 'animate-caret' : 'opacity-30'
                  }`}
                />
              )
              if (ch === ' ')
                return (
                  <span key={i} className="relative w-[0.6em]">
                    {caret}
                  </span>
                )
              // Apóstrofos y puntuación se escriben solos: se muestran tal cual, sin casilla.
              const skip = skippable(state, ch)
              const auto = !typed && skip
              let cls = 'text-transparent'
              if (typed) cls = perfect ? 'text-ok' : missed && realErrors(state) > 0 ? 'text-bad' : 'text-fg'
              else if (reveal === 'faint' || auto) cls = 'text-faint'
              const underline = !typed && !auto && reveal === 'hidden'
              return (
                <span
                  key={i}
                  className={`relative inline-block text-center transition-colors duration-150 ${skip ? '-mx-[0.2em]' : 'min-w-[0.6em]'} ${cls}`}
                >
                  {typed || auto || reveal === 'faint' ? ch : '·'}
                  {underline && <span className="absolute inset-x-[0.1em] bottom-[0.05em] h-[2px] rounded-full bg-line-strong" />}
                  {caret}
                </span>
              )
            })}
          </span>
        ))}
      </div>
      {!focused && !done && (
        <p className="mt-6 text-center text-xs text-muted">Toca aquí para escribir</p>
      )}
      {done && typos > 0 && !showTypo && (
        <p className="mt-5 text-center text-xs text-muted">
          {state.typoMarked ? 'Marcado como error de tecleo: no cuenta como fallo.' : `${typos} ${typos === 1 ? 'error de tecleo' : 'errores de tecleo'}: no cuenta${typos === 1 ? '' : 'n'} como fallo.`}
        </p>
      )}
      {showTypo && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onTypo}
            className="rounded-full border border-line px-3.5 py-1.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-fg"
          >
            Fue un error de tecleo <kbd className="ml-1.5 font-mono text-faint">T</kbd>
          </button>
        </div>
      )}
    </div>
  )
}
