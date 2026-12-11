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
| **Biblioteca** | 350+ palabras y frases: verbos y sustantivos de alta frecuencia, frases para el trabajo e inglés técnico. Puedes agregar las tuyas. | Las ~2.000 palabras más frecuentes cubren la mayor parte de un texto (Nation). |
| **Hoy** | Plan de una hora por bloques y medición automática del tiempo. | Práctica distribuida e intercalada. |
| **Progreso** | Racha, mapa de constancia, minutos por actividad, precisión y palabras más difíciles. | Lo que se mide, se sostiene. |

Todo el progreso se guarda en el navegador. Desde **Ajustes** puedes exportarlo e importarlo.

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
| `Enter` | Siguiente |
| `↑` / `↓` | Repetir el audio / repetir lento |
| `Espacio`, `1`–`4` | Modo en voz alta: mostrar y calificar |

## Estructura

```
src/
  data/        vocabulario (vocab.ts) y frases de dictado (sentences.ts)
  lib/         lógica sin interfaz: motor de escritura, calificación, FSRS, base de datos, voz
  hooks/       ajustes, voz, medición de tiempo, motor de escritura
  components/  piezas de interfaz
  pages/       pantallas
```

Para agregar vocabulario, añade filas o un mazo nuevo en `src/data/vocab.ts` y sube `SEED_VERSION`.

## Hoja de ruta

El plan completo, por fases, está en [TASKS.md](TASKS.md): shadowing con reconocimiento de voz, conversación con IA,
diario corregido, ruta de gramática A2 → B1, lectura y pruebas de nivel.

## Despliegue

Cada push a `main` ejecuta las pruebas, compila y publica en GitHub Pages
(`.github/workflows/deploy.yml`). Hay que activar Pages una vez en
**Settings → Pages → Source: GitHub Actions**.
