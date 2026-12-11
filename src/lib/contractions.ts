/**
 * Formas equivalentes de una respuesta con y sin contracciones:
 * "She doesn't work" acepta también "She does not work", y al revés.
 */
const PAIRS: [string, string][] = [
  ["I'm", 'I am'],
  ["you're", 'you are'],
  ["we're", 'we are'],
  ["they're", 'they are'],
  ["he's", 'he is'],
  ["she's", 'she is'],
  ["it's", 'it is'],
  ["that's", 'that is'],
  ["there's", 'there is'],
  ["what's", 'what is'],
  ["isn't", 'is not'],
  ["aren't", 'are not'],
  ["wasn't", 'was not'],
  ["weren't", 'were not'],
  ["don't", 'do not'],
  ["doesn't", 'does not'],
  ["didn't", 'did not'],
  ["haven't", 'have not'],
  ["hasn't", 'has not'],
  ["won't", 'will not'],
  ["can't", 'cannot'],
  ["couldn't", 'could not'],
  ["shouldn't", 'should not'],
  ["mustn't", 'must not'],
  ["I've", 'I have'],
  ["we've", 'we have'],
  ["they've", 'they have'],
  ["you've", 'you have'],
  ["I'll", 'I will'],
  ["we'll", 'we will'],
  ["it'll", 'it will'],
  ["you'll", 'you will'],
  ["they'll", 'they will'],
  ["I'd", 'I would'],
]

const norm = (s: string) => s.replace(/[’‘]/g, "'")

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function replaceAll(s: string, from: string, to: string): string {
  return s.replace(new RegExp(`\\b${escape(from)}(?![\\w'])`, 'gi'), (m) =>
    // Conserva la mayúscula inicial.
    m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to,
  )
}

export function expand(s: string): string {
  return PAIRS.reduce((acc, [short, long]) => replaceAll(acc, short, long), norm(s))
}

export function contract(s: string): string {
  // "cannot" se contrae; "will not" → "won't", etc.
  return PAIRS.reduce((acc, [short, long]) => replaceAll(acc, long, short), norm(s))
}

/** La respuesta original más sus variantes con y sin contracciones, sin repetidos. */
export function variants(answer: string): string[] {
  const out = [norm(answer), expand(answer), contract(answer)]
  return [...new Set(out)]
}
