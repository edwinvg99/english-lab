import { describe, expect, it } from 'vitest'
import { addDays, streak } from './dates'

describe('fechas', () => {
  it('suma días cruzando meses', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('cuenta la racha desde hoy', () => {
    const days = new Set(['2026-12-09', '2026-12-10', '2026-12-11'])
    expect(streak(days, '2026-12-11')).toBe(3)
  })
  it('mantiene la racha si hoy aún no hay actividad', () => {
    const days = new Set(['2026-12-09', '2026-12-10'])
    expect(streak(days, '2026-12-11')).toBe(2)
  })
  it('la racha se rompe con un día vacío', () => {
    const days = new Set(['2026-12-07', '2026-12-10'])
    expect(streak(days, '2026-12-11')).toBe(1)
  })
})
