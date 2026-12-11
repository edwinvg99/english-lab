import { useNavigate } from 'react-router-dom'
import { IconClose } from './icons'
import { ProgressBar } from './ui'

/** Barra superior de una sesión: salir, progreso y contador. */
export function SessionHeader({ done, total, exitTo, title }: { done: number; total: number; exitTo: string; title: string }) {
  const navigate = useNavigate()
  return (
    <div className="mb-10 flex items-center gap-4 sm:mb-16">
      <button
        onClick={() => navigate(exitTo)}
        aria-label="Salir de la sesión"
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-fg"
      >
        <IconClose />
      </button>
      <div className="flex-1">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="eyebrow">{title}</span>
          <span className="font-mono text-xs tabular-nums text-muted">
            {Math.min(done, total)} / {total}
          </span>
        </div>
        <ProgressBar value={total ? done / total : 0} />
      </div>
    </div>
  )
}
