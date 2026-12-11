# Backend de IA (Cloudflare Worker)

La conversación y el diario usan IA. La clave del proveedor **nunca** va en la app: vive como secreto en este worker, que la app llama con un token de acceso propio.

```
App (navegador) ──x-app-token──▶ Worker (/chat) ──clave secreta──▶ Gemini
                                   Worker (/sync) ──▶ Workers KV (progreso)
```

## Publicarlo (una vez, unos 10 minutos)

1. Crea una cuenta gratis en Cloudflare y una clave de la API de Gemini en Google AI Studio (también tiene capa gratuita).
2. Desde esta carpeta:

   ```bash
   cd worker
   npx wrangler login
   npx wrangler secret put GEMINI_API_KEY   # pega la clave de Gemini
   npx wrangler secret put APP_TOKEN        # inventa una frase larga; la usarás en la app
   npx wrangler deploy
   ```

3. Wrangler muestra la URL, algo como `https://english-lab-ai.<tu-cuenta>.workers.dev`.
4. En la app: **Ajustes → Inteligencia artificial**, pega la URL y el mismo `APP_TOKEN`, y pulsa **Probar conexión**.

## Progreso en la nube (Workers KV)

El worker también guarda copias del progreso:

| Ruta | Qué hace |
|---|---|
| `PUT /sync` | Guarda la copia (`snapshot:latest` y `snapshot:AAAA-MM-DD`, ~13 meses) |
| `GET /sync` | Devuelve la última copia (`?day=AAAA-MM-DD` para un día concreto) |
| `GET /sync/history` | Lista los días guardados |

Para crearlo en otra cuenta: `npx wrangler kv namespace create english-lab-data` y pon el `id` en el bloque `[[kv_namespaces]]` de `wrangler.toml` (binding `DATA`).

## Qué protege

- Solo responde a los orígenes de `ALLOWED_ORIGINS` (en `wrangler.toml`) y a quien envíe el `APP_TOKEN`.
- Límite de peticiones por minuto por IP (`RATE_LIMIT`, 20 por defecto).
- Valida tamaño y forma de cada petición (máximo 60 mensajes y 24 000 caracteres).

## Cambiar de modelo o de proveedor

- Modelo: cambia `GEMINI_MODEL` en `wrangler.toml` y vuelve a publicar.
- Proveedor: toda la llamada está en `callGemini` de `src/index.ts`. Para usar otro (por ejemplo Claude), reemplaza esa función; la app no cambia porque solo envía `{ system, messages, json }` y recibe `{ text }`.

## Pruebas

Las pruebas del worker corren con las de la app: `npm test` en la raíz.
