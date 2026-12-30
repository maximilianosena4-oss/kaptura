# AGENTS.md — reglas para todos los agentes de Kaptura

## 1. El proyecto
Kaptura: app para capturar ideas y llevarlas por estados (nueva → análisis → desarrollo → terminada / descartada) con límite de ideas en desarrollo y recordatorios. Ver `docs/spec.md`.

## 2. Documentos (en este orden de autoridad)
1. `docs/spec.md` — qué hace el sistema (reglas RN-xx e historias HU-xx). **Manda sobre todo lo demás.**
2. `docs/decisiones.md` y `docs/glosario.md` — de dónde salió cada regla y qué significa cada palabra.
3. `docs/plan.md` — cómo se construye y dónde vive cada regla.
4. `docs/tareas.md` — qué se hace ahora y en qué orden.

## 3. Stack
- Backend: Node.js 22, Express 5, TypeScript, PostgreSQL (`pg`), Vitest + Supertest.
- Frontend: React + Vite + TypeScript.
- Publicación: Netlify (front), Render (back), Neon (base).

## 4. Reglas
- Si algo no está en el spec, **no se hace**. Si falta algo, se pregunta (no se inventa).
- Si algo cambia, primero cambia el spec (lo hace el analista), después el plan y recién después el código.
- Una tarea a la vez. Lo que sobra se saca aunque esté bien hecho.
- Cada test lleva en el nombre la RN que prueba (ej.: `RN-12 ...`).
- La hora siempre sale del componente **reloj**, nunca de `new Date()` suelto. Zona: `America/Argentina/Buenos_Aires`. No sumar ni restar horas a mano.
- Nada de secretos en el código: todo en `.env` (que no se sube).
- Las reglas de negocio viven en los **services**; los controllers solo reciben y responden; los repositories solo hablan con la base.

## 5. Agentes
| Agente | Hace | No hace |
|---|---|---|
| `@analista` | Hace preguntas, actualiza `idea`, `decisiones`, `glosario` y `spec`. Es el **único** que toca el spec. | No escribe código. |
| `@arquitecto` | Arma `plan.md` y `tareas.md`. | No cambia el spec ni escribe código. |
| `@back` | Implementa tareas del backend hasta que los tests pasen. | No toca los tests. |
| `@front` | Implementa las pantallas. | No pone reglas de negocio en el front. |
| `@tester` | Escribe los tests de cada tarea a partir del spec (primero en rojo). | No toca el código de la app. |
| `@revisor` | Revisa cada tarea contra el spec y el plan: APROBADO o RECHAZADO con motivos. | No corrige: solo revisa. |

## 6. Ciclo de una tarea
1. `@tester` escribe los tests de la tarea → fallan (rojo).
2. `@back` o `@front` implementa sin tocar los tests → pasan (verde).
3. Se corren **todos** los tests (`cd backend && npm test`).
4. `@revisor` revisa → APROBADO o RECHAZADO (si rechaza, vuelve al paso 2).
5. Commit `T-xx: descripción` y se marca la tarea como hecha en `docs/tareas.md`.
