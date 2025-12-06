# Frontend (React + Vite + TypeScript)

## Requisitos
- Node.js 18+

## Variables de entorno
Crear `.env` en `frontend/`:

```
VITE_API_BASE_URL=http://127.0.0.1:8000
```

## Scripts
- `npm install`
- `npm run dev` (host 0.0.0.0:5173)
- `npm run build`
- `npm run preview`

## Docker (dev)
```
docker compose up frontend
```
Esto levanta Vite en `http://localhost:5173` apuntando al servicio `api`.
