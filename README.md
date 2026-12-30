# Kaptura

App para **capturar ideas** y llevarlas de "anotada" a "terminada" con reglas claras:

- Cada idea pasa por estados: nueva → análisis → desarrollo → terminada (o descartada), sin saltear pasos.
- **Máximo 3 ideas en desarrollo** a la vez (aunque lleguen dos pedidos al mismo tiempo).
- No se repiten ideas (sin importar mayúsculas, tildes ni espacios).
- Las descartadas se pueden reactivar durante **7 días**.
- **Recordatorios** en hora de Argentina, de 08:00 a 22:00, separados por 30 minutos y hasta 2 por idea.

Proyecto final de Generación T (Stage 2), trabajado con **desarrollo guiado por spec**: primero la idea y las reglas, después el plan, las tareas con sus tests y recién ahí el código.

## Links
- App publicada: https://kaptura-maxi.netlify.app
- Backend: https://kaptura-backend.onrender.com — chequeo: https://kaptura-backend.onrender.com/api/salud (plan gratis: si estuvo un rato sin uso, el primer pedido puede tardar cerca de un minuto)

## Documentación del proceso
| Archivo | Qué tiene |
|---|---|
| [`docs/idea.md`](docs/idea.md) | La idea y el problema |
| [`docs/preguntas-abiertas.md`](docs/preguntas-abiertas.md) | Las dudas que salieron (todas respondidas) |
| [`docs/decisiones.md`](docs/decisiones.md) | Cada pregunta con su respuesta (D-01…D-18) |
| [`docs/glosario.md`](docs/glosario.md) | Qué significa cada palabra |
| [`docs/spec.md`](docs/spec.md) | **Reglas de negocio RN-01…RN-22 e historias de usuario HU-01…HU-10** |
| [`docs/plan.md`](docs/plan.md) | Arquitectura, base de datos, API y dónde vive cada regla |
| [`docs/tareas.md`](docs/tareas.md) | Las 14 tareas en orden, todas terminadas |
| [`docs/informe-pruebas.md`](docs/informe-pruebas.md) | Qué se probó y resultados |
| [`docs/informe-proceso.md`](docs/informe-proceso.md) | Por qué ese orden, prioridades y reglas más importantes |
| [`docs/publicacion.md`](docs/publicacion.md) | Cómo se publica (Netlify, Render, Neon) |
| [`AGENTS.md`](AGENTS.md) y [`.cursor/rules/`](.cursor/rules) | Reglas comunes y los seis agentes |

## Stack
- **Backend:** Node.js 22, Express 5, TypeScript, PostgreSQL, Vitest + Supertest.
- **Frontend:** React + Vite + TypeScript.
- **Publicación:** Netlify (front), Render (back), Neon (base).

## Correrlo en mi compu
Necesita Node.js 22 y una base PostgreSQL (local o de Neon).

```bash
# Backend
cd backend
cp .env.example .env        # completar DATABASE_URL y JWT_SECRET
npm install
npm run migrate             # crea las tablas
npm run dev                 # http://localhost:3000

# Frontend (otra terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:5173
```

## Tests
```bash
cd backend
# .env.test con TEST_DATABASE_URL apuntando a una base SOLO de pruebas (se vacía en cada test)
npm test
```
117 tests, uno o más por cada regla (el nombre de cada test dice qué RN prueba).

## Historial
Un commit por tarea (`T-01` … `T-14`) y tags `spec-v1` y `plan-v1`: `git log --oneline`.
