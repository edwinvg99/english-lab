# TASKS — English Lab

Plan de construcción por fases. Cada fase deja la app funcionando y se construye sobre la anterior.
Marca: `[x]` hecho · `[ ]` pendiente · `[~]` en progreso.

**Estado actual:** v0.5.0 — fases 0 a 5 y 9 a 11 completas. Faltan las fases de IA (6 a 8).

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
- [ ] Función serverless (Cloudflare Workers o Vercel) que guarde la clave de la API
- [ ] Límite de uso y validación de peticiones
- [ ] Configuración del proveedor de IA (Gemini o Claude)

## Fase 7 — Conversación con IA
- [ ] Escenarios: daily standup, entrevista técnica, explicar tu código, code review, conversación libre
- [ ] Conversación por voz (STT → IA → TTS) y por texto
- [ ] Corrección al final: errores, versión corregida y explicación breve
- [ ] Cada error se convierte en tarjeta del mazo
- [ ] Historial de conversaciones

## Fase 8 — Escritura corregida (diario)
- [ ] Diario: escribir 3–5 frases (también lo escrito a mano)
- [ ] Corrección con IA y comparación lado a lado
- [ ] Frases corregidas al mazo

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

## Ideas para después
- Sincronizar progreso entre dispositivos (Supabase)
- Recordatorio diario (notificaciones de la PWA)
- Más mazos: entrevistas, reuniones, correos de trabajo
