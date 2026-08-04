# Dashboard Turismo — Web

Frontend del dashboard de turismo del Caribe colombiano: React + Vite +
TypeScript, con React Query para el consumo de datos, Recharts para gráficas y
Leaflet para el mapa de calor.

La API vive en un repo aparte:
[DASHBOARD-TURISMO-API](https://github.com/luisariass/DASHBOARD-TURISMO-API).

## Requisitos

- Node.js 20+
- La API corriendo (por defecto en `http://127.0.0.1:8000`)

## Arranque local

```bash
npm install
cp .env.example .env
npm run dev
```

Disponible en `http://localhost:5173`.

## Arranque con Docker

La red `dashboard_net` es compartida con el repo de la API para que el proxy de
Nginx pueda resolver el host `api`. Se crea una sola vez:

```bash
docker network create dashboard_net
docker compose up --build
```

Levanta el build de producción servido por Nginx en `http://localhost:5173`.
Las llamadas a `/api/` se redirigen al servicio `api`, así que ese repo debe
estar levantado también.

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en el puerto 5173 |
| `npm run build` | Typecheck + build de producción en `dist/` |
| `npm run preview` | Sirve el build en el puerto 4173 |
| `npm run lint` | Solo typecheck (`tsc -b`) |

## Variables de entorno

Solo `VITE_API_BASE_URL` — ver [`.env.example`](.env.example). Vite inlinea las
variables `VITE_*` en tiempo de build, así que cambiarla exige reconstruir.

## Estructura

```
src/
├─ main.tsx           # entrada, providers de React Query
├─ App.tsx            # layout y composición del dashboard
├─ api/client.ts      # instancia de axios
├─ hooks/useApi.ts    # un hook de React Query por endpoint
├─ components/        # Heatmap, StatsCard
├─ types/api.ts       # tipos del contrato con la API
└─ styles.css
```

## Contrato con la API

`src/types/api.ts` se mantiene a mano y ya se desincronizó una vez del backend.
El plan es generarlo desde el `openapi.json` que expone la API, con
`openapi-typescript`, en cuanto se estabilice la migración a NestJS. Hasta
entonces, cualquier cambio de forma en las respuestas hay que replicarlo aquí.

Las respuestas usan claves en español y `_id` sin normalizar (`sitios`,
`reseñantes`, `nombres`, `total_tips`), tal como vienen de la API.
