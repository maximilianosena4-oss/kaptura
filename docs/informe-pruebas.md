# Informe de pruebas — Kaptura

## Resumen
| | |
|---|---|
| Tests automáticos del backend | **117, todos pasan** (13 archivos; los de T-12, CORS, están en `t01`) |
| Reglas cubiertas | **22 de 22** (RN-01 a RN-22), cada test dice en el nombre qué regla prueba |
| Herramientas | Vitest + Supertest, contra una base PostgreSQL de prueba |
| Prueba de punta a punta del front | Hecha con el front y el back corriendo juntos (ver sección 4) |
| Cómo repetirlas | `cd backend && npm test` (con `TEST_DATABASE_URL` en `.env.test`) |

## 1. Cómo están armadas
- Cada tarea tiene su archivo `tests/tNN-*.test.ts`. Los tests se escribieron **antes** del código de la tarea (primero en rojo, después verde).
- Antes de cada test la base de prueba se vacía, así ningún test depende de otro.
- **El reloj de test** arranca siempre el miércoles 13/01/2027 a las 10:00 de Argentina. Para probar "pasaron 7 días" o "el token venció" se adelanta el reloj: el test dura un segundo, no una semana.
- Los endpoints se prueban con **Supertest**: hacen pedidos HTTP de verdad, como el front.

## 2. Cantidad por regla
| RN | Tests | RN | Tests | RN | Tests |
|---|---|---|---|---|---|
| RN-01 | 6 | RN-09 | 9 | RN-17 | 6 |
| RN-02 | 2 | RN-10 | 4 | RN-18 | 2 |
| RN-03 | 7 | RN-11 | 7 | RN-19 | 3 |
| RN-04 | 11 | RN-12 | 5 | RN-20 | 2 |
| RN-05 | 3 | RN-13 | 6 | RN-21 | 3 |
| RN-06 | 1 | RN-14 | 4 | RN-22 | 3 |
| RN-07 | 4 | RN-15 | 4 | | |
| RN-08 | 3 | RN-16 | 8 | | |

(Algunos tests prueban dos reglas a la vez y 18 no llevan RN porque son de infraestructura o de historias: salud, CORS, migraciones, reloj, filtro de HU-04 y configuración de publicación.)

## 3. Casos que más importan
- **Concurrencia del límite de 3 (RN-12):** dos tests. Uno manda dos pedidos al mismo tiempo. El otro simula un pedido "a mitad de camino" que tiene al usuario bloqueado, larga el segundo pedido y verifica que **espera** y después recibe 409. Lo comprobé sacando el bloqueo del código: ese test falla. O sea que el test de verdad controla la regla.
- **Hora de Argentina vs UTC (RN-16, RN-17):** un recordatorio a las 23:00 de Argentina se rechaza aunque en UTC sean las 02:00 del día siguiente; las 22:00 justas valen y las 22:01 no.
- **Bordes de tiempo:** reactivar a los 7 días justos vale y a los 7 días y 1 minuto no (RN-14); token a las 23 h 59 min sirve y a las 24 h 1 min no (RN-03); recordatorios a 15 minutos y a 30 minutos justos valen (RN-17, RN-19).
- **Respaldo en la base:** la base misma rechaza emails e ideas activas repetidas y valores que no existen (T-02), por si alguna vez falla el control del service.

## 4. Prueba de punta a punta (front + back)
Con el backend y el frontend corriendo juntos se recorrió la app como un usuario:

| Paso | Resultado |
|---|---|
| Registrarse y quedar adentro | ✅ |
| Recargar la página: la sesión sigue | ✅ |
| Salir y entrar con contraseña mala | ✅ "Email o contraseña incorrectos" |
| Crear idea con categoría y prioridad | ✅ |
| Crear la misma idea con otras mayúsculas | ✅ "Ya tenés una idea activa con ese título." |
| En una idea nueva no aparece "terminar" | ✅ solo los cambios permitidos |
| Pasar a desarrollo sin próximo paso | ✅ lo pide |
| Recordatorio a 20 minutos de otro | ✅ "a menos de 30 minutos" |
| Recordatorio a las 23:00 | ✅ "entre las 08:00 y las 22:00" |
| Cuarta idea en desarrollo | ✅ "Ya tenés 3 ideas en desarrollo" |
| Descartar: los recordatorios quedan cancelados | ✅ |
| Reactivar la descartada | ✅ (acá apareció un detalle, ver abajo) |
| Resumen por estado | ✅ cuenta bien |
| Vista en celular | ✅ |

**Lo que encontró esta prueba:** una idea descartada y reactivada seguía mostrando su viejo "próximo paso". No rompía ninguna regla escrita, pero contradecía el glosario (solo las ideas en desarrollo tienen próximo paso). Se resolvió con el método: decisión D-18 → spec v1.2 (RN-13) → test nuevo en rojo → corrección → verde.

Capturas en [`docs/capturas/`](capturas/).

## 5. Lista completa de tests
### `t01-salud.test.ts` (4)

- ✅ GET /api/salud responde 200 con ok
- ✅ una ruta que no existe responde 404 en JSON
- ✅ acepta pedidos del origen del front
- ✅ no invita a otros orígenes


### `t02-base.test.ts` (9)

- ✅ crea las tres tablas
- ✅ RN-01 la base no acepta dos usuarios con el mismo email normalizado
- ✅ RN-08 una idea sin estado ni prioridad queda nueva, media y categoría otra
- ✅ RN-07 la base rechaza una categoría que no existe
- ✅ RN-11 la base rechaza un estado que no existe
- ✅ RN-09 la base no deja dos ideas activas con el mismo título normalizado del mismo usuario
- ✅ RN-09 sí deja repetir el título si la anterior está descartada
- ✅ RN-09 dos usuarios distintos pueden tener el mismo título
- ✅ correr las migraciones dos veces no rompe nada


### `t03-reloj.test.ts` (9)

- ✅ el reloj real devuelve la hora actual
- ✅ el reloj de test devuelve la hora que se le fija
- ✅ el reloj de test se puede adelantar en minutos, horas y días
- ✅ el reloj de test no se puede modificar desde afuera por la fecha que devuelve
- ✅ RN-16 miércoles 13/01/2027 15:00 en Argentina son las 18:00 UTC
- ✅ RN-16 a las 22:30 de Argentina en UTC ya es el día siguiente
- ✅ RN-16 una hora UTC de madrugada sigue siendo el día anterior en Argentina
- ✅ RN-16 convierte de UTC a texto en hora de Argentina
- ✅ RN-16 un texto con formato inválido devuelve null


### `t04-registro.test.ts` (7)

- ✅ RN-01 registra un usuario nuevo y responde 201 sin la contraseña
- ✅ RN-02 la contraseña se guarda hasheada, nunca en texto
- ✅ RN-01 rechaza un email ya registrado aunque cambien las mayúsculas (409)
- ✅ RN-02 rechaza una contraseña de 7 caracteres (400)
- ✅ RN-01 rechaza un email con formato inválido (400)
- ✅ RN-01 rechaza un nombre de menos de 2 caracteres (400)
- ✅ RN-01 rechaza un pedido sin datos (400)


### `t05-sesion.test.ts` (10)

- ✅ RN-03 con email y contraseña correctos devuelve un token y los datos del usuario
- ✅ RN-03 el token vence 24 horas después del login (según el reloj)
- ✅ RN-03 el login no distingue mayúsculas en el email
- ✅ RN-03 contraseña incorrecta → 401 con mensaje genérico
- ✅ RN-03 email inexistente → el mismo mensaje genérico
- ✅ RN-04 sin token el middleware responde 401
- ✅ RN-04 con un token inventado responde 401
- ✅ RN-04 con token válido deja pasar y sabe quién es el usuario
- ✅ RN-03 a las 23 h 59 min del login el token todavía sirve
- ✅ RN-03 pasadas las 24 horas el token venció → 401


### `t06-ideas.test.ts` (15)

- ✅ RN-04 sin token no se pueden crear ni ver ideas (401)
- ✅ RN-08 una idea nueva queda en estado nueva, prioridad media y categoría otra
- ✅ RN-08 aunque se mande un estado, la idea arranca en nueva
- ✅ RN-07 guarda la categoría y prioridad elegidas
- ✅ RN-07 rechaza una categoría o prioridad que no existe (400)
- ✅ RN-05 rechaza un título de menos de 3 caracteres
- ✅ RN-05 rechaza un título de más de 80 caracteres y acepta uno de 80 justos
- ✅ RN-06 rechaza una descripción de más de 500 caracteres
- ✅ RN-09 no deja repetir una idea activa aunque cambien mayúsculas, tildes o espacios (409)
- ✅ RN-09 sí deja repetir el título de una idea descartada
- ✅ RN-09 dos usuarios pueden tener ideas con el mismo título
- ✅ RN-04 cada usuario ve solo sus ideas
- ✅ HU-04 filtra por estado
- ✅ HU-04 un filtro de estado que no existe da 400
- ✅ RN-04 el detalle de una idea propia responde 200 y el de una ajena 404


### `t07-editar.test.ts` (10)

- ✅ RN-10 edita título, descripción, categoría y prioridad de una idea en análisis
- ✅ RN-10 se puede editar solo un campo
- ✅ RN-10 una idea terminada no se edita (422)
- ✅ RN-10 una idea descartada no se edita (422)
- ✅ RN-09 no deja poner el título de otra idea activa (409)
- ✅ RN-09 cambiar solo mayúsculas del propio título está permitido
- ✅ RN-05 y RN-07 valida los datos nuevos (400)
- ✅ el estado no se cambia por acá: se ignora
- ✅ sin ningún campo para editar responde 400
- ✅ RN-04 no se puede editar la idea de otro usuario (404)


### `t08-estados.test.ts` (14)

- ✅ RN-11 nueva → análisis está permitido
- ✅ RN-11 nueva → terminada no está permitido (422)
- ✅ RN-11 nueva → desarrollo no está permitido (hay que pasar por análisis)
- ✅ RN-11 una idea terminada no cambia más de estado
- ✅ RN-11 un estado que no existe da 400
- ✅ RN-13 pasar a desarrollo sin próximo paso da 400
- ✅ RN-13 un próximo paso de menos de 3 o más de 140 caracteres da 400
- ✅ RN-13 con próximo paso pasa a desarrollo y lo guarda
- ✅ RN-12 con 3 ideas en desarrollo no deja pasar una cuarta (409)
- ✅ RN-12 el límite es por usuario: las ideas de otro no cuentan
- ✅ RN-12 y RN-13 volver de desarrollo a análisis libera el lugar y borra el próximo paso
- ✅ RN-12 con 2 en desarrollo y dos pedidos al mismo tiempo, solo uno pasa
- ✅ RN-12 si otro pedido está en curso, el segundo espera y después ve el límite completo
- ✅ RN-04 no se puede cambiar el estado de una idea ajena (404)


### `t09-reactivar.test.ts` (10)

- ✅ RN-15 al descartar se guarda la fecha del descarte (según el reloj)
- ✅ RN-15 al terminar se guarda la fecha en que se terminó
- ✅ RN-14 una idea descartada hace 6 días se reactiva y vuelve a nueva
- ✅ RN-14 a los 7 días justos todavía se puede reactivar
- ✅ RN-14 pasados los 7 días queda archivada y no se reactiva (422)
- ✅ RN-14 y RN-09 no se reactiva si ya hay otra idea activa con el mismo título (409)
- ✅ RN-13 al descartar se borra el próximo paso, y al reactivar la idea vuelve sin él
- ✅ RN-13 una idea terminada conserva su próximo paso como registro
- ✅ RN-15 al descartar se cancelan los recordatorios pendientes de la idea
- ✅ RN-15 al terminar también se cancelan, y no se tocan los de otras ideas


### `t10-recordatorios.test.ts` (16)

- ✅ RN-16 guarda en UTC la hora escrita en hora de Argentina
- ✅ RN-17 a 10 minutos de ahora no se puede (mínimo 15)
- ✅ RN-17 a 15 minutos justos sí se puede
- ✅ RN-17 una hora que ya pasó no se puede
- ✅ RN-17 el horario es de 08:00 a 22:00 de Argentina (22:00 incluida)
- ✅ RN-16 y RN-17 las 23:00 de Argentina no valen aunque en UTC sean las 02:00 del día siguiente
- ✅ RN-17 como mucho a 90 días
- ✅ RN-16 una fecha con formato inválido da 400
- ✅ RN-18 una idea no puede tener más de 2 recordatorios pendientes (409)
- ✅ RN-18 los recordatorios vencidos no cuentan para el límite de 2
- ✅ RN-19 dos recordatorios del usuario a menos de 30 minutos no se permiten, aunque sean de ideas distintas
- ✅ RN-19 a 30 minutos justos sí se permite
- ✅ RN-19 la separación es por usuario: otro usuario puede poner uno a la misma hora
- ✅ RN-20 no se agregan recordatorios a una idea descartada (422)
- ✅ RN-20 no se agregan recordatorios a una idea terminada (422)
- ✅ RN-04 no se agregan recordatorios a una idea ajena (404)


### `t11-resumen.test.ts` (9)

- ✅ el detalle de la idea trae sus recordatorios ordenados por fecha
- ✅ RN-21 un recordatorio cuya hora ya pasó se muestra como vencido
- ✅ RN-21 se puede borrar un recordatorio pendiente (204) y deja de aparecer
- ✅ RN-21 un recordatorio cancelado no se borra (422)
- ✅ RN-04 no se puede borrar el recordatorio de otro usuario (404)
- ✅ RN-22 el resumen cuenta las ideas de cada estado (incluidos los que están en 0)
- ✅ RN-22 muestra los próximos 5 recordatorios pendientes, del más cercano al más lejano, con el título de la idea
- ✅ RN-22 el resumen no muestra vencidos, cancelados ni recordatorios de otro usuario
- ✅ RN-04 el resumen necesita token (401)


### `t13-apoyo-front.test.ts` (1)

- ✅ RN-11 cada idea dice a qué estados puede pasar


### `t14-publicacion.test.ts` (3)

- ✅ sin FRONTEND_URL solo se acepta el front local
- ✅ suma la dirección de Netlify sin la barra final
- ✅ acepta varias direcciones separadas por coma