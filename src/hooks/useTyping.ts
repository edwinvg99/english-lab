import { useCallback, useState } from 'react'
import { createTyping, hint, markTypo, press, reveal, type TypingOptions, type TypingState } from '../lib/typing'

/**
 * Estado del motor de escritura. Para pasar a otra palabra, vuelve a montar
 * el componente con otra `key` en lugar de cambiar las respuestas.
 */
export function useTyping(answers: string[], opts: TypingOptions = {}) {
  const [state, setState] = useState<TypingState>(() => createTyping(answers, opts))
  return {
    state,
    press: useCallback((key: string) => setState((s) => press(s, key)), []),
    hint: useCallback(() => setState((s) => hint(s)), []),
    reveal: useCallback(() => setState((s) => reveal(s)), []),
    markTypo: useCallback(() => setState((s) => markTypo(s)), []),
  }
}
