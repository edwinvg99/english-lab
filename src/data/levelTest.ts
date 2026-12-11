/** Banco de la prueba de nivel. Bandas de frecuencia aproximadas (palabras más comunes del inglés). */
export interface VocabBand {
  /** Hasta qué rango de frecuencia llega la banda. */
  upTo: number
  words: string[]
}

export const VOCAB_BANDS: VocabBand[] = [
  { upTo: 1000, words: ['time', 'people', 'water', 'number', 'believe', 'child', 'money', 'carry', 'answer', 'early'] },
  { upTo: 2000, words: ['borrow', 'suggest', 'weather', 'wonder', 'journey', 'ancient', 'scared', 'smell', 'pretend', 'thick'] },
  { upTo: 3000, words: ['bargain', 'overwhelm', 'steady', 'reluctant', 'hesitate', 'shrink', 'grief', 'enormous', 'tidy', 'rumor'] },
  { upTo: 5000, words: ['cunning', 'sullen', 'linger', 'abide', 'wield', 'brittle', 'thrifty', 'gauge', 'plight', 'quaint'] },
  { upTo: 8000, words: ['wistful', 'cajole', 'squander', 'haggard', 'meander', 'flimsy', 'disparage', 'rancid', 'frugal', 'nonchalant'] },
]

/** Palabras inventadas: marcar que las conoces descuenta puntaje (corrige la adivinanza). */
export const PSEUDO_WORDS = ['plorish', 'brastle', 'gloveny', 'fendrous', 'quillage', 'morbet', 'skelving', 'droffle', 'nastrate', 'blenturous']

export interface ChoiceQuestion {
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1'
  prompt: string
  /** La primera opción es la correcta; se barajan al mostrarlas. */
  options: string[]
}

export const GRAMMAR_QUESTIONS: ChoiceQuestion[] = [
  { level: 'A1', prompt: 'She ___ a developer.', options: ['is', 'are', 'am'] },
  { level: 'A1', prompt: '___ you like coffee?', options: ['Do', 'Does', 'Are'] },
  { level: 'A1', prompt: 'There ___ two bugs in this file.', options: ['are', 'is', 'be'] },
  { level: 'A2', prompt: 'I ___ the report yesterday.', options: ['sent', 'send', 'have sent'] },
  { level: 'A2', prompt: 'He ___ working from home today.', options: ['is', 'does', 'has'] },
  { level: 'A2', prompt: 'This laptop is ___ than the old one.', options: ['faster', 'more fast', 'fastest'] },
  { level: 'B1', prompt: 'I ___ here since 2021.', options: ['have worked', 'work', 'am working'] },
  { level: 'B1', prompt: 'If it rains, we ___ the meeting online.', options: ['will have', 'would have', 'had'] },
  { level: 'B1', prompt: 'The tests ___ by the CI every night.', options: ['are run', 'run', 'are running'] },
  { level: 'B2', prompt: 'If I ___ about the bug, I would have fixed it.', options: ['had known', 'knew', 'have known'] },
  { level: 'B2', prompt: 'She suggested ___ the deploy until Monday.', options: ['postponing', 'to postpone', 'postpone'] },
  { level: 'B2', prompt: 'By the time we launch, we ___ three months on this.', options: ['will have spent', 'will spend', 'have spent'] },
  { level: 'C1', prompt: 'Hardly ___ the release when the first bug appeared.', options: ['had we shipped', 'we had shipped', 'did we ship'] },
  { level: 'C1', prompt: "It's high time we ___ the legacy code.", options: ['refactored', 'refactor', 'will refactor'] },
]

export const LISTENING_QUESTIONS: ChoiceQuestion[] = [
  { level: 'A1', prompt: "I'll send it tomorrow.", options: ["I'll send it tomorrow.", 'I sent it tomorrow.', "I'll sell it tomorrow."] },
  { level: 'A2', prompt: 'Can you share your screen?', options: ['Can you share your screen?', 'Can you change your screen?', 'Can you share your scream?'] },
  { level: 'A2', prompt: 'We shipped the fix last night.', options: ['We shipped the fix last night.', 'We ship the fix last night.', 'We skipped the fix last night.'] },
  { level: 'B1', prompt: "She's been working on it all week.", options: ["She's been working on it all week.", "She's working on it all week.", 'She was working on it all week.'] },
  { level: 'B1', prompt: 'I thought it would take longer.', options: ['I thought it would take longer.', 'I taught it would take longer.', 'I thought it would make longer.'] },
  { level: 'B2', prompt: "If we'd known, we wouldn't have deployed.", options: ["If we'd known, we wouldn't have deployed.", "If we know, we won't deploy.", "If we'd known, we would have deployed."] },
]
