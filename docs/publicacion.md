# Publicación (de mi compu a internet)

| Parte | En mi compu | En internet |
|---|---|---|
| Frontend (pantallas) | `localhost:5173` | **Netlify** |
| Backend (reglas) | `localhost:3000` | **Render** |
| Base de datos | PostgreSQL local | **Neon** |

## 1. Base de datos en Neon
1. Crear un proyecto en Neon (región Ohio, la misma que usa el backend en Render).
2. Copiar la **cadena de conexión** (`postgresql://...neon.tech/neondb?sslmode=require`).
3. (Opcional, para correr los tests contra la nube) crear una segunda base `kaptura_test` y usar su cadena en `backend/.env.test`.

## 2. Backend en Render
1. New → **Blueprint** → elegir este repositorio (Render lee `render.yaml`).
2. Cuando pide las variables: `DATABASE_URL` = cadena de Neon; `FRONTEND_URL` = se completa en el paso 4 (al principio se puede dejar vacío).
3. Al arrancar corre `npm run migrate` (crea las tablas) y después `npm start`.
4. Probar: `https://<mi-backend>.onrender.com/api/salud` → `{"ok":true}`.
5. Ojo: en el plan gratis el backend se **duerme** si nadie lo usa; el primer pedido tarda unos 30 segundos.

## 3. Frontend en Netlify
1. Add new site → Import from Git → este repositorio (Netlify lee `netlify.toml`).
2. Variable de entorno: `VITE_API_URL` = `https://<mi-backend>.onrender.com`.
3. Deploy. Queda en `https://<mi-sitio>.netlify.app`.

## 4. Cerrar el círculo (CORS)
En Render, poner `FRONTEND_URL` = `https://<mi-sitio>.netlify.app` y guardar (se reinicia solo). Sin esto, el navegador bloquea los pedidos del front al back.

## 5. Desde ahora
`git push` y Netlify y Render se actualizan solos. Por eso antes de cada push: `cd backend && npm test`.

## Variables de entorno (nunca en el código)
| Dónde | Variable | Para qué |
|---|---|---|
| Netlify | `VITE_API_URL` | Dirección del backend |
| Render | `DATABASE_URL` | Cadena de conexión a Neon |
| Render | `JWT_SECRET` | Firma de los tokens (la genera Render) |
| Render | `FRONTEND_URL` | Dirección de Netlify, para CORS |
