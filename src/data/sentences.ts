import type { Level, Sentence } from '../lib/types'
import { slug } from '../lib/text'

/**
 * Frases para dictado, de menor a mayor dificultad.
 * Formato: [inglés, español]. Para agregar más, añade filas al nivel que corresponda.
 */
const BY_LEVEL: Partial<Record<Exclude<Level, 'tech'>, [string, string][]>> = {
  A1: [
    ['I am a software developer.', 'Soy desarrollador de software.'],
    ['I live in Medellín.', 'Vivo en Medellín.'],
    ['I work from home on Fridays.', 'Trabajo desde casa los viernes.'],
    ['The meeting starts at nine.', 'La reunión empieza a las nueve.'],
    ['Can you help me, please?', '¿Puedes ayudarme, por favor?'],
    ['I do not understand the question.', 'No entiendo la pregunta.'],
    ['My team has five people.', 'Mi equipo tiene cinco personas.'],
    ['The app is very fast.', 'La app es muy rápida.'],
    ['I have a question about the task.', 'Tengo una pregunta sobre la tarea.'],
    ['We use Git every day.', 'Usamos Git todos los días.'],
    ['Open the file and read it.', 'Abre el archivo y léelo.'],
    ['I like to learn new things.', 'Me gusta aprender cosas nuevas.'],
  ],
  A2: [
    ['I fixed the bug yesterday.', 'Arreglé el error ayer.'],
    ['We are working on a new feature.', 'Estamos trabajando en una nueva funcionalidad.'],
    ['The server stopped last night.', 'El servidor se detuvo anoche.'],
    ['Could you repeat that more slowly?', '¿Podrías repetir eso más despacio?'],
    ['I will send you the link after the meeting.', 'Te enviaré el enlace después de la reunión.'],
    ['The tests failed because of a typo.', 'Las pruebas fallaron por un error de tipeo.'],
    ['I usually start work at eight in the morning.', 'Normalmente empiezo a trabajar a las ocho de la mañana.'],
    ['She is in charge of the backend.', 'Ella está a cargo del backend.'],
    ['I am going to deploy the changes today.', 'Voy a desplegar los cambios hoy.'],
    ['Make sure the tests pass before you merge.', 'Asegúrate de que las pruebas pasen antes de fusionar.'],
    ['What is the status of the release?', '¿Cómo va el lanzamiento?'],
    ['I was able to finish the task on time.', 'Pude terminar la tarea a tiempo.'],
  ],
  B1: [
    ['I have been working with React for two years.', 'He trabajado con React durante dos años.'],
    ['If the build fails, we will roll back the release.', 'Si la compilación falla, revertiremos el lanzamiento.'],
    ['The database was migrated over the weekend.', 'La base de datos se migró durante el fin de semana.'],
    ['I would rather refactor this module than patch it again.', 'Preferiría refactorizar este módulo que parchearlo otra vez.'],
    ['We need to find out why the requests are so slow.', 'Necesitamos averiguar por qué las peticiones son tan lentas.'],
    ['Could you take a look at my pull request when you have time?', '¿Podrías revisar mi pull request cuando tengas tiempo?'],
    ['Although it works, the code is hard to maintain.', 'Aunque funciona, el código es difícil de mantener.'],
    ['I ran into a problem while I was setting up the environment.', 'Me topé con un problema mientras configuraba el entorno.'],
    ['The client asked us to deliver the project earlier.', 'El cliente nos pidió entregar el proyecto antes.'],
    ['Every technical decision has a trade-off.', 'Cada decisión técnica tiene un compromiso.'],
    ['I have not finished the documentation yet.', 'Todavía no he terminado la documentación.'],
    ['It depends on how many users we expect.', 'Depende de cuántos usuarios esperemos.'],
  ],
}

/** Frases de 2 a 4 palabras para empezar a entrenar el oído (nivel "Inicio"). */
const STARTER: [string, string][] = [
  ['I am ready.', 'Estoy listo.'],
  ['It works.', 'Funciona.'],
  ['Good morning, team.', 'Buenos días, equipo.'],
  ['I need help.', 'Necesito ayuda.'],
  ['The test failed.', 'La prueba falló.'],
  ['I fixed it.', 'Lo arreglé.'],
  ['See you later.', 'Nos vemos luego.'],
  ['I have a question.', 'Tengo una pregunta.'],
  ['Thank you very much.', 'Muchas gracias.'],
  ['The code is ready.', 'El código está listo.'],
  ['I work from home.', 'Trabajo desde casa.'],
  ['It is my turn.', 'Es mi turno.'],
  ['I do not know.', 'No sé.'],
  ['We start at nine.', 'Empezamos a las nueve.'],
  ['Open the file.', 'Abre el archivo.'],
  ['I am almost done.', 'Ya casi termino.'],
]

export const SENTENCES: Sentence[] = [
  ...STARTER.map(([en, es]) => ({ id: slug(en), en, es, level: 'A1' as const, tags: ['inicio'] })),
  ...(Object.keys(BY_LEVEL) as (keyof typeof BY_LEVEL)[]).flatMap((level) =>
    (BY_LEVEL[level] ?? []).map(([en, es]) => ({ id: slug(en), en, es, level, tags: [] })),
  ),
]

/** Frases de un nivel del dictado ("inicio" son las frases cortas). */
export function sentencesFor(level: 'inicio' | 'A1' | 'A2' | 'B1'): Sentence[] {
  if (level === 'inicio') return SENTENCES.filter((s) => s.tags.includes('inicio'))
  return SENTENCES.filter((s) => s.level === level && !s.tags.includes('inicio'))
}
