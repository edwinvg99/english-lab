import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, PageHeader } from '../components/ui'
import { useSettings } from '../hooks/useSettings'
import { chat } from '../lib/ai'
import { buildSnapshot, isSnapshot, restoreSnapshot } from '../lib/backup'
import { db, saveSettings } from '../lib/db'
import { useInstall } from '../lib/install'
import { onSyncStatus, restoreFromCloud, syncNow, syncStatus } from '../lib/sync'
import { englishVoices, speak } from '../lib/speech'
import { soundError, soundKey, soundSuccess } from '../lib/sound'
import { ensureSeed } from '../lib/seed'

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-md">
        <p className="text-[15px] font-medium">{title}</p>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">{children}</div>
    </div>
  )
}

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-line-strong'}`}
    >
      <span className={`absolute top-0.5 size-5 rounded-full bg-bg transition-[left] ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

function testSounds(volume: number) {
  soundKey(volume)
  setTimeout(() => soundKey(volume), 110)
  setTimeout(() => soundError(volume), 320)
  setTimeout(() => soundSuccess(volume, true), 700)
}

const select =
  'h-10 max-w-64 rounded-full border border-line bg-surface px-4 text-[13px] text-fg focus:border-line-strong focus:outline-none'

export function Settings() {
  const s = useSettings()
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [message, setMessage] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void englishVoices().then(setVoices)
  }, [])

  const exportData = async () => {
    const blob = new Blob([JSON.stringify(await buildSnapshot())], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `english-lab-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importData = async (file: File) => {
    try {
      const data: unknown = JSON.parse(await file.text())
      if (!isSnapshot(data)) throw new Error('formato')
      if (!confirm('Esto reemplaza tu progreso actual por el del archivo. ¿Continuar?')) return
      await restoreSnapshot(data)
      setMessage('Progreso importado.')
    } catch {
      setMessage('No se pudo leer el archivo. ¿Es una exportación de English Lab?')
    }
  }

  const reset = async () => {
    if (!confirm('Se borrará todo tu progreso. Esta acción no se puede deshacer. ¿Continuar?')) return
    await db.delete()
    await db.open()
    await ensureSeed()
    setMessage('Progreso borrado.')
  }

  return (
    <div className="animate-rise">
      <PageHeader eyebrow="Preferencias" title="Ajustes" />

      <section className="mb-10">
        <p className="eyebrow mb-1">Estudio</p>
        <div className="divide-y divide-line border-y border-line">
          <Row title="Palabras nuevas por día" hint="Entre 5 y 15 es sostenible. Más nuevas = más repasos mañana.">
            <select className={select} value={s.newPerDay} onChange={(e) => void saveSettings({ newPerDay: Number(e.target.value) })}>
              {[0, 5, 8, 10, 12, 15, 20, 30].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Row>
          <Row title="Meta diaria" hint="Minutos de estudio al día, sumando todas las actividades.">
            <select className={select} value={s.dailyGoalMinutes} onChange={(e) => void saveSettings({ dailyGoalMinutes: Number(e.target.value) })}>
              {[20, 30, 45, 60, 90].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </Row>
        </div>
      </section>

      <section className="mb-10">
        <p className="eyebrow mb-1">Voz</p>
        <div className="divide-y divide-line border-y border-line">
          <Row title="Voz en inglés" hint="Las voces dependen de tu sistema. Las que dicen Google, Natural u Online suelen sonar mejor.">
            <select className={select} value={s.voiceURI ?? ''} onChange={(e) => void saveSettings({ voiceURI: e.target.value || null })}>
              <option value="">Automática</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
            <Button size="sm" onClick={() => speak('Hi! I am learning English to grow as a software engineer.', { voiceURI: s.voiceURI, rate: s.rate })}>
              Probar
            </Button>
          </Row>
          <Row title="Velocidad" hint="1 es la velocidad normal.">
            <input
              type="range"
              min={0.6}
              max={1.2}
              step={0.05}
              value={s.rate}
              onChange={(e) => void saveSettings({ rate: Number(e.target.value) })}
              className="w-40 accent-[var(--color-accent)]"
              aria-label="Velocidad de la voz"
            />
            <span className="w-10 font-mono text-sm tabular-nums text-muted">{s.rate.toFixed(2)}</span>
          </Row>
          <Row title="Pronunciar automáticamente" hint="Reproduce la palabra al presentarla y al responderla.">
            <Switch on={s.autoSpeak} label="Pronunciar automáticamente" onChange={(v) => void saveSettings({ autoSpeak: v })} />
          </Row>
        </div>
      </section>

      <section className="mb-10">
        <p className="eyebrow mb-1">Sonido</p>
        <div className="divide-y divide-line border-y border-line">
          <Row title="Volumen de efectos" hint="Confirmación al acertar, aviso al fallar y clic de teclas. En 0 queda en silencio.">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.soundVolume}
              onChange={(e) => void saveSettings({ soundVolume: Number(e.target.value) })}
              onPointerUp={() => testSounds(s.soundVolume)}
              className="w-40 accent-[var(--color-accent)]"
              aria-label="Volumen de efectos"
            />
            <span className="w-10 font-mono text-sm tabular-nums text-muted">{Math.round(s.soundVolume * 100)}</span>
            <Button size="sm" onClick={() => testSounds(s.soundVolume)}>
              Probar
            </Button>
          </Row>
          <Row title="Sonido al escribir" hint="Un clic suave con cada letra correcta.">
            <Switch on={s.keySounds} label="Sonido al escribir" onChange={(v) => void saveSettings({ keySounds: v })} />
          </Row>
        </div>
      </section>

      <AiSection endpoint={s.aiEndpoint} token={s.aiToken} />

      <section>
        <p className="eyebrow mb-1">Datos</p>
        <div className="divide-y divide-line border-y border-line">
          <InstallRow />
          <CloudRow enabled={s.cloudSync} connected={Boolean(s.aiEndpoint && s.aiToken)} onMessage={setMessage} />
          <Row title="Copia en archivo" hint="Descarga todo tu progreso en un archivo .json, o cárgalo desde uno.">
            <Button size="sm" onClick={() => void exportData()}>
              Exportar
            </Button>
            <Button size="sm" onClick={() => fileRef.current?.click()}>
              Importar
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void importData(f)
                e.target.value = ''
              }}
            />
          </Row>
          <Row title="Borrar progreso" hint="Elimina repasos, tiempos y palabras propias.">
            <Button size="sm" variant="ghost" className="!text-bad" onClick={() => void reset()}>
              Borrar todo
            </Button>
          </Row>
        </div>
        {message && <p className="mt-4 text-sm text-accent">{message}</p>}
      </section>
    </div>
  )
}

function AiSection({ endpoint, token }: { endpoint: string; token: string }) {
  // null = aún sin editar: se muestra lo guardado (que llega de forma asíncrona).
  const [urlDraft, setUrl] = useState<string | null>(null)
  const [tokDraft, setTok] = useState<string | null>(null)
  const url = urlDraft ?? endpoint
  const tok = tokDraft ?? token
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [testing, setTesting] = useState(false)

  const test = async () => {
    await saveSettings({ aiEndpoint: url.trim(), aiToken: tok.trim() })
    setTesting(true)
    setStatus(null)
    try {
      const reply = await chat('Reply with exactly: OK', [{ role: 'user', text: 'ping' }], { temperature: 0 })
      setStatus({ ok: true, text: `Conectado. La IA respondió: ${reply.trim().slice(0, 40)}` })
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : 'No se pudo conectar.' })
    }
    setTesting(false)
  }

  const field =
    'h-10 w-full rounded-xl border border-line bg-surface px-3.5 font-mono text-sm outline-none placeholder:text-faint focus:border-line-strong sm:w-80'

  return (
    <section className="mb-10">
      <p className="eyebrow mb-1">Inteligencia artificial</p>
      <div className="divide-y divide-line border-y border-line">
        <Row
          title="Backend de IA"
          hint="URL de tu worker (carpeta worker/ del repositorio). La clave de la IA vive allí, nunca en el navegador."
        >
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => void saveSettings({ aiEndpoint: url.trim() })}
            placeholder="https://english-lab-ai.tu-cuenta.workers.dev"
            className={field}
            aria-label="URL del backend de IA"
          />
        </Row>
        <Row title="Token de acceso" hint="El mismo APP_TOKEN que configuraste en el worker. Solo se guarda en este dispositivo.">
          <input
            type="password"
            value={tok}
            onChange={(e) => setTok(e.target.value)}
            onBlur={() => void saveSettings({ aiToken: tok.trim() })}
            placeholder="••••••••"
            className={field}
            aria-label="Token de acceso"
          />
          <Button size="sm" disabled={!url.trim() || !tok.trim() || testing} onClick={() => void test()}>
            {testing ? 'Probando…' : 'Probar conexión'}
          </Button>
        </Row>
      </div>
      {status && <p className={`mt-3 text-sm ${status.ok ? 'text-ok' : 'text-bad'}`}>{status.text}</p>}
    </section>
  )
}

function ago(at: number) {
  const min = Math.round((Date.now() - at) / 60_000)
  if (min < 1) return 'hace un momento'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `hace ${h} h`
  return new Date(at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
}

/** Sincronización con la nube (el mismo worker de la IA guarda el progreso en Cloudflare KV). */
function CloudRow({ enabled, connected, onMessage }: { enabled: boolean; connected: boolean; onMessage: (m: string) => void }) {
  const [st, setSt] = useState(syncStatus)
  useEffect(() => onSyncStatus(setSt), [])

  const restore = async () => {
    if (!confirm('Esto reemplaza el progreso de este dispositivo por la última copia de la nube. ¿Continuar?')) return
    try {
      const { at } = await restoreFromCloud()
      onMessage(`Progreso restaurado${at ? ` (copia de ${new Date(at).toLocaleString('es-CO')})` : ''}.`)
    } catch (e) {
      onMessage(e instanceof Error ? e.message : 'No se pudo restaurar.')
    }
  }

  const hint = !connected
    ? 'Conecta la IA (arriba) para guardar tu progreso en tu cuenta gratis de Cloudflare.'
    : st.error
      ? `Último intento falló: ${st.error}`
      : st.at
        ? `Guardado ${ago(st.at)}. Se sube solo cada pocos minutos y queda una copia por día.`
        : 'Aún no se ha subido. Se sube solo cada pocos minutos y queda una copia por día.'

  return (
    <Row title="Guardar en la nube" hint={hint}>
      <Switch on={enabled} label="Guardar en la nube automáticamente" onChange={(v) => void saveSettings({ cloudSync: v })} />
      <Button size="sm" disabled={!connected || st.busy} onClick={() => void syncNow().then((ok) => ok && onMessage('Progreso guardado en la nube.'))}>
        {st.busy ? 'Subiendo…' : 'Subir ahora'}
      </Button>
      <Button size="sm" disabled={!connected} onClick={() => void restore()}>
        Restaurar
      </Button>
    </Row>
  )
}

/** Instalar como app de escritorio (ícono propio, ventana sin barra del navegador). */
function InstallRow() {
  const { canInstall, installed, install } = useInstall()
  const hint = installed
    ? 'Ya la estás usando como app instalada.'
    : canInstall
      ? 'Crea un ícono en el escritorio y en el menú inicio; se abre en su propia ventana y funciona sin conexión.'
      : 'En Chrome o Edge: menú ⋮ → Transmitir, guardar y compartir → Instalar página como app (o el ícono de instalar en la barra de direcciones).'
  return (
    <Row title="App de escritorio" hint={hint}>
      {canInstall && !installed && (
        <Button size="sm" variant="primary" onClick={() => void install()}>
          Instalar
        </Button>
      )}
    </Row>
  )
}
