/**
 * Backend mínimo de English Lab para la IA (Cloudflare Worker).
 *
 * - Guarda la clave del proveedor como secreto: nunca llega al navegador.
 * - Solo atiende al origen de la app y a quien envíe el token de acceso (APP_TOKEN).
 * - Limita peticiones por minuto y el tamaño de cada conversación.
 *
 * El cliente envía mensajes ya armados (sistema + historial) y recibe texto.
 */

export interface Env {
  GEMINI_API_KEY: string
  /** Token compartido con la app (Ajustes → IA). */
  APP_TOKEN: string
  /** Orígenes permitidos separados por comas, p. ej. "https://edwinvg99.github.io,http://localhost:5173". */
  ALLOWED_ORIGINS?: string
  GEMINI_MODEL?: string
  /** Peticiones por minuto por IP (por defecto 20). */
  RATE_LIMIT?: string
  /** Almacén del progreso sincronizado (Workers KV). */
  DATA?: Kv
}

/** Lo que usamos de Workers KV (sin depender de @cloudflare/workers-types). */
export interface Kv {
  put(key: string, value: string, opts?: { metadata?: unknown; expirationTtl?: number }): Promise<void>
  getWithMetadata(key: string): Promise<{ value: string | null; metadata: unknown }>
  list(opts: { prefix: string }): Promise<{ keys: { name: string; metadata?: unknown }[] }>
}

/** Tamaño máximo de una copia de seguridad (KV admite 25 MB por valor). */
export const MAX_SNAPSHOT = 8 * 1024 * 1024
/** Las copias diarias se guardan ~13 meses. */
const DAILY_TTL = 400 * 86400

/** Día en Colombia (UTC-5), para que la copia del día no cambie a las 7 p. m. */
export function dayKey(now = Date.now()): string {
  return new Date(now - 5 * 3600 * 1000).toISOString().slice(0, 10)
}

/**
 * Sincronización del progreso:
 *  PUT /sync            guarda la copia (última + una por día)
 *  GET /sync            devuelve la última copia
 *  GET /sync?day=AAAA-MM-DD  la copia de ese día
 *  GET /sync/history    lista los días guardados
 */
export async function handleSync(request: Request, env: Env, url: URL, headers: Record<string, string>): Promise<Response> {
  const kv = env.DATA
  if (!kv) return json({ error: 'El almacén de datos no está configurado' }, 501, headers)

  if (request.method === 'PUT' && url.pathname === '/sync') {
    const text = await request.text()
    if (text.length > MAX_SNAPSHOT) return json({ error: 'Copia demasiado grande' }, 413, headers)
    let data: { app?: unknown } | null
    try {
      data = JSON.parse(text)
    } catch {
      return json({ error: 'JSON inválido' }, 400, headers)
    }
    if (!data || typeof data !== 'object' || data.app !== 'english-lab') return json({ error: 'Formato de copia inválido' }, 400, headers)
    const at = Date.now()
    const day = dayKey(at)
    const meta = { at, day, size: text.length }
    await Promise.all([
      kv.put('snapshot:latest', text, { metadata: meta }),
      kv.put(`snapshot:${day}`, text, { metadata: meta, expirationTtl: DAILY_TTL }),
    ])
    return json({ ok: true, ...meta }, 200, headers)
  }

  if (request.method === 'GET' && url.pathname === '/sync/history') {
    const list = await kv.list({ prefix: 'snapshot:2' })
    const days = list.keys.map((k) => ({ day: k.name.slice(9), ...(k.metadata as object | undefined) })).sort((a, b) => (a.day < b.day ? 1 : -1))
    return json({ days }, 200, headers)
  }

  if (request.method === 'GET' && url.pathname === '/sync') {
    const day = url.searchParams.get('day')
    if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ error: 'Día inválido' }, 400, headers)
    const { value, metadata } = await kv.getWithMetadata(day ? `snapshot:${day}` : 'snapshot:latest')
    if (value === null) return json({ error: 'No hay copia guardada' }, 404, headers)
    const meta = (metadata ?? {}) as { at?: number }
    return new Response(value, {
      status: 200,
      headers: { ...headers, 'content-type': 'application/json', 'x-sync-at': String(meta.at ?? '') },
    })
  }

  return json({ error: 'No encontrado' }, 404, headers)
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}

export interface ChatRequest {
  system: string
  messages: ChatMessage[]
  /** Pedir respuesta en JSON. */
  json?: boolean
  temperature?: number
}

export const LIMITS = { messages: 60, chars: 24_000, system: 6_000 }

/** Valida el cuerpo de la petición. Devuelve un mensaje de error o null. */
export function validate(body: unknown): string | null {
  if (!body || typeof body !== 'object') return 'Cuerpo inválido'
  const b = body as Partial<ChatRequest>
  if (typeof b.system !== 'string' || b.system.length > LIMITS.system) return 'Instrucción de sistema inválida'
  if (!Array.isArray(b.messages) || b.messages.length === 0 || b.messages.length > LIMITS.messages) return 'Mensajes inválidos'
  let total = 0
  for (const m of b.messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.text !== 'string') return 'Mensaje inválido'
    total += m.text.length
  }
  if (total > LIMITS.chars) return 'Conversación demasiado larga'
  if (b.messages[b.messages.length - 1].role !== 'user') return 'El último mensaje debe ser del usuario'
  if (b.temperature !== undefined && (typeof b.temperature !== 'number' || b.temperature < 0 || b.temperature > 2))
    return 'Temperatura inválida'
  return null
}

/** Ventana fija por IP. Vive en la memoria del isolate: suficiente para uso personal. */
const hits = new Map<string, { start: number; count: number }>()

export function rateLimited(ip: string, limit: number, now = Date.now()): boolean {
  const entry = hits.get(ip)
  if (!entry || now - entry.start >= 60_000) {
    hits.set(ip, { start: now, count: 1 })
    return false
  }
  entry.count++
  return entry.count > limit
}

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta'

/** Modelo elegido automáticamente cuando el configurado ya no existe (se recuerda mientras viva el isolate). */
let fallbackModel: string | null = null

type ModelInfo = { name: string; supportedGenerationMethods?: string[] }

/** Modelos Flash estables que generan texto, del más reciente al más antiguo (los "lite" después). */
export function flashModels(models: ModelInfo[]): string[] {
  const ids = models
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((id) => /^gemini-[\d.]+-flash(-lite)?$/.test(id))
  const version = (id: string) => parseFloat(id.slice(7))
  return ids.sort((a, b) => Number(a.endsWith('-lite')) - Number(b.endsWith('-lite')) || version(b) - version(a))
}

/** El Flash estable más reciente (sin "lite"). */
export function pickFlash(models: ModelInfo[]): string | null {
  return flashModels(models).find((id) => !id.endsWith('-lite')) ?? null
}

async function listModels(env: Env): Promise<ModelInfo[]> {
  const res = await fetch(`${GEMINI}/models?pageSize=200`, { headers: { 'x-goog-api-key': env.GEMINI_API_KEY } })
  const data = (await res.json().catch(() => ({}))) as { models?: ModelInfo[] }
  return data.models ?? []
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** Errores pasajeros del proveedor: saturación, límite momentáneo o fallo interno. */
const transient = (status: number) => status === 503 || status === 429 || status === 500

/** Si el modelo no acepta apagar el razonamiento, se deja de enviar esa opción. */
let thinkingUnsupported = false
// Nota: si algún modelo no acepta estas opciones, se reintenta sin ellas (ver abajo).

async function generate(env: Env, model: string, req: ChatRequest): Promise<Response> {
  const send = (withThinking: boolean) =>
    fetch(`${GEMINI}/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: req.messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] })),
        generationConfig: {
          temperature: req.temperature ?? 0.7,
          ...(req.json ? { responseMimeType: 'application/json' } : {}),
          // Respuestas cortas de conversación: sin razonamiento extra, mucho más rápidas.
          // Gemini 3 usa thinkingLevel; los anteriores, thinkingBudget.
          ...(withThinking
            ? { thinkingConfig: /^gemini-[3-9]/.test(model) ? { thinkingLevel: 'minimal' } : { thinkingBudget: 0 } }
            : {}),
        },
      }),
    })
  if (thinkingUnsupported) return send(false)
  const res = await send(true)
  if (res.status === 400) {
    const message = ((await res.clone().json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? ''
    if (/thinking/i.test(message)) {
      thinkingUnsupported = true
      return send(false)
    }
  }
  return res
}

async function callGemini(env: Env, req: ChatRequest, trace: string[] = []): Promise<string> {
  if (!env.GEMINI_API_KEY) throw new Error('Falta el secreto GEMINI_API_KEY en el worker')
  let model = fallbackModel ?? (env.GEMINI_MODEL || 'gemini-3.8-flash')
  let res = await generate(env, model, req)
  trace.push(`${model}:${res.status}`)

  // Modelo retirado: elegir el Flash disponible más reciente.
  if (res.status === 404 && !fallbackModel) {
    fallbackModel = pickFlash(await listModels(env))
    if (fallbackModel) res = await generate(env, (model = fallbackModel), req)
    trace.push(`${model}:${res.status}`)
  }

  // Saturación: reintentar con espera y, si sigue, probar otros modelos Flash.
  for (const wait of [700, 1800]) {
    if (!transient(res.status)) break
    await sleep(wait)
    res = await generate(env, model, req)
    trace.push(`${model}:${res.status}`)
  }
  if (transient(res.status)) {
    for (const other of flashModels(await listModels(env)).filter((id) => id !== model).slice(0, 3)) {
      res = await generate(env, other, req)
      trace.push(`${other}:${res.status}`)
      if (!transient(res.status)) break
    }
  }

  if (!res.ok) {
    if (transient(res.status)) throw new Error('La IA de Google está saturada en este momento. Intenta de nuevo en un minuto.')
    // El mensaje de Gemini ayuda a diagnosticar (modelo inexistente, clave inválida, cuota). Nunca incluye la clave.
    const detail = ((await res.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message
    throw new Error(`Proveedor respondió ${res.status}${detail ? `: ${detail.slice(0, 300)}` : ''}`)
  }
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
  if (!text) throw new Error('Respuesta vacía del proveedor')
  return text
}

function cors(origin: string | null, env: Env): Record<string, string> {
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const ok = origin && (allowed.length === 0 || allowed.includes(origin))
  return {
    ...(ok ? { 'access-control-allow-origin': origin } : {}),
    'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
    'access-control-allow-headers': 'content-type, x-app-token',
    'access-control-max-age': '86400',
    'access-control-expose-headers': 'x-ai-trace, x-sync-at',
    vary: 'origin',
  }
}

function json(data: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(data), { status, headers: { ...headers, 'content-type': 'application/json' } })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('origin')
    const headers = cors(origin, env)
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    const isSync = url.pathname === '/sync' || url.pathname === '/sync/history'
    if (!isSync && (url.pathname !== '/chat' || request.method !== 'POST')) return json({ error: 'No encontrado' }, 404, headers)
    if (!headers['access-control-allow-origin'] && origin) return json({ error: 'Origen no permitido' }, 403, headers)
    if (!env.APP_TOKEN || request.headers.get('x-app-token') !== env.APP_TOKEN)
      return json({ error: 'Token de acceso inválido' }, 401, headers)
    if (isSync) return handleSync(request, env, url, headers)

    const ip = request.headers.get('cf-connecting-ip') ?? 'local'
    if (rateLimited(ip, Number(env.RATE_LIMIT) || 20)) return json({ error: 'Demasiadas peticiones, espera un minuto' }, 429, headers)

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return json({ error: 'JSON inválido' }, 400, headers)
    }
    const problem = validate(body)
    if (problem) return json({ error: problem }, 400, headers)

    try {
      const trace: string[] = []
      const started = Date.now()
      const text = await callGemini(env, body as ChatRequest, trace)
      // Diagnóstico: qué modelo respondió, intentos y tiempo (sin datos sensibles).
      return json({ text }, 200, { ...headers, 'x-ai-trace': `${trace.join(',')} ${Date.now() - started}ms` })
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : 'Error del proveedor' }, 502, headers)
    }
  },
}
