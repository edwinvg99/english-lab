import type { Level } from '../lib/types'

/**
 * Ruta de gramática A1 → B1, con ejemplos del trabajo en software.
 *
 * Ejercicios:
 * - build:     armar la frase en inglés a partir del español; se muestran las palabras desordenadas como ayuda.
 * - fill:      completar el hueco ___ ; `hint` es la pista entre paréntesis.
 * - transform: reescribir la frase según la instrucción.
 * - translate: traducir sin ayuda.
 * Las respuestas aceptan con y sin contracciones automáticamente. `alt` agrega otras respuestas válidas.
 */
export type GrammarExercise =
  | { t: 'build'; es: string; en: string; alt?: string[] }
  | { t: 'fill'; text: string; answer: string; hint?: string; es?: string; alt?: string[] }
  | { t: 'transform'; from: string; instr: string; to: string; alt?: string[] }
  | { t: 'translate'; es: string; en: string; alt?: string[] }

export interface Lesson {
  id: string
  title: string
  en: string
  level: Level
  summary: string
  /** Explicación en párrafos cortos. */
  explanation: string[]
  /** Fórmulas: estructura → ejemplo. */
  forms: { label: string; form: string; example: string }[]
  examples: [en: string, es: string][]
  tips?: string[]
  exercises: GrammarExercise[]
}

export const LESSONS: Lesson[] = [
  {
    id: 'to-be',
    title: 'El verbo to be',
    en: 'am · is · are',
    level: 'A1',
    summary: 'Ser y estar en una sola palabra. La base de casi todo.',
    explanation: [
      'En inglés "ser" y "estar" son el mismo verbo: to be. Cambia según la persona: I am, he/she/it is, you/we/they are.',
      'Para negar se agrega not después del verbo. Para preguntar, el verbo va antes del sujeto.',
      'En inglés la frase siempre necesita sujeto: "Es fácil" es "It is easy", nunca solo "Is easy".',
    ],
    forms: [
      { label: 'Afirmativa', form: 'sujeto + am/is/are + …', example: 'The server is down.' },
      { label: 'Negativa', form: 'sujeto + am/is/are + not + …', example: "The tests aren't ready." },
      { label: 'Pregunta', form: 'Am/Is/Are + sujeto + …?', example: 'Are you available?' },
    ],
    examples: [
      ['I am a backend developer.', 'Soy desarrollador backend.'],
      ['She is in a meeting.', 'Ella está en una reunión.'],
      ['It is not my fault.', 'No es mi culpa.'],
      ['Is the build green?', '¿La compilación está en verde?'],
    ],
    tips: ['Contracciones: I’m, you’re, he’s, it’s, we’re, they’re · isn’t, aren’t.'],
    exercises: [
      { t: 'fill', text: 'I ___ a software engineer.', answer: 'am', es: 'Soy ingeniero de software.' },
      { t: 'fill', text: 'The API ___ very slow today.', answer: 'is', es: 'La API está muy lenta hoy.' },
      { t: 'fill', text: 'We ___ ready for the demo.', answer: 'are', es: 'Estamos listos para la demo.' },
      { t: 'build', es: 'Ella está en una reunión.', en: 'She is in a meeting.' },
      { t: 'build', es: 'Es fácil de usar.', en: 'It is easy to use.' },
      { t: 'transform', from: 'The database is online.', instr: 'Hazla negativa', to: "The database isn't online." },
      { t: 'transform', from: 'You are busy.', instr: 'Hazla pregunta', to: 'Are you busy?' },
      { t: 'translate', es: 'No estoy seguro.', en: "I'm not sure." },
    ],
  },
  {
    id: 'i-vs-im',
    title: "I o I'm",
    en: "I work · I'm working · I worked",
    level: 'A1',
    summary: "Tu error más frecuente: usar I'm (yo estoy/soy) delante de cualquier verbo.",
    explanation: [
      "I'm es la contracción de I am: \"yo estoy\" o \"yo soy\". Solo va con un adjetivo, un lugar, un sustantivo o un verbo en -ing.",
      'Con un verbo normal va solo I: I work (trabajo), I need (necesito), I fixed (arreglé). Nunca "I\'m work" ni "I\'m worked".',
      "Para negar no se usa I'm not + verbo: en presente es I don't + verbo; en pasado, I didn't + verbo (sin -ed).",
    ],
    forms: [
      { label: 'Estado o -ing', form: "I'm + adjetivo / lugar / verbo-ing", example: "I'm busy. I'm working on it." },
      { label: 'Presente', form: 'I + verbo', example: 'I work on the frontend.' },
      { label: 'Pasado', form: 'I + verbo-ed (o irregular)', example: 'I fixed the login bug.' },
      { label: 'Negar', form: "I don't / I didn't + verbo", example: "I didn't push the code." },
    ],
    examples: [
      ['I worked on ticket 500.', 'Trabajé en el ticket 500.'],
      ["I'm deploying the changes.", 'Estoy desplegando los cambios.'],
      ["I don't need help with this ticket.", 'No necesito ayuda con este ticket.'],
      ["I didn't push the code yesterday.", 'No subí el código ayer.'],
    ],
    tips: [
      "Prueba rápida: si en español dirías \"estoy\" o \"soy\", usa I'm. Si no, usa solo I.",
      'Se trabaja en un ticket con on: work on ticket 500, focus on the deploy.',
    ],
    exercises: [
      { t: 'fill', text: 'I ___ working on ticket 500.', answer: 'am', es: 'Estoy trabajando en el ticket 500.' },
      { t: 'fill', text: '___ fixed a bug on the login page.', answer: 'I', es: 'Arreglé un error en la página de inicio de sesión.' },
      { t: 'fill', text: 'I ___ need help with this ticket.', answer: "don't", es: 'No necesito ayuda con este ticket.' },
      { t: 'fill', text: 'I ___ push the code yesterday.', answer: "didn't", es: 'No subí el código ayer.' },
      { t: 'fill', text: "I'm ___ the changes right now.", answer: 'deploying', hint: 'deploy', es: 'Estoy desplegando los cambios ahora mismo.' },
      { t: 'build', es: 'Trabajé en el ticket 500.', en: 'I worked on ticket 500.' },
      { t: 'build', es: 'Estoy revisando tu pull request.', en: "I'm reviewing your pull request." },
      { t: 'transform', from: 'I fix bugs.', instr: 'Pásala a pasado', to: 'I fixed bugs.' },
      { t: 'transform', from: 'I pushed the code.', instr: 'Hazla negativa', to: "I didn't push the code." },
      { t: 'transform', from: 'I work on the frontend.', instr: 'Ahora mismo (presente continuo)', to: "I'm working on the frontend." },
      { t: 'translate', es: 'No necesito ayuda.', en: "I don't need help." },
      { t: 'translate', es: 'Lo voy a hacer esta noche.', en: "I'm going to do it tonight.", alt: ['I will do it tonight.'] },
      { t: 'translate', es: 'Ya casi termino.', en: "I'm almost done.", alt: ["I'm almost finished."] },
      { t: 'translate', es: 'Ayer arreglé un error.', en: 'I fixed a bug yesterday.', alt: ['Yesterday I fixed a bug.', 'Yesterday, I fixed a bug.'] },
    ],
  },
  {
    id: 'present-simple',
    title: 'Presente simple',
    en: 'I work · she works',
    level: 'A1',
    summary: 'Rutinas, hechos y cosas que pasan siempre.',
    explanation: [
      'Se usa para hábitos y verdades: lo que haces normalmente, cómo funciona algo.',
      'Con he, she e it el verbo lleva -s: she works, it runs, he fixes (verbos en -sh, -ch, -x, -o llevan -es).',
      'Para negar y preguntar se usa do / does + verbo sin -s: she doesn’t work, does it run?',
    ],
    forms: [
      { label: 'Afirmativa', form: 'sujeto + verbo (+s con he/she/it)', example: 'The app runs on Linux.' },
      { label: 'Negativa', form: "sujeto + don't/doesn't + verbo", example: "It doesn't work on Safari." },
      { label: 'Pregunta', form: 'Do/Does + sujeto + verbo?', example: 'Do you use Docker?' },
    ],
    examples: [
      ['I start work at eight.', 'Empiezo a trabajar a las ocho.'],
      ['She writes the documentation.', 'Ella escribe la documentación.'],
      ["We don't deploy on Fridays.", 'No desplegamos los viernes.'],
      ['Does the API return JSON?', '¿La API devuelve JSON?'],
    ],
    tips: ['Palabras que acompañan: always, usually, often, sometimes, never, every day.'],
    exercises: [
      { t: 'fill', text: 'She ___ in the backend team.', answer: 'works', hint: 'work' },
      { t: 'fill', text: 'The function ___ a list.', answer: 'returns', hint: 'return' },
      { t: 'fill', text: '___ you use TypeScript at work?', answer: 'Do' },
      { t: 'build', es: 'Normalmente empiezo a las nueve.', en: 'I usually start at nine.' },
      { t: 'build', es: 'Él arregla los errores rápido.', en: 'He fixes bugs quickly.' },
      { t: 'transform', from: 'The app works offline.', instr: 'Hazla negativa', to: "The app doesn't work offline." },
      { t: 'transform', from: 'She reviews the code.', instr: 'Hazla pregunta', to: 'Does she review the code?' },
      { t: 'translate', es: 'No uso Windows.', en: "I don't use Windows." },
    ],
  },
  {
    id: 'present-continuous',
    title: 'Presente continuo',
    en: 'I am working',
    level: 'A1',
    summary: 'Lo que está pasando ahora o en estos días.',
    explanation: [
      'Se forma con to be + verbo terminado en -ing. Equivale a "estoy haciendo".',
      'Se usa para acciones en curso ("ahora mismo") y para proyectos temporales ("esta semana").',
      'Verbos de estado como know, like, want, need casi nunca van en -ing: "I need help", no "I’m needing help".',
    ],
    forms: [
      { label: 'Afirmativa', form: 'sujeto + am/is/are + verbo-ing', example: "I'm fixing the login bug." },
      { label: 'Negativa', form: 'sujeto + am/is/are + not + verbo-ing', example: "It isn't loading." },
      { label: 'Pregunta', form: 'Am/Is/Are + sujeto + verbo-ing?', example: 'Are you working on it?' },
    ],
    examples: [
      ["I'm working on the payment module.", 'Estoy trabajando en el módulo de pagos.'],
      ['The server is restarting.', 'El servidor se está reiniciando.'],
      ["We aren't using that library anymore.", 'Ya no estamos usando esa librería.'],
    ],
    tips: ['Ortografía: run → running, write → writing, fix → fixing.'],
    exercises: [
      { t: 'fill', text: "I'm ___ on it right now.", answer: 'working', hint: 'work' },
      { t: 'fill', text: 'The page is ___ very slowly.', answer: 'loading', hint: 'load' },
      { t: 'fill', text: 'They are ___ the tests.', answer: 'running', hint: 'run' },
      { t: 'build', es: 'Estamos migrando la base de datos.', en: 'We are migrating the database.' },
      { t: 'build', es: '¿Estás compartiendo tu pantalla?', en: 'Are you sharing your screen?' },
      { t: 'transform', from: 'She is writing the report.', instr: 'Hazla negativa', to: "She isn't writing the report." },
      { t: 'transform', from: 'I work from home.', instr: 'Pásala a "ahora mismo"', to: "I'm working from home." },
      { t: 'translate', es: 'Estoy esperando la respuesta.', en: "I'm waiting for the response." },
    ],
  },
  {
    id: 'past-simple',
    title: 'Pasado simple',
    en: 'I fixed · I wrote',
    level: 'A2',
    summary: 'Acciones terminadas en un momento del pasado.',
    explanation: [
      'Los verbos regulares agregan -ed: fix → fixed, deploy → deployed. Muchos verbos comunes son irregulares: write → wrote, find → found, go → went.',
      'Para negar y preguntar se usa did + verbo en su forma base (sin -ed): I didn’t fix it, did you send it?',
      'To be tiene su propio pasado: was (I, he, she, it) y were (you, we, they).',
    ],
    forms: [
      { label: 'Afirmativa', form: 'sujeto + verbo-ed / irregular', example: 'I fixed the bug yesterday.' },
      { label: 'Negativa', form: "sujeto + didn't + verbo base", example: "We didn't finish on time." },
      { label: 'Pregunta', form: 'Did + sujeto + verbo base?', example: 'Did you push the changes?' },
    ],
    examples: [
      ['The build failed last night.', 'La compilación falló anoche.'],
      ['I wrote the tests on Monday.', 'Escribí las pruebas el lunes.'],
      ['The meeting was long.', 'La reunión fue larga.'],
      ["We didn't find the problem.", 'No encontramos el problema.'],
    ],
    tips: ['Irregulares clave: be–was/were, have–had, do–did, go–went, get–got, make–made, take–took, write–wrote, find–found, send–sent, build–built, run–ran.'],
    exercises: [
      { t: 'fill', text: 'I ___ the bug yesterday.', answer: 'fixed', hint: 'fix' },
      { t: 'fill', text: 'She ___ the email this morning.', answer: 'sent', hint: 'send' },
      { t: 'fill', text: 'We ___ a new feature last week.', answer: 'built', hint: 'build' },
      { t: 'fill', text: 'The servers ___ down for an hour.', answer: 'were', hint: 'be' },
      { t: 'build', es: 'Encontré el error en los registros.', en: 'I found the error in the logs.' },
      { t: 'transform', from: 'They deployed the app.', instr: 'Hazla negativa', to: "They didn't deploy the app." },
      { t: 'transform', from: 'You wrote the documentation.', instr: 'Hazla pregunta', to: 'Did you write the documentation?' },
      { t: 'translate', es: '¿Qué pasó ayer?', en: 'What happened yesterday?' },
    ],
  },
  {
    id: 'future',
    title: 'Futuro: will y going to',
    en: "I'll check · I'm going to deploy",
    level: 'A2',
    summary: 'Planes, decisiones del momento y predicciones.',
    explanation: [
      'Going to: planes ya decididos. "I’m going to refactor this module next week."',
      'Will: decisiones en el momento, promesas y ofrecimientos. "I’ll check it now." "I’ll send you the link."',
      'Ambos sirven para predicciones; going to cuando hay evidencia ("It’s going to fail, the test is red").',
    ],
    forms: [
      { label: 'Will', form: 'sujeto + will + verbo', example: "I'll get back to you." },
      { label: 'Going to', form: 'sujeto + am/is/are going to + verbo', example: "We're going to migrate in May." },
      { label: 'Negativa', form: "won't + verbo · am/is/are not going to", example: "It won't take long." },
    ],
    examples: [
      ["I'll take a look after lunch.", 'Le echo un vistazo después del almuerzo.'],
      ['We are going to release version two.', 'Vamos a lanzar la versión dos.'],
      ["Don't worry, it won't break anything.", 'Tranquilo, no va a dañar nada.'],
    ],
    exercises: [
      { t: 'fill', text: "I ___ send you the link after the call.", answer: 'will', es: 'Te enviaré el enlace después de la llamada.' },
      { t: 'fill', text: "We're ___ to update the dependencies tomorrow.", answer: 'going' },
      { t: 'fill', text: "Don't worry, it ___ take long.", answer: "won't", alt: ['will not'] },
      { t: 'build', es: 'Lo reviso ahora mismo.', en: "I'll check it right now." },
      { t: 'build', es: 'Vamos a contratar a dos desarrolladores.', en: 'We are going to hire two developers.' },
      { t: 'transform', from: 'I am going to call the client.', instr: 'Hazla negativa', to: "I'm not going to call the client." },
      { t: 'transform', from: 'You will join the meeting.', instr: 'Hazla pregunta', to: 'Will you join the meeting?' },
      { t: 'translate', es: 'Te ayudaré con eso.', en: "I'll help you with that." },
    ],
  },
  {
    id: 'questions',
    title: 'Preguntas con wh-',
    en: 'what · where · when · how',
    level: 'A2',
    summary: 'Preguntar bien: lo más útil en reuniones.',
    explanation: [
      'Orden: palabra interrogativa + auxiliar (do/does/did/is/are/will) + sujeto + verbo.',
      'Palabras clave: what (qué), which (cuál), where (dónde), when (cuándo), why (por qué), who (quién), how (cómo), how long (cuánto tiempo), how many/much (cuántos/cuánto).',
      'Si who o what son el sujeto, no hay auxiliar: "Who broke the build?" "What happened?"',
    ],
    forms: [
      { label: 'Con auxiliar', form: 'Wh- + do/does/did + sujeto + verbo?', example: 'Where do you work?' },
      { label: 'Con to be', form: 'Wh- + am/is/are + sujeto?', example: 'What is the problem?' },
      { label: 'Sujeto', form: 'Who/What + verbo?', example: 'Who approved this?' },
    ],
    examples: [
      ['How long does the build take?', '¿Cuánto tarda la compilación?'],
      ['Why did the test fail?', '¿Por qué falló la prueba?'],
      ['Which branch are you using?', '¿Qué rama estás usando?'],
      ['What do you mean?', '¿Qué quieres decir?'],
    ],
    exercises: [
      { t: 'fill', text: '___ do you work? — In Medellín.', answer: 'Where' },
      { t: 'fill', text: '___ did the server crash? — Because of memory.', answer: 'Why' },
      { t: 'fill', text: 'How ___ does the deploy take? — Ten minutes.', answer: 'long' },
      { t: 'build', es: '¿Qué rama estás usando?', en: 'Which branch are you using?' },
      { t: 'build', es: '¿Cuándo es la fecha límite?', en: 'When is the deadline?' },
      { t: 'build', es: '¿Quién aprobó el pull request?', en: 'Who approved the pull request?' },
      { t: 'translate', es: '¿Cómo funciona?', en: 'How does it work?' },
      { t: 'translate', es: '¿Qué pasó?', en: 'What happened?' },
    ],
  },
  {
    id: 'there-is',
    title: 'There is / there are, some y any',
    en: 'there is a bug · any questions?',
    level: 'A2',
    summary: 'Decir que algo existe y hablar de cantidades.',
    explanation: [
      'There is (singular) y there are (plural) equivalen a "hay". Pasado: there was / there were.',
      'Some en afirmativas, any en negativas y preguntas: "There are some errors." "Are there any questions?"',
      'Much con incontables (time, money, information, code), many con contables (bugs, users). A lot of sirve para ambos.',
    ],
    forms: [
      { label: 'Afirmativa', form: 'There is + singular · There are + plural', example: 'There are three open issues.' },
      { label: 'Negativa', form: "There isn't any … · There aren't any …", example: "There aren't any tests." },
      { label: 'Pregunta', form: 'Is there …? · Are there any …?', example: 'Are there any questions?' },
    ],
    examples: [
      ['There is a bug in the checkout.', 'Hay un error en el pago.'],
      ['There was an outage last night.', 'Hubo una caída anoche.'],
      ["We don't have much time.", 'No tenemos mucho tiempo.'],
      ['How many users are there?', '¿Cuántos usuarios hay?'],
    ],
    exercises: [
      { t: 'fill', text: 'There ___ a problem with the login.', answer: 'is' },
      { t: 'fill', text: 'There ___ five people on my team.', answer: 'are' },
      { t: 'fill', text: 'Are there ___ questions?', answer: 'any' },
      { t: 'fill', text: "We don't have ___ time.", answer: 'much' },
      { t: 'build', es: 'Hubo una caída anoche.', en: 'There was an outage last night.' },
      { t: 'transform', from: 'There are some tests.', instr: 'Hazla negativa', to: "There aren't any tests." },
      { t: 'transform', from: 'There is a new version.', instr: 'Hazla pregunta', to: 'Is there a new version?' },
      { t: 'translate', es: '¿Cuántos usuarios hay?', en: 'How many users are there?' },
    ],
  },
  {
    id: 'modals',
    title: 'Modales',
    en: 'can · could · should · must · have to',
    level: 'A2',
    summary: 'Habilidad, permiso, consejo y obligación.',
    explanation: [
      'Después de un modal va el verbo en forma base, sin to y sin -s: "She can code", no "She can codes".',
      'Can: poder (habilidad, permiso). Could: podría / ¿podrías? (más cortés). Should: debería (consejo). Must y have to: tener que (obligación).',
      'Don’t have to = no es necesario. Mustn’t = está prohibido. No significan lo mismo.',
    ],
    forms: [
      { label: 'Afirmativa', form: 'sujeto + modal + verbo base', example: 'You should add a test.' },
      { label: 'Negativa', form: "sujeto + can't / shouldn't / don't have to + verbo", example: "You don't have to come." },
      { label: 'Pregunta', form: 'Can/Could/Should + sujeto + verbo?', example: 'Could you repeat that?' },
    ],
    examples: [
      ['Can you share your screen?', '¿Puedes compartir tu pantalla?'],
      ['Could you explain it again?', '¿Podrías explicarlo otra vez?'],
      ['We should refactor this.', 'Deberíamos refactorizar esto.'],
      ['I have to finish this today.', 'Tengo que terminar esto hoy.'],
    ],
    exercises: [
      { t: 'fill', text: '___ you share your screen, please?', answer: 'Can', alt: ['Could'] },
      { t: 'fill', text: 'You ___ write tests before merging.', answer: 'should', alt: ['must'], es: 'Deberías escribir pruebas antes de fusionar.' },
      { t: 'fill', text: 'I have ___ leave at five.', answer: 'to' },
      { t: 'build', es: '¿Podrías repetir eso?', en: 'Could you repeat that?' },
      { t: 'build', es: 'No tienes que venir mañana.', en: "You don't have to come tomorrow." },
      { t: 'transform', from: 'She can speak English.', instr: 'Hazla pregunta', to: 'Can she speak English?' },
      { t: 'transform', from: 'You should push to main.', instr: 'Hazla negativa', to: "You shouldn't push to main." },
      { t: 'translate', es: 'Tengo que terminar esto hoy.', en: 'I have to finish this today.' },
    ],
  },
  {
    id: 'present-perfect',
    title: 'Presente perfecto',
    en: 'I have finished · she has worked',
    level: 'B1',
    summary: 'Experiencia y resultados que importan ahora.',
    explanation: [
      'Se forma con have/has + participio: I have finished, she has written. Equivale a "he terminado".',
      'Se usa para experiencias ("I have worked with React"), para algo que empezó en el pasado y sigue (for = durante, since = desde) y para resultados recientes ("I’ve fixed it").',
      'Si dices cuándo pasó (yesterday, last week), usa pasado simple: "I fixed it yesterday", no "I have fixed it yesterday".',
    ],
    forms: [
      { label: 'Afirmativa', form: 'sujeto + have/has + participio', example: "I've finished the task." },
      { label: 'Negativa', form: "sujeto + haven't/hasn't + participio", example: "She hasn't replied yet." },
      { label: 'Pregunta', form: 'Have/Has + sujeto + participio?', example: 'Have you ever used Go?' },
    ],
    examples: [
      ['I have worked here for two years.', 'Trabajo aquí desde hace dos años.'],
      ["We've already deployed the fix.", 'Ya desplegamos la corrección.'],
      ["I haven't finished yet.", 'Todavía no he terminado.'],
      ['Have you ever worked remotely?', '¿Alguna vez has trabajado en remoto?'],
    ],
    tips: ['already (ya) · yet (todavía, en negativas y preguntas) · ever (alguna vez) · never · for + tiempo · since + momento.'],
    exercises: [
      { t: 'fill', text: 'I have ___ the task.', answer: 'finished', hint: 'finish' },
      { t: 'fill', text: 'She has ___ the documentation.', answer: 'written', hint: 'write' },
      { t: 'fill', text: 'I have worked here ___ two years.', answer: 'for' },
      { t: 'fill', text: 'We have used React ___ 2022.', answer: 'since' },
      { t: 'build', es: 'Todavía no he terminado.', en: "I haven't finished yet." },
      { t: 'build', es: '¿Alguna vez has usado Docker?', en: 'Have you ever used Docker?' },
      { t: 'transform', from: 'They have fixed the bug.', instr: 'Hazla negativa', to: "They haven't fixed the bug." },
      { t: 'translate', es: 'Ya desplegamos la corrección.', en: "We've already deployed the fix.", alt: ['We already deployed the fix.'] },
    ],
  },
  {
    id: 'comparatives',
    title: 'Comparativos y superlativos',
    en: 'faster · the most reliable',
    level: 'B1',
    summary: 'Comparar opciones: clave en decisiones técnicas.',
    explanation: [
      'Adjetivos cortos: -er / the -est (fast → faster → the fastest). Largos: more / the most (reliable → more reliable → the most reliable).',
      'Se compara con than: "Postgres is faster than MySQL for this."',
      'Irregulares: good → better → the best · bad → worse → the worst. Igualdad: as … as ("as fast as").',
    ],
    forms: [
      { label: 'Corto', form: 'adjetivo-er + than', example: 'This query is faster than the old one.' },
      { label: 'Largo', form: 'more + adjetivo + than', example: 'It is more expensive than we thought.' },
      { label: 'Superlativo', form: 'the -est · the most + adjetivo', example: 'It is the best option.' },
    ],
    examples: [
      ['The new server is faster.', 'El nuevo servidor es más rápido.'],
      ['This approach is more maintainable.', 'Este enfoque es más mantenible.'],
      ['That was the worst bug of the year.', 'Ese fue el peor error del año.'],
      ["It's not as easy as it looks.", 'No es tan fácil como parece.'],
    ],
    exercises: [
      { t: 'fill', text: 'The new version is ___ than the old one.', answer: 'faster', hint: 'fast' },
      { t: 'fill', text: 'This solution is ___ reliable.', answer: 'more', es: 'Esta solución es más confiable.' },
      { t: 'fill', text: 'It is the ___ option we have.', answer: 'best', hint: 'good' },
      { t: 'fill', text: 'Today is ___ than yesterday.', answer: 'worse', hint: 'bad' },
      { t: 'build', es: 'Es más caro de lo que pensábamos.', en: 'It is more expensive than we thought.' },
      { t: 'build', es: 'No es tan fácil como parece.', en: "It's not as easy as it looks.", alt: ["It isn't as easy as it looks."] },
      { t: 'translate', es: 'Postgres es más rápido para esto.', en: 'Postgres is faster for this.' },
      { t: 'translate', es: 'Es la herramienta más útil.', en: 'It is the most useful tool.' },
    ],
  },
  {
    id: 'conditionals',
    title: 'Condicionales 0 y 1',
    en: 'if it fails, we roll back',
    level: 'B1',
    summary: 'Reglas y consecuencias probables.',
    explanation: [
      'Condicional 0 (siempre es así): if + presente, presente. "If the token expires, the user logs out."',
      'Condicional 1 (posible en el futuro): if + presente, will + verbo. "If the build fails, we will roll back."',
      'Después de if no va will: "If it rains", no "If it will rain". Unless = a menos que.',
    ],
    forms: [
      { label: 'Cero', form: 'If + presente, presente', example: 'If you click here, it opens a modal.' },
      { label: 'Primero', form: 'If + presente, will + verbo', example: "If we hurry, we'll finish today." },
      { label: 'Unless', form: 'Unless + presente, …', example: "It won't work unless you restart it." },
    ],
    examples: [
      ['If the test fails, the pipeline stops.', 'Si la prueba falla, el pipeline se detiene.'],
      ["If I have time, I'll review it.", 'Si tengo tiempo, lo reviso.'],
      ["We won't deploy unless the tests pass.", 'No desplegaremos a menos que pasen las pruebas.'],
    ],
    exercises: [
      { t: 'fill', text: 'If the build ___, we will roll back.', answer: 'fails', hint: 'fail' },
      { t: 'fill', text: "If I have time, I ___ review it.", answer: 'will', alt: ["'ll"] },
      { t: 'fill', text: 'If you click here, it ___ a new tab.', answer: 'opens', hint: 'open' },
      { t: 'fill', text: "It won't work ___ you restart the server.", answer: 'unless' },
      { t: 'build', es: 'Si terminamos hoy, desplegaremos mañana.', en: 'If we finish today, we will deploy tomorrow.' },
      { t: 'build', es: 'Si la prueba falla, el pipeline se detiene.', en: 'If the test fails, the pipeline stops.' },
      { t: 'translate', es: 'Si tienes preguntas, avísame.', en: 'If you have questions, let me know.' },
      { t: 'translate', es: 'Si llueve, trabajaré desde casa.', en: 'If it rains, I will work from home.' },
    ],
  },
  {
    id: 'passive',
    title: 'Voz pasiva',
    en: 'it was fixed · it is deployed',
    level: 'B1',
    summary: 'Cuando importa lo que pasó, no quién lo hizo. Muy común en documentación.',
    explanation: [
      'Se forma con to be + participio: "The bug was fixed." "The app is deployed every day."',
      'Se usa mucho en documentación y reportes: "The data is stored in Postgres." "Errors are logged."',
      'Si quieres decir quién lo hizo, usa by: "The feature was built by our team."',
    ],
    forms: [
      { label: 'Presente', form: 'am/is/are + participio', example: 'The data is encrypted.' },
      { label: 'Pasado', form: 'was/were + participio', example: 'The servers were updated.' },
      { label: 'Futuro', form: 'will be + participio', example: 'It will be released on Monday.' },
    ],
    examples: [
      ['The bug was fixed yesterday.', 'El error se arregló ayer.'],
      ['Passwords are stored as hashes.', 'Las contraseñas se guardan como hashes.'],
      ['The app is used by thousands of people.', 'La app la usan miles de personas.'],
      ['The release will be delayed.', 'El lanzamiento se retrasará.'],
    ],
    exercises: [
      { t: 'fill', text: 'The bug was ___ yesterday.', answer: 'fixed', hint: 'fix' },
      { t: 'fill', text: 'The data ___ stored in the cloud.', answer: 'is' },
      { t: 'fill', text: 'The servers ___ updated last night.', answer: 'were' },
      { t: 'fill', text: 'It will be ___ on Monday.', answer: 'released', hint: 'release' },
      { t: 'transform', from: 'Our team built the feature.', instr: 'Pásala a voz pasiva', to: 'The feature was built by our team.' },
      { t: 'transform', from: 'We store the logs in S3.', instr: 'Pásala a voz pasiva', to: 'The logs are stored in S3.' },
      { t: 'build', es: 'Las contraseñas se guardan cifradas.', en: 'Passwords are stored encrypted.' },
      { t: 'translate', es: 'El lanzamiento se retrasará.', en: 'The release will be delayed.' },
    ],
  },
]

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id)
}
