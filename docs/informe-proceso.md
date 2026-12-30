# Informe del proceso — Kaptura

Acá explico cómo se trabajó el proyecto: en qué orden, qué se priorizó y cuáles son las reglas que más importan. El detalle de cada cosa está en los documentos de `docs/`.

## 1. El camino
1. **Idea** (`idea.md`): el problema real de anotar ideas en mil lados y no terminar ninguna.
2. **Preguntas** (`preguntas-abiertas.md`): 13 dudas, casos borde primero (¿qué pasa si dos pedidos pasan ideas a desarrollo a la vez?, ¿con qué hora se miden los recordatorios?). Lo que no sabíamos lo anotamos en vez de suponerlo.
3. **Decisiones y glosario**: cada respuesta como D-xx; cada palabra con un solo significado.
4. **Spec** (`spec.md`, tag `spec-v1`): 22 reglas numeradas y 10 historias con Dado/Cuando/Entonces, cero pendientes.
5. **Plan** (`plan.md`, tag `plan-v1`): capas, base de datos y, sobre todo, **dónde vive cada regla**.
6. **Tareas** (`tareas.md`): 14 tareas chicas ordenadas por dependencias.
7. **Construcción**, tarea por tarea: tests primero (rojo), código (verde), revisión, commit `T-xx`, tarea marcada.
8. **Publicación**: Netlify, Render y Neon.

## 2. Por qué las tareas van en ese orden
El orden no sigue el número de las historias: sigue **lo que cada cosa necesita para existir**.

| Orden | Tarea | Por qué ahí |
|---|---|---|
| 1 | T-01 proyecto base | Sin proyecto no se puede probar nada. |
| 2 | T-02 base de datos | Todo se guarda ahí; además pone restricciones de respaldo (repetidos, valores válidos). |
| 3 | T-03 reloj | Lo necesitan el token (24 h), la reactivación (7 días) y todos los recordatorios. Si se hacía después, había que volver a tocar todo. |
| 4–5 | T-04, T-05 usuarios y token | Toda idea es de alguien y todo endpoint pide token. |
| 6–7 | T-06, T-07 ideas | Lo básico: crear, listar, editar. |
| 8 | T-08 estados | **La más delicada**: transiciones + límite de 3 con pedidos simultáneos. |
| 9 | T-09 descartar y reactivar | Necesita los estados y el reloj. |
| 10–11 | T-10, T-11 recordatorios y resumen | Dependen de casi todo: reloj, estados y cancelación al descartar. |
| 12–13 | T-12, T-13 frontend | El front no tiene reglas: solo muestra lo que responde el back, por eso va cuando el back está terminado. |
| 14 | T-14 publicación | Al final, con todo probado. |

## 3. Prioridades
Lo primero fueron **las partes difíciles**, no las vistosas:
1. **La base y sus restricciones**, porque un error ahí se arrastra a todo.
2. **El reloj y la zona horaria**: la base guarda UTC y las reglas se miden en hora de Argentina. A las 23:30 de acá, la base ya está en el día siguiente. Se resolvió con un reloj propio (real en producción, fijo en los tests) y conversiones con la zona `America/Argentina/Buenos_Aires`, sin restar 3 horas a mano.
3. **La concurrencia del límite de 3**: transacción que bloquea al usuario, para que dos pedidos simultáneos hagan fila.

Las pantallas lindas vinieron después.

## 4. Las reglas más importantes (y por qué)
- **RN-12, máximo 3 ideas en desarrollo.** Es el corazón de la app: obliga a terminar. Es la más difícil técnicamente, porque dos pedidos a la vez podían dejar 4. Está resuelta en el service con transacción y bloqueo, y tiene un test que lo demuestra.
- **RN-11, cambios de estado permitidos.** Sin esto la idea podía saltar de "nueva" a "terminada". Es una tabla en `services/estados.ts`, y el front arma sus botones con lo que le dice el back.
- **RN-16 a RN-19, recordatorios.** Juntan horario (08 a 22 de Argentina), anticipación (15 minutos a 90 días), límite por idea y separación de 30 minutos entre ideas distintas. Es donde más pesa la zona horaria.
- **RN-09, ideas sin repetir.** Se compara el título normalizado (sin mayúsculas, tildes ni espacios de más) y la base tiene un índice único parcial de respaldo.
- **RN-14, reactivar dentro de 7 días.** Regla de tiempo pura: solo se puede probar bien con el reloj de test.

## 5. Lo que salió en el camino (y cómo se resolvió)
No todo salió a la primera. Lo dejo anotado porque es parte del proceso:

1. **El plan generó preguntas nuevas.** ¿Los recordatorios vencidos cuentan para los límites? El spec no lo decía. Lo respondió el analista y quedó como **spec v1.1**, antes de escribir código.
2. **Un test mal armado (T-07).** El test de "no repetir título al editar" editaba la idea con su propio título, así que fallaba por un error del test, no del código. Lo corrigió el tester; el código no se tocó.
3. **Un test que no controlaba nada (T-08).** El primer test de concurrencia pasaba aun sacando el bloqueo, porque los pedidos terminaban demasiado rápido para chocar. Se agregó un segundo test que simula un pedido en curso, y se comprobó que sin bloqueo falla. Un test que siempre pasa no sirve.
4. **Los tests chocaron con otra regla (T-09).** Al adelantar el reloj 7 días para probar la reactivación, los pedidos daban 401: el token había vencido (RN-03 funcionando). Se agregó un paso para volver a iniciar sesión en esos tests.
5. **CORS antes de lo planeado (T-12).** Estaba en la última tarea, pero sin CORS el front local no podía hablar con el back. Se adelantó y se actualizó `tareas.md`.
6. **La prueba de punta a punta encontró un detalle (T-13).** Una idea descartada y reactivada mostraba su viejo próximo paso. Se resolvió con el orden de siempre: decisión D-18 → **spec v1.2** → test → código.

## 6. Cómo se ve en el repositorio
- Un commit por tarea: `git log --oneline` muestra `T-01` … `T-14`.
- Tags `spec-v1` y `plan-v1` marcan cuándo se cerraron el spec y el plan.
- Cada test lleva la regla en el nombre, así se puede ir de una RN a su prueba.
