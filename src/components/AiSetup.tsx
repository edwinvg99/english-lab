import { IconArrowRight } from './icons'
import { ButtonLink } from './ui'

/** Aviso cuando la IA aún no está configurada. */
export function AiSetup({ what }: { what: string }) {
  return (
    <div className="panel max-w-2xl p-6">
      <p className="text-lg font-medium">Falta conectar la IA</p>
      <p className="mt-2 leading-relaxed text-muted">
        {what} usa un backend propio que guarda la clave de la IA fuera del navegador. Cuando lo publiques, pega su URL y
        el token de acceso en Ajustes. Los pasos están en <span className="font-mono text-fg">worker/README.md</span> del
        repositorio.
      </p>
      <ButtonLink to="/ajustes" variant="primary" className="mt-5">
        Ir a Ajustes <IconArrowRight size={16} />
      </ButtonLink>
    </div>
  )
}
