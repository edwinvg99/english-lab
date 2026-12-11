import { expand } from './contractions'
import { fold } from './text'

const NUMBERS: Record<string, string> = {
  '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven',
  '8': 'eight', '9': 'nine', '10': 'ten', '11': 'eleven', '12': 'twelve', '20': 'twenty', '100': 'hundred',
}

/** Palabras normalizadas para comparar lo dicho con lo esperado. */
export function tokens(s: string): string[] {
  return fold(expand(s))
    .replace(/%/g, ' percent')
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => NUMBERS[w] ?? w.replace(/'/g, ''))
}

export interface WordMatch {
  /** Palabra tal como aparece en la frase esperada. */
  word: string
  ok: boolean
}

/**
 * Compara la frase esperada con lo reconocido (alineación por subsecuencia común más larga).
 * Cada palabra de la frase original queda marcada como dicha o no.
 */
export function compareSpeech(expected: string, heard: string): { words: WordMatch[]; score: number } {
  const display = expected.split(/\s+/).filter(Boolean)
  // Una palabra mostrada puede expandirse en varias (I'm → i am): se guarda a qué palabra pertenece cada token.
  const exp: { t: string; owner: number }[] = []
  display.forEach((w, i) => tokens(w).forEach((t) => exp.push({ t, owner: i })))
  const got = tokens(heard)

  const n = exp.length
  const m = got.length
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = exp[i].t === got[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])

  const matched = new Array<boolean>(n).fill(false)
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (exp[i].t === got[j]) {
      matched[i] = true
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++
    else j++
  }

  const words = display.map((word, i) => {
    const own = exp.map((e, k) => (e.owner === i ? k : -1)).filter((k) => k >= 0)
    return { word, ok: own.length === 0 || own.every((k) => matched[k]) }
  })
  const scored = words.filter((w) => tokens(w.word).length > 0)
  const score = scored.length ? scored.filter((w) => w.ok).length / scored.length : 0
  return { words, score }
}
