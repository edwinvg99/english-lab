# AGENTS.md — guía para agentes de IA en este repositorio

English Lab es una app personal para aprender inglés (Vite + React + TypeScript + Tailwind 4).
El plan por fases y su avance están en `TASKS.md`: actualízalo en cada cambio.

## Reglas

- Todo el texto de la interfaz va en **español**; el contenido a estudiar, en inglés.
- **Diseño:** oscuro, minimalista y elegante. Usa solo los tokens de `src/index.css`
  (`bg`, `surface`, `raised`, `line`, `fg`, `muted`, `faint`, `accent`, `ok`, `bad`). Un único acento verde.
  Títulos en `display` (Instrument Serif), texto en Inter y palabras a escribir en mono.
- La lógica va en `src/lib/` sin React y con pruebas (`*.test.ts`). Las pantallas solo la usan.
- El progreso vive en IndexedDB (`src/lib/db.ts`). Para cambiar el esquema agrega `version(n+1)`; nunca borres versiones.
- Para agregar vocabulario: edita `src/data/vocab.ts` y sube `SEED_VERSION`. Los ids no se pueden repetir (lo verifica `vocab.test.ts`).
- Ninguna clave de API va en el cliente: la IA pasa por el worker de `worker/` (`src/lib/ai.ts` lo llama con un token de acceso propio, no con la clave del proveedor).
- Antes de terminar: `npm test`, `npx tsc -b` y `npm run build`.
