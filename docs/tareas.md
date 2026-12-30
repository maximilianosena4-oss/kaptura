# Tareas — Kaptura

Salen de `docs/spec.md` y `docs/plan.md`. Están **ordenadas por dependencias**, no por número de historia: primero lo que todo lo demás necesita (proyecto, base, reloj, usuarios) y lo más difícil (estados con concurrencia, recordatorios con horarios).

**Terminada = pasan sus tests y todos los anteriores.** Ciclo de cada una: tester → back/front → revisor → commit `T-xx` → se marca acá.

| # | Título | Agente | Qué hacer | RN / HU | Depende de | Terminada cuando | Estado |
|---|---|---|---|---|---|---|---|
| T-01 | Proyecto base del backend | @back | Express 5 + TypeScript + Vitest + Supertest. `createApp` y `GET /api/salud`. | — | — | test de salud en verde | ✅ hecha |
| T-02 | Base de datos y migraciones | @back | Migración con usuarios, ideas y recordatorios, CHECK e índice único parcial. Script `npm run migrate`. Ayudante de tests que vacía tablas. | RN-01, RN-07, RN-09 (respaldo) | T-01 | tests de restricciones en verde | ✅ hecha |
| T-03 | Reloj y zona horaria | @back | Reloj real y reloj de test (fijar/avanzar). Funciones hora de Argentina ↔ UTC con `Intl`. | RN-16 | T-01 | tests del reloj en verde | ✅ hecha |
| T-04 | Registro de usuario | @back | `POST /api/usuarios` con validaciones, email único y hash. | RN-01, RN-02 / HU-01 | T-02 | tests de registro en verde | ✅ hecha |
| T-05 | Login, token y middleware | @back | `POST /api/sesion` devuelve token de 24 h (con el reloj). Middleware que exige token. | RN-03, RN-04 / HU-02 | T-03, T-04 | tests de sesión en verde | ✅ hecha |
| T-06 | Crear y listar ideas | @back | `POST /api/ideas`, `GET /api/ideas`, `GET /api/ideas/:id`. Valores por defecto, validaciones y títulos sin repetir. | RN-04 a RN-09 / HU-03, HU-04 | T-05 | tests de ideas en verde | ✅ hecha |
| T-07 | Editar ideas | @back | `PATCH /api/ideas/:id`, solo en estados editables, controlando repetidas. | RN-05 a RN-07, RN-09, RN-10 / HU-05 | T-06 | tests de edición en verde | ✅ hecha |
| T-08 | Cambios de estado y límite de 3 | @back | `POST /api/ideas/:id/estado` con tabla de transiciones, próximo paso y límite de 3 con transacción y bloqueo (incluye test de pedidos simultáneos). | RN-11, RN-12, RN-13 / HU-06 | T-06, T-03 | tests de estados en verde | ✅ hecha |
| T-09 | Descartar, terminar y reactivar | @back | Fechas de descarte/terminado, reactivación dentro de 7 días con el reloj, control de repetidas al reactivar. | RN-09, RN-14, RN-15 / HU-07 | T-08 | tests de reactivación en verde | ✅ hecha |
| T-10 | Recordatorios | @back | `POST /api/ideas/:id/recordatorios` con ventana horaria en hora de Argentina, límite de 2, separación de 30 min, cancelación al cerrar la idea. | RN-15 a RN-20 / HU-08 | T-09, T-03 | tests de recordatorios en verde | ✅ hecha |
| T-11 | Borrar recordatorio y resumen | @back | `DELETE /api/recordatorios/:id`, "vencido" calculado con el reloj, `GET /api/resumen`. | RN-21, RN-22 / HU-09, HU-10 | T-10 | tests de resumen en verde | ✅ hecha |
| T-12 | Frontend: base, registro y login | @front @back | Vite + React, cliente de la API con token, pantallas de registro e ingreso, salir. CORS en el back (se adelantó de T-14: sin CORS el front local no puede hablar con el back). | HU-01, HU-02 | T-05 | se puede registrar, entrar y salir; `npm run build` sin errores | ✅ hecha |
| T-13 | Frontend: ideas, estados, recordatorios y resumen | @front | Lista con filtro y resumen, nueva idea, detalle (editar, cambiar estado, recordatorios). Muestra los mensajes del backend. | HU-03 a HU-10 | T-11, T-12 | todas las pantallas funcionan contra el back; build sin errores | ⬜ pendiente |
| T-14 | Publicación | @back @front | `FRONTEND_URL` para CORS en producción, `render.yaml`, `netlify.toml`, `.env.example`, README con pasos. | — | T-13 | front y back configurados para Netlify/Render/Neon | ⬜ pendiente |

## Por qué este orden
- **T-01 a T-03 primero:** sin proyecto, base y reloj no se puede probar nada. El reloj va antes de cualquier regla de horario porque lo usan el token (24 h), la reactivación (7 días) y todos los recordatorios.
- **Usuarios antes que ideas (T-04, T-05):** toda idea pertenece a un usuario y todo endpoint necesita token.
- **T-08 es la tarea más delicada:** el límite de 3 se puede romper con pedidos simultáneos, por eso tiene transacción, bloqueo y su propio test de concurrencia.
- **Recordatorios al final del back (T-10):** dependen del reloj, de los estados (no van en ideas cerradas) y de la cancelación al descartar.
- **Front después del back:** el front no tiene reglas; solo muestra lo que responde el back.
