import { useEffect, useRef } from 'react'
import { logActivity } from '../lib/activity'
import type { ActivityKind } from '../lib/types'

const IDLE_MS = 45_000
const FLUSH_MS = 15_000

/**
 * Mide el tiempo real de estudio en una pantalla.
 * Solo cuenta mientras la pestaña está visible y hubo interacción en los últimos 45 s.
 */
export function useActivityTimer(kind: ActivityKind, enabled = true): void {
  const lastInput = useRef(0)
  const pending = useRef(0)

  useEffect(() => {
    if (!enabled) return
    lastInput.current = Date.now()
    const touch = () => {
      lastInput.current = Date.now()
    }
    const events = ['keydown', 'pointerdown', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))

    let lastTick = Date.now()
    const tick = setInterval(() => {
      const now = Date.now()
      const active = document.visibilityState === 'visible' && now - lastInput.current < IDLE_MS
      if (active) pending.current += (now - lastTick) / 1000
      lastTick = now
    }, 1000)

    const flush = () => {
      const s = Math.floor(pending.current)
      if (s > 0) {
        pending.current -= s
        void logActivity(kind, s)
      }
    }
    const flusher = setInterval(flush, FLUSH_MS)
    window.addEventListener('pagehide', flush)

    return () => {
      events.forEach((e) => window.removeEventListener(e, touch))
      clearInterval(tick)
      clearInterval(flusher)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [kind, enabled])
}
