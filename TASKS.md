# TASKS — English Lab

Plan de construcción por fases. Cada fase deja la app funcionando y se construye sobre la anterior.
Marca: `[x]` hecho · `[ ]` pendiente · `[~]` en progreso.

**Estado actual:** v0.9.0 — fases 0 a 11 completas, IA, progreso en la nube y plan diario adaptativo.

---

## Fase 0 — Base del proyecto
- [x] Proyecto Vite + React + TypeScript
- [x] Tailwind CSS 4 y sistema de diseño negro con acento verde (tokens de color, tipografía, componentes base)
- [x] Fuentes alojadas localmente (Inter, Instrument Serif, JetBrains Mono)
- [x] Rutas y layout: barra lateral en escritorio, barra inferior en móvil
- [x] Base de datos local en el navegador (IndexedDB con Dexie)
- [x] PWA instalable (manifest, íconos, funciona sin conexión) y actualización automática al publicar
- [x] Pruebas unitarias con Vitest
- [x] Despliegue automático en GitHub Pages con GitHub Actions

## Fase 1 — Vocabulario y repetición espaciada
- [x] Banco inicial: palabras de alta frecuencia, frases hechas (*chunks*) y vocabulario técnico de software
- [x] Algoritmo FSRS para programar repasos (`ts-fsrs`)
- [x] Límite de palabras nuevas por día (configurable)
- [x] Presentación de palabra nueva: significado, ejemplo, audio y copia escrita
- [x] Sesión de repaso por escritura (recuperación activa) con calificación automática
- [x] Modo "en voz alta": revelar y autocalificar
- [x] Biblioteca: buscar, filtrar por etiqueta, ver dominio de cada palabra
- [x] Agregar palabras propias

## Fase 2 — Juego de escritura
- [x] Motor de escritura letra por letra (estricto: la tecla incorrecta no avanza)
- [x] Retroalimentación visual por letra, pista con `Tab`
- [x] Modos: español → inglés, inglés → español, copia, escuchar y escribir, ambos idiomas
- [x] Métricas por sesión: precisión, palabras por minuto, errores por palabra
- [x] Registro de errores por palabra para detectar las más difíciles
- [x] Apóstrofos y guiones se escriben solos ("im" → I’m)
- [x] Cursor `|` parpadeante en la posición actual
- [x] Sonidos sintetizados: tecla, error y palabra completa, con volumen y opción de silenciar

## Fase 3 — Dictado y voz de lectura
- [x] Voz en inglés del navegador (Text-to-Speech) con elección de voz y velocidad
- [x] Dictado de frases: escuchar y escribir palabra por palabra
- [x] Repetir audio y modo lento

## Fase 4 — Progreso y plan diario
- [x] Pantalla "Hoy" con el plan de una hora por bloques
- [x] Medición automática del tiempo por actividad
- [x] Registro manual de actividades fuera de la app (escuchar, leer, escribir a mano)
- [x] Racha de días y mapa de actividad
- [x] Estadísticas: palabras aprendidas, precisión, minutos, palabras más difíciles
- [x] Exportar e importar el progreso (JSON)

## Fase 5 — Voz: shadowing y pronunciación
- [x] Reconocimiento de voz del navegador (Speech-to-Text)
- [x] Shadowing: escuchar una frase, repetirla y comparar palabra por palabra
- [x] Puntaje por frase y registro de palabras mal reconocidas
- [ ] Pronunciación por fonema (Azure Pronunciation Assessment): evaluado; queda para cuando exista el backend de la fase 6, porque necesita una clave de Azure

## Fase 6 — Backend mínimo para IA
- [x] Función serverless (Cloudflare Worker en `worker/`) que guarda la clave de la API como secreto
- [x] Límite de uso, token de acceso, orígenes permitidos y validación de peticiones
- [x] Proveedor Gemini, configurable; la app solo conoce `{ system, messages } → { text }`
- [ ] **Publicar el worker** (pasos en `worker/README.md`) y pegar URL y token en Ajustes — lo hace Edwin

## Fase 7 — Conversación con IA
- [x] Escenarios: daily standup, entrevista técnica, explicar tu código, code review, conversación libre
- [x] Conversación por voz (STT → IA → TTS) y por texto
- [x] Corrección al final: errores, versión corregida y explicación breve
- [x] Cada error se convierte en tarjeta del mazo
- [x] Historial de conversaciones (con revisión pendiente si la IA falló)

## Fase 8 — Escritura corregida (diario)
- [x] Diario: escribir 3–5 frases con ideas para empezar; funciona sin IA
- [x] Corrección con IA y comparación lado a lado
- [x] Frases corregidas al mazo

## Fase 9 — Bases de gramática (A2 → B1)
- [x] Ruta guiada de 12 lecciones: to be, presente simple y continuo, pasado, futuro, preguntas, there is/are, modales, presente perfecto, comparativos, condicionales, voz pasiva
- [x] Cada lección: explicación corta en español, tabla de estructura, ejemplos con audio y consejos
- [x] Ejercicios: completar, armar la frase (con palabras desordenadas), transformar y traducir
- [x] Acepta respuestas con y sin contracciones (doesn't = does not)
- [x] Repaso espaciado de estructuras (FSRS por lección) y repaso mezclado
- [x] Bloque de gramática en el plan diario

## Fase 10 — Lectura
- [x] Textos cortos por nivel (documentación, README, artículos técnicos, correos, chats): 9 textos A2–B2
- [x] Tocar una palabra para traducirla y agregarla al mazo (glosario del texto + mazo, con formas base)
- [x] Preguntas de comprensión con explicación

## Fase 11 — Medición de nivel
- [x] Prueba de nivel inicial (vocabulario sí/no con palabras inventadas, gramática A1–C1 y escucha)
- [x] Prueba mensual (aviso en Hoy a los 30 días) y gráfica de evolución
- [x] Estimación de vocabulario conocido por bandas de frecuencia

## Extras
- [x] Traducción al pasar el cursor: mazo, glosario y diccionario sin conexión (Wiktionary); IA solo con clic
- [x] Worker: reintentos ante saturación de Gemini, modelo de respaldo y razonamiento apagado para respuestas rápidas
- [x] Errores de tecleo: se detectan solos (tecla vecina, letras invertidas, letra repetida) o se marcan con `T`; no cuentan como "no la sabía" ni en las palabras difíciles
- [x] Progreso en la nube: copia automática en Cloudflare Workers KV (última + una por día) y restaurar desde Ajustes
- [x] Plan adaptativo: la habilidad más floja de la semana (escucha, escribir de memoria, gramática) gana 5 min; el repaso nunca cede tiempo
- [x] Lección recomendada según los errores del diario y las conversaciones; nueva lección «I o I'm»
- [x] Pista automática tras 3 fallos en la misma letra; dictado nivel «Inicio» (2–4 palabras), nivel recomendado y botón «Solo esta palabra»
- [x] Intentos viejos con ruido (antes del arreglo del apóstrofo) no cuentan en las estadísticas
- [x] Botón «Instalar en el escritorio» (PWA)

## Ideas para después
- Sincronizar progreso entre dispositivos (Supabase)
- Recordatorio diario (notificaciones de la PWA)
- Más mazos: entrevistas, reuniones, correos de trabajo
