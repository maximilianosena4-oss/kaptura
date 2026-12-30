# Plan técnico — Kaptura

Versión 1 (tag `plan-v1`). Sale de `docs/spec.md` (v1.1, que se cerró junto con este plan). No agrega funcionalidades: dice **cómo** y **dónde** se construye cada regla.

## 1. Arquitectura
```
frontend (React, Netlify)  →  backend (Express, Render)  →  PostgreSQL (Neon)
```
Backend en capas (igual que en las clases):
- **routes**: qué URL va a qué controller.
- **controllers** (el mozo): leen el pedido, llaman al service y responden con el código HTTP. No tienen reglas.
- **services** (la cocina): **acá viven las reglas de negocio**.
- **repositories** (la despensa): solo SQL.
- **middleware de auth** (el patovica): revisa el token antes de llegar al controller.
- **clock** (el reloj): la única fuente de la hora. Hay un reloj real y uno de test que se puede fijar y adelantar.

`createApp({ db, clock })` arma la app recibiendo la base y el reloj; así los tests usan una base de prueba y el reloj de test.

## 2. Base de datos
**PostgreSQL**, porque las reglas necesitan transacciones y restricciones (límite de 3 en desarrollo con pedidos simultáneos, títulos únicos). Además es la que se usa en Neon.

## 3. Modelo de datos
**usuarios**
| Campo | Tipo | Notas |
|---|---|---|
| id | serial PK | |
| nombre | text | 2–60 |
| email | text | como lo escribió |
| email_normalizado | text UNIQUE | minúsculas, para RN-01 |
| password_hash | text | bcrypt (RN-02) |
| creado_en | timestamptz | |

**ideas**
| Campo | Tipo | Notas |
|---|---|---|
| id | serial PK | |
| usuario_id | int FK → usuarios | |
| titulo | text | 3–80 |
| titulo_normalizado | text | para RN-09 |
| descripcion | text | hasta 500, puede estar vacía |
| categoria | text CHECK | trabajo, estudio, proyecto, personal, otra |
| prioridad | text CHECK | alta, media, baja |
| estado | text CHECK | nueva, analisis, desarrollo, terminada, descartada |
| proximo_paso | text NULL | en desarrollo; una terminada lo conserva (RN-13, D-18) |
| creada_en, actualizada_en | timestamptz | |
| descartada_en, terminada_en | timestamptz NULL | RN-14, RN-15 |

Índice único parcial `(usuario_id, titulo_normalizado) WHERE estado <> 'descartada'`: respaldo en la base de RN-09.

**recordatorios**
| Campo | Tipo | Notas |
|---|---|---|
| id | serial PK | |
| idea_id | int FK → ideas | |
| usuario_id | int FK → usuarios | para controlar RN-19 entre ideas |
| fecha_hora | timestamptz | guardada en UTC (RN-16) |
| estado | text CHECK | pendiente, cancelado |
| creado_en | timestamptz | |

"Vencido" no se guarda: se calcula con el reloj (pendiente y `fecha_hora` ya pasó) (RN-21).

Las tablas se crean con **migraciones** (`backend/migrations/*.sql`) y un script `npm run migrate`.

## 4. API
Todas bajo `/api`. JSON. Las que dicen "token" necesitan `Authorization: Bearer <token>`.

| Método | Ruta | Acceso | Qué hace | HU |
|---|---|---|---|---|
| GET | /api/salud | público | chequeo de que el back está vivo | — |
| POST | /api/usuarios | público | registro | HU-01 |
| POST | /api/sesion | público | login, devuelve token | HU-02 |
| GET | /api/ideas?estado= | token | lista mis ideas (filtro opcional) | HU-04 |
| POST | /api/ideas | token | crea una idea | HU-03 |
| GET | /api/ideas/:id | token | detalle con recordatorios | HU-04 |
| PATCH | /api/ideas/:id | token | edita título, descripción, categoría, prioridad | HU-05 |
| POST | /api/ideas/:id/estado | token | cambia el estado (`estado`, `proximoPaso`) | HU-06, HU-07 |
| POST | /api/ideas/:id/recordatorios | token | agrega recordatorio (`fechaHora` en hora de Argentina, `AAAA-MM-DDTHH:mm`) | HU-08 |
| DELETE | /api/recordatorios/:id | token | borra un recordatorio pendiente | HU-09 |
| GET | /api/resumen | token | ideas por estado + próximos 5 recordatorios | HU-10 |

**Códigos de respuesta**
- 400: datos inválidos (largos, valores, formato y ventana horaria de un recordatorio).
- 401: sin token, token inválido o vencido; login incorrecto.
- 404: no existe o es de otro usuario.
- 409: choca con datos existentes (email repetido, idea repetida, límite de 3, límite de 2 recordatorios, recordatorios a menos de 30 min).
- 422: el estado no lo permite (cambio no permitido, editar terminada/descartada, reactivar archivada, recordatorio en idea cerrada, borrar un recordatorio cancelado).

Formato de error: `{ "error": "mensaje para mostrar", "codigo": "CODIGO" }`.

## 5. Dónde vive cada regla
| RN | Capa / archivo | Respaldo |
|---|---|---|
| RN-01 | `services/usuarioService.ts` | UNIQUE `email_normalizado` |
| RN-02 | `services/usuarioService.ts` (bcrypt) | — |
| RN-03 | `services/sesionService.ts` (token con vencimiento calculado con el reloj) | — |
| RN-04 | `middleware/auth.ts` + todas las consultas filtran por `usuario_id` en `repositories/` | — |
| RN-05, RN-06, RN-07 | `services/validaciones.ts` | CHECK en la base |
| RN-08 | `services/ideaService.ts` (crear) | default en la base |
| RN-09 | `services/ideaService.ts` + `utils/normalizar.ts` | índice único parcial |
| RN-10 | `services/ideaService.ts` (editar) | — |
| RN-11 | `services/estados.ts` (tabla de transiciones) | CHECK de estado |
| RN-12 | `services/ideaService.ts` (cambiarEstado) dentro de una **transacción** que bloquea la fila del usuario (`SELECT ... FOR UPDATE`) | — |
| RN-13 | `services/ideaService.ts` (cambiarEstado) | — |
| RN-14 | `services/ideaService.ts` (reactivar, con el reloj) | — |
| RN-15 | `services/ideaService.ts` + `repositories/recordatorioRepository.ts` (cancelar pendientes) en la misma transacción | — |
| RN-16 | `clock/zona.ts` (convertir hora de Argentina ↔ UTC con `Intl`, sin restar a mano) | `timestamptz` |
| RN-17 | `services/recordatorioService.ts` (con el reloj y `clock/zona.ts`) | — |
| RN-18, RN-19 | `services/recordatorioService.ts` dentro de una transacción con bloqueo del usuario | — |
| RN-20 | `services/recordatorioService.ts` | — |
| RN-21 | `services/recordatorioService.ts` (borrar) y cálculo de "vencido" con el reloj | — |
| RN-22 | `services/resumenService.ts` (consultas en `ideaRepository` y `recordatorioRepository`) | — |

## 6. Decisiones técnicas importantes
1. **La hora.** La base guarda UTC; las reglas se miden en hora de Argentina. La conversión se hace con `Intl.DateTimeFormat` y la zona `America/Argentina/Buenos_Aires`, nunca "restando 3". Nadie llama a `new Date()` para saber la hora: se usa `clock.now()`.
2. **Concurrencia.** RN-12 y RN-19 pueden romperse con dos pedidos a la vez. Se resuelven con una transacción que primero bloquea la fila del usuario (`SELECT id FROM usuarios WHERE id = $1 FOR UPDATE`): el segundo pedido espera y, cuando entra, ya ve el cambio del primero.
3. **Token.** JWT firmado con `JWT_SECRET` (variable de entorno). El vencimiento (`exp`) se calcula con el reloj y se verifica con el reloj, así se puede probar el vencimiento de 24 h en un test de un segundo.
4. **Contraseñas** con `bcryptjs` (no necesita compilar nada, anda igual en Windows y en Render).
5. **Tests** con Vitest + Supertest contra una base PostgreSQL de prueba (`TEST_DATABASE_URL`). Antes de cada test se vacían las tablas. Corren en serie (una sola base).
6. **Secretos** en `.env` (no se sube): `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `PORT`. Hay un `.env.example` sin valores reales.
7. **CORS**: el backend solo acepta pedidos desde `FRONTEND_URL` (y localhost en desarrollo).

## 7. Partes difíciles (van primero en las tareas)
1. Base de datos y restricciones.
2. El reloj y la zona horaria (lo usan la reactivación y todos los recordatorios).
3. Concurrencia del límite de 3 en desarrollo.

## 8. Preguntas que tuvo el arquitecto (ya respondidas por el analista)
- ¿El próximo paso se conserva si la idea vuelve a análisis? → No, se borra (ya estaba en RN-13).
- ¿La hora límite 22:00 se incluye? → Sí (ya estaba en RN-17).
- ¿Un recordatorio vencido cuenta para el límite de 2 y para los 30 minutos? → No: solo cuentan los pendientes que todavía no vencieron (agregado al spec como v1.1).
- ¿El resumen cuenta las descartadas? → Sí, aparece la cantidad de cada estado.
