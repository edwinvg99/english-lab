# English Lab

App personal para aprender inglés con métodos que tienen respaldo en la investigación sobre el aprendizaje,
pensada para un desarrollador de software que necesita un inglés de trabajo.

**Stack:** Vite · React 19 · TypeScript · Tailwind CSS 4 · Dexie (IndexedDB) · ts-fsrs · PWA

## Qué hace

| Módulo | Qué es | Por qué funciona |
|---|---|---|
| **Repaso** | Repetición espaciada con el algoritmo FSRS. Ves el español y escribes el inglés, o lo dices en voz alta. | Recordar justo antes de olvidar fija la memoria a largo plazo (Cepeda et al., 2006). Recuperar es mejor que releer (Roediger y Karpicke, 2006). |
| **Escritura** | Juego de mecanografía letra por letra en 5 modos: español → inglés, escuchar y escribir, ambos idiomas, inglés → español y copia. | Producir la palabra (efecto de generación) y ver el error exacto en cada letra. |
| **Dictado** | Escuchas una frase y la escribes palabra por palabra, con repetición normal y lenta. | Une sonido y ortografía; entrena la escucha. |
| **Gramática** | 12 lecciones A1 → B1 con explicación, armado de frases, huecos, transformaciones y traducción, más repaso espaciado. | Práctica deliberada de una estructura a la vez, con recuperación activa. |
| **Shadowing** | Escuchas una frase, la repites y el reconocimiento de voz marca palabra por palabra lo que entendió. | Imitar ritmo y entonación mejora la pronunciación y la escucha (Hamada, 2016). |
| **Lectura** | Textos de trabajo (README, documentación, correos, chats) de A2 a B2. Tocas una palabra, ves su traducción y la llevas al mazo. Preguntas de comprensión. | Input comprensible: leer lo que entiendes casi todo (Krashen). |
| **Conversación** | Hablas con la IA por voz o texto en escenarios de trabajo: standup, entrevista, code review. Al final, tus errores corregidos se vuelven tarjetas. | Producción con retroalimentación (Swain); los errores propios se recuerdan mejor. |
| **Diario** | Escribes 3–5 frases al día y la IA las corrige lado a lado. | Escritura frecuente con corrección explícita. |
| **Nivel** | Prueba mensual de vocabulario, gramática y escucha con nivel MCER estimado y gráfica de evolución. | Medir con el mismo criterio cada mes muestra el avance real. |
| **Biblioteca** | 350+ palabras y frases: verbos y sustantivos de alta frecuencia, frases para el trabajo e inglés técnico. Puedes agregar las tuyas. | Las ~2.000 palabras más frecuentes cubren la mayor parte de un texto (Nation). |
| **Hoy** | Plan de una hora por bloques y medición automática del tiempo. | Práctica distribuida e intercalada. |
| **Progreso** | Racha, mapa de constancia, minutos por actividad, precisión y palabras más difíciles. | Lo que se mide, se sostiene. |

Todo el progreso se guarda en el navegador. Desde **Ajustes** puedes exportarlo e importarlo.

La conversación y el diario usan IA a través de un backend propio en [`worker/`](worker/README.md): la clave del
proveedor vive allí como secreto y nunca llega al navegador.

## Uso

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # pruebas unitarias
npm run build    # genera dist/
```

### Atajos

| Tecla | Acción |
|---|---|
| `Tab` | Pista: escribe la siguiente letra |
| `Esc` | Mostrar la respuesta |
| `T` | Al terminar: fue un error de tecleo (no cuenta como fallo) |
| `Enter` | Siguiente |
| `↑` / `↓` | Repetir el audio / repetir lento |
| `Espacio`, `1`–`4` | Modo en voz alta: mostrar y calificar |

## Estructura

```
src/
  data/        vocabulario, frases, lecciones de gramática, lecturas, escenarios y banco de la prueba de nivel
  lib/         lógica sin interfaz: motor de escritura, calificación, FSRS, base de datos, voz
  hooks/       ajustes, voz, medición de tiempo, motor de escritura
  components/  piezas de interfaz
  pages/       pantallas
worker/        backend de IA (Cloudflare Worker) con su propia guía
```

Para agregar vocabulario, añade filas o un mazo nuevo en `src/data/vocab.ts` y sube `SEED_VERSION`.

## Hoja de ruta

El plan por fases y lo que sigue está en [TASKS.md](TASKS.md).

## Traducción al pasar el cursor

Las palabras en inglés de lecturas, conversaciones, gramática, shadowing y correcciones muestran su traducción al pasar
el cursor (o al tocarlas). El orden de búsqueda es: glosario del texto y tu mazo → diccionario sin conexión →
traducciones guardadas → IA (solo al hacer clic, y el resultado se guarda).

El diccionario sin conexión (`public/dict-en-es.json`, ~26 000 palabras) se genera con
`scripts/build-dictionary.py` invirtiendo [doozan/spanish_data](https://github.com/doozan/spanish_data), construido a
partir de [Wiktionary](https://en.wiktionary.org). Licencia de esos datos: CC BY 4.0 (doozan) sobre contenido de
Wiktionary (CC BY-SA). Gracias a ambos proyectos.

## Plan adaptativo

El plan de **Hoy** mide tus intentos de los últimos 7 días. Si una habilidad (escucha, escribir de memoria o gramática) baja del 60 % de intentos limpios, su bloque gana 5 minutos, que salen de gramática o de «Escuchar o leer» (el repaso nunca cede tiempo). El bloque de gramática recomienda una lección según los errores que repites en el Diario y en Conversación.

## Instalar como app de escritorio

En Chrome o Edge, pulsa **Instalar en el escritorio** (barra lateral o Ajustes) o el ícono de instalar en la barra de direcciones. Queda un ícono en el escritorio y en el menú inicio, abre en su propia ventana y funciona sin conexión.

## Errores de tecleo

Si escribes una letra vecina en el teclado, inviertes dos letras o repites una, y lo corriges enseguida, la app lo cuenta como **error de tecleo**: no baja la calificación, no resta precisión y no aparece en «Palabras más difíciles». Si el error fue de dedo pero no se detectó, pulsa `T` (o el botón «Fue un error de tecleo») al terminar.

## Progreso en la nube

El progreso vive en el navegador (IndexedDB) y, si conectaste el worker, también se sube solo a **Cloudflare Workers KV** (gratis): unos minutos después de cada cambio, con una copia por día para ver la evolución. En otro dispositivo, **Ajustes → Guardar en la nube → Restaurar**. Los datos los puede leer cualquiera que tenga el `APP_TOKEN` con `GET /sync` y `GET /sync/history`.

## Despliegue

Cada push a `main` ejecuta las pruebas, compila y publica en GitHub Pages
(`.github/workflows/deploy.yml`). Hay que activar Pages una vez en
**Settings → Pages → Source: GitHub Actions**.
