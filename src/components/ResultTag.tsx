import { realErrors, typoCount, type TypingState } from '../lib/typing'
import { Tag } from './ui'

/** Etiqueta del resultado: los errores de tecleo se muestran aparte y no cuentan como fallo. */
export function ResultTag({ state }: { state: TypingState }) {
  const fails = realErrors(state) + state.hints
  const typos = typoCount(state)
  const note = typos > 0 && <span className="text-xs text-muted">· {typos} de tecleo</span>
  if (fails === 0)
    return (
      <span className="inline-flex items-center gap-2">
        <Tag tone="ok">Perfecto</Tag>
        {note}
      </span>
    )
  return (
    <span className="inline-flex items-center gap-2">
      <Tag tone="bad">
        {fails} {fails === 1 ? 'fallo' : 'fallos'}
      </Tag>
      {note}
    </span>
  )
}
