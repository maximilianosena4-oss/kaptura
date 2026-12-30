# Spec — Kaptura

Versión 1.2 (la 1 tiene el tag `spec-v1`; los cambios posteriores están al final). Fuentes: `idea.md`, `decisiones.md` y `glosario.md`.
**Regla de oro:** si algo cambia, primero se cambia este documento y después el código.

## 1. Objetivo
Que una persona pueda anotar sus ideas en un solo lugar y llevarlas de a pasos hasta terminarlas, sin arrancar demasiadas a la vez, sin repetirlas y con recordatorios ordenados para retomarlas.

## 2. Usuarios y roles
- **Visitante:** puede registrarse e iniciar sesión.
- **Usuario registrado:** crea, edita y mueve de estado **sus** ideas, y les pone recordatorios. No ve las ideas de nadie más.
- No hay administrador (D-02).

## 3. Alcance
**Entra:** registro, login con token, ideas (crear, listar, filtrar, editar), cambios de estado, descartar y reactivar, recordatorios, resumen.
**No entra:** emails o notificaciones, compartir ideas, archivos adjuntos, borrar ideas (se descartan).

## 4. Reglas de negocio

### Usuarios y sesión
- **RN-01** El registro pide nombre (2 a 60 caracteres), email válido y contraseña. El email no se puede repetir, sin importar mayúsculas (D-01).
- **RN-02** La contraseña tiene como mínimo 8 caracteres y se guarda hasheada, nunca en texto.
- **RN-03** El login con email y contraseña correctos devuelve un token que dura 24 horas (D-03). Si el email o la contraseña están mal, el mensaje es el mismo para los dos casos ("Email o contraseña incorrectos").
- **RN-04** Todo lo relacionado con ideas, recordatorios y resumen necesita token válido (si falta, es inválido o venció → 401). Un usuario nunca ve ni toca ideas de otro: para él no existen (404).

### Ideas
- **RN-05** El título es obligatorio y tiene entre 3 y 80 caracteres, sin contar espacios al principio y al final (D-17).
- **RN-06** La descripción es opcional y tiene hasta 500 caracteres.
- **RN-07** Categorías: `trabajo`, `estudio`, `proyecto`, `personal`, `otra` (por defecto `otra`). Prioridades: `alta`, `media`, `baja` (por defecto `media`) (D-16).
- **RN-08** Toda idea nueva arranca en estado `nueva`; el estado no se elige al crear (D-16).
- **RN-09** Un usuario no puede tener dos ideas activas con el mismo título normalizado (sin mayúsculas, tildes ni espacios de más). Las descartadas no cuentan (D-05, D-06). Aplica al crear, al editar y al reactivar.
- **RN-10** Se puede editar título, descripción, categoría y prioridad de una idea en `nueva`, `analisis` o `desarrollo`. Una idea `terminada` o `descartada` no se edita (D-08).

### Estados
- **RN-11** Solo se permiten estos cambios de estado (D-07):

| Desde | Hacia |
|---|---|
| nueva | analisis, descartada |
| analisis | desarrollo, descartada |
| desarrollo | terminada, analisis, descartada |
| descartada | nueva (reactivar, ver RN-14) |
| terminada | ninguno |

  Cualquier otro cambio se rechaza.
- **RN-12** Un usuario puede tener como máximo **3 ideas en `desarrollo`** al mismo tiempo. Si llegan pedidos simultáneos, nunca puede quedar una cuarta (D-04).
- **RN-13** Para pasar a `desarrollo` hay que escribir un **próximo paso** de 3 a 140 caracteres. El próximo paso se borra si la idea vuelve a `analisis` o pasa a `descartada` (solo lo tienen las ideas en desarrollo; una terminada lo conserva como registro) (D-10, D-18).
- **RN-14** Una idea descartada se puede reactivar (vuelve a `nueva`) solo si pasaron **7 días o menos** desde que se descartó; después queda archivada. Al reactivar se vuelve a controlar RN-09 (D-09).
- **RN-15** Al pasar a `descartada` o `terminada` se guarda la fecha del cambio, y los recordatorios pendientes de esa idea se cancelan (D-14).

### Recordatorios
- **RN-16** La fecha y hora del recordatorio se escriben en **hora de Argentina** y se guardan en UTC. Todas las reglas de horario usan la hora de Argentina (D-13).
- **RN-17** Un recordatorio tiene que ser al menos **15 minutos** en el futuro y como mucho a **90 días**, y su hora tiene que estar **entre las 08:00 y las 22:00** de Argentina (22:00 incluida) (D-13).
- **RN-18** Una idea puede tener hasta **2 recordatorios pendientes** (D-12). Solo cuentan los pendientes que todavía no vencieron.
- **RN-19** Dos recordatorios pendientes del mismo usuario tienen que estar separados por **al menos 30 minutos**, aunque sean de ideas distintas (D-11). Solo cuentan los pendientes que todavía no vencieron.
- **RN-20** No se pueden agregar recordatorios a ideas `terminada` o `descartada`.
- **RN-21** Un recordatorio pendiente se puede borrar. Uno cuya hora ya pasó se muestra como **vencido** (la app no manda avisos, D-15).

### Resumen
- **RN-22** El resumen muestra cuántas ideas tiene el usuario en cada estado y sus próximos 5 recordatorios pendientes (los más cercanos primero).

## 5. Historias de usuario

**HU-01 Registrarme** — Como visitante quiero crear mi cuenta para guardar mis ideas. (RN-01, RN-02)
- Dado un email que no existe, cuando me registro con nombre, email y contraseña de 8 o más caracteres, entonces se crea la cuenta y la contraseña no queda guardada en texto.
- Dado un email que ya existe (aunque cambie mayúsculas), cuando me registro, entonces me avisa que ese email ya está registrado.
- Dada una contraseña de 7 caracteres, cuando me registro, entonces me pide una de 8 o más.

**HU-02 Iniciar sesión** — Como usuario quiero entrar con mi email y contraseña para ver mis ideas. (RN-03, RN-04)
- Dados datos correctos, cuando inicio sesión, entonces recibo un token que dura 24 horas.
- Dada una contraseña incorrecta o un email inexistente, cuando inicio sesión, entonces veo "Email o contraseña incorrectos".
- Dado un token de hace más de 24 horas, cuando pido mis ideas, entonces me pide volver a entrar.

**HU-03 Capturar una idea** — Como usuario quiero anotar una idea rápido para no olvidarla. (RN-05 a RN-09)
- Dado un título de 3 a 80 caracteres, cuando guardo la idea, entonces queda en estado `nueva`, con prioridad `media` y categoría `otra` si no elegí.
- Dada una idea activa "App de gastos", cuando anoto "app de gástos", entonces me avisa que ya tengo esa idea.
- Dada una idea descartada "App de gastos", cuando anoto "App de gastos", entonces la deja crear.

**HU-04 Ver mis ideas** — Como usuario quiero ver mis ideas y filtrarlas por estado. (RN-04)
- Dado que tengo ideas en varios estados, cuando filtro por `desarrollo`, entonces veo solo esas.
- Dado otro usuario con ideas, cuando veo mi lista, entonces no aparecen las suyas.

**HU-05 Editar una idea** — Como usuario quiero corregir una idea. (RN-05, RN-06, RN-07, RN-09, RN-10)
- Dada una idea en `analisis`, cuando cambio su título por uno válido, entonces se guarda.
- Dada una idea `terminada`, cuando intento editarla, entonces no me deja.

**HU-06 Avanzar una idea** — Como usuario quiero mover una idea de estado para saber en qué quedó. (RN-11, RN-12, RN-13)
- Dada una idea `nueva`, cuando la paso a `terminada`, entonces me dice que ese cambio no está permitido.
- Dadas 3 ideas en `desarrollo`, cuando paso una cuarta, entonces me dice que ya tengo 3 en desarrollo.
- Dada una idea en `analisis`, cuando la paso a `desarrollo` sin próximo paso, entonces me lo pide.
- Dadas 2 ideas en `desarrollo` y dos pedidos al mismo tiempo para pasar otras dos, entonces solo uno sale bien.

**HU-07 Descartar y reactivar** — Como usuario quiero descartar ideas y poder arrepentirme. (RN-14, RN-15)
- Dada una idea descartada hace 6 días, cuando la reactivo, entonces vuelve a `nueva`.
- Dada una idea descartada hace 8 días, cuando la reactivo, entonces me dice que ya está archivada.
- Dada una idea con un recordatorio pendiente, cuando la descarto, entonces el recordatorio queda cancelado.

**HU-08 Poner un recordatorio** — Como usuario quiero que la app me recuerde retomar una idea. (RN-16 a RN-20)
- Dado que son las 10:00 de Argentina, cuando pongo un recordatorio para hoy a las 10:10, entonces me dice que tiene que ser al menos 15 minutos después.
- Dado un recordatorio mío a las 18:00, cuando pongo otro a las 18:20 (de cualquier idea), entonces me pide 30 minutos de separación.
- Cuando pongo un recordatorio a las 23:00, entonces me dice que el horario es de 08:00 a 22:00.
- Dada una idea con 2 recordatorios pendientes, cuando agrego un tercero, entonces no me deja.

**HU-09 Borrar un recordatorio** — Como usuario quiero sacar un recordatorio que ya no necesito. (RN-21)
- Dado un recordatorio pendiente, cuando lo borro, entonces deja de aparecer.

**HU-10 Ver el resumen** — Como usuario quiero ver cómo vengo. (RN-22, RN-21)
- Dadas ideas en varios estados, cuando abro el resumen, entonces veo la cantidad por estado y mis próximos 5 recordatorios.

## 6. Casos borde
- Dos pestañas pasando ideas a desarrollo a la vez (RN-12): solo una gana.
- Recordatorio a las 22:00 justo: vale. A las 22:01: no vale.
- Descartada hace exactamente 7 días: todavía se puede reactivar.
- Reactivar una idea cuyo título ahora repite el de otra activa: se rechaza (RN-09).
- Idea que vuelve de `desarrollo` a `analisis`: deja de contar para el límite de 3 y pierde su próximo paso.
- A las 23:30 de Argentina la base ya está en el día siguiente (UTC): las reglas usan siempre la hora de Argentina.

## 7. Pendientes
Ninguno.

## 8. Cambios
- **v1.1** (al armar el plan): los recordatorios vencidos no cuentan para RN-18 ni RN-19. Las otras dos preguntas del arquitecto (próximo paso al volver a análisis y las 22:00 incluidas) ya estaban respondidas en RN-13 y RN-17.
- **v1.2** (en la prueba de punta a punta de T-13): una idea descartada y reactivada seguía mostrando su viejo próximo paso. Se aclara RN-13: al descartar también se borra (D-18).
