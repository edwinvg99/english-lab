import { afterEach, describe, expect, it, vi } from 'vitest'
import worker, { flashModels, pickFlash, rateLimited, validate, type Env } from './index'

const env: Env = { GEMINI_API_KEY: 'k', APP_TOKEN: 't', ALLOWED_ORIGINS: 'https://app.test' }
const body = { system: 's', messages: [{ role: 'user', text: 'hi' }] }

function req(init: { token?: string; origin?: string; body?: unknown; method?: string; path?: string } = {}) {
  return new Request(`https://w.test${init.path ?? '/chat'}`, {
    method: init.method ?? 'POST',
    headers: { 'x-app-token': init.token ?? 't', origin: init.origin ?? 'https://app.test', 'cf-connecting-ip': String(Math.random()) },
    body: init.method === 'OPTIONS' ? undefined : JSON.stringify(init.body ?? body),
  })
}

afterEach(() => vi.unstubAllGlobals())

describe('validate', () => {
  it('acepta una petición correcta y rechaza las malas', () => {
    expect(validate(body)).toBeNull()
    expect(validate({ ...body, messages: [] })).not.toBeNull()
    expect(validate({ ...body, messages: [{ role: 'assistant', text: 'x' }] })).not.toBeNull()
    expect(validate({ ...body, messages: [{ role: 'user', text: 'x'.repeat(30_000) }] })).not.toBeNull()
  })
})

describe('rateLimited', () => {
  it('corta al pasar el límite y se reinicia al minuto', () => {
    const ip = 'ip-test'
    for (let i = 0; i < 3; i++) expect(rateLimited(ip, 3, 1000)).toBe(false)
    expect(rateLimited(ip, 3, 1000)).toBe(true)
    expect(rateLimited(ip, 3, 62_000)).toBe(false)
  })
})

describe('worker', () => {
  it('exige token y origen permitido', async () => {
    expect((await worker.fetch(req({ token: 'x' }), env)).status).toBe(401)
    expect((await worker.fetch(req({ origin: 'https://evil.test' }), env)).status).toBe(403)
  })
  it('responde el preflight con CORS', async () => {
    const res = await worker.fetch(req({ method: 'OPTIONS' }), env)
    expect(res.status).toBe(204)
    expect(res.headers.get('access-control-allow-origin')).toBe('https://app.test')
  })
  it('llama al proveedor sin exponer la clave y devuelve el texto', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hello!' }] } }] }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const res = await worker.fetch(req(), env)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ text: 'Hello!' })
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).not.toContain('k')
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('k')
  })
})

describe('pickFlash', () => {
  it('elige el Flash estable más reciente', () => {
    const g = ['generateContent']
    expect(
      pickFlash([
        { name: 'models/gemini-2.5-flash', supportedGenerationMethods: g },
        { name: 'models/gemini-3.0-flash', supportedGenerationMethods: g },
        { name: 'models/gemini-3.5-flash-preview', supportedGenerationMethods: g },
        { name: 'models/gemini-3.5-pro', supportedGenerationMethods: g },
        { name: 'models/embedding-001', supportedGenerationMethods: ['embedContent'] },
      ]),
    ).toBe('gemini-3.0-flash')
    expect(pickFlash([])).toBeNull()
  })
})

describe('flashModels', () => {
  it('ordena los Flash recientes primero y los lite al final', () => {
    const g = ['generateContent']
    const names = ['gemini-2.5-flash', 'gemini-3.0-flash', 'gemini-2.5-flash-lite', 'gemini-3.0-pro']
    expect(flashModels(names.map((n) => ({ name: `models/${n}`, supportedGenerationMethods: g })))).toEqual([
      'gemini-3.0-flash',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
    ])
  })
})

describe('reintentos', () => {
  it('reintenta cuando el proveedor está saturado', async () => {
    let calls = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls++
        return calls < 2
          ? new Response(JSON.stringify({ error: { message: 'high demand' } }), { status: 503 })
          : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hi' }] } }] }), { status: 200 })
      }),
    )
    const res = await worker.fetch(req(), env)
    expect(await res.json()).toEqual({ text: 'Hi' })
    expect(calls).toBe(2)
  })
})

describe('sync', () => {
  function memoryKv() {
    const store = new Map<string, { value: string; metadata: unknown }>()
    return {
      store,
      put: async (k: string, value: string, o?: { metadata?: unknown }) => void store.set(k, { value, metadata: o?.metadata }),
      getWithMetadata: async (k: string) => store.get(k) ?? { value: null, metadata: null },
      list: async ({ prefix }: { prefix: string }) => ({
        keys: [...store.entries()].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.metadata })),
      }),
    }
  }
  const snap = { app: 'english-lab', version: 1, attempts: [{ itemId: 'have', errors: 0 }] }

  it('guarda la copia (última y del día), la devuelve y lista el historial', async () => {
    const kv = memoryKv()
    const e = { ...env, DATA: kv }
    const put = await worker.fetch(req({ path: '/sync', method: 'PUT', body: snap }), e)
    expect(put.status).toBe(200)
    expect(kv.store.has('snapshot:latest')).toBe(true)
    expect([...kv.store.keys()].some((k) => /^snapshot:\d{4}-\d{2}-\d{2}$/.test(k))).toBe(true)

    const get = await worker.fetch(new Request('https://w.test/sync', { headers: { 'x-app-token': 't' } }), e)
    expect(await get.json()).toEqual(snap)

    const hist = await worker.fetch(new Request('https://w.test/sync/history', { headers: { 'x-app-token': 't' } }), e)
    expect(((await hist.json()) as { days: unknown[] }).days).toHaveLength(1)
  })

  it('exige token y rechaza copias inválidas', async () => {
    const e = { ...env, DATA: memoryKv() }
    expect((await worker.fetch(new Request('https://w.test/sync'), e)).status).toBe(401)
    expect((await worker.fetch(req({ path: '/sync', method: 'PUT', body: { nope: 1 } }), e)).status).toBe(400)
    expect((await worker.fetch(new Request('https://w.test/sync?day=x', { headers: { 'x-app-token': 't' } }), e)).status).toBe(400)
    expect((await worker.fetch(new Request('https://w.test/sync', { headers: { 'x-app-token': 't' } }), e)).status).toBe(404)
  })
})
