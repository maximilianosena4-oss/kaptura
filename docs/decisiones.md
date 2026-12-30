# Decisiones

Una línea por decisión: pregunta → respuesta. Si algo cambia, se cambia acá y después el spec (y recién después el código).

| # | Pregunta | Decisión |
|---|---|---|
| D-01 | ¿Qué datos pide el registro? | Nombre, email y contraseña. El email no se repite (sin importar mayúsculas). |
| D-02 | ¿Hay administrador? | No. Cada usuario maneja sus ideas y nadie ve las de otro. |
| D-03 | ¿Cuánto dura la sesión? | 24 horas desde el login. Después hay que volver a entrar. |
| D-04 | ¿Máximo de ideas en desarrollo? | **3 por usuario.** Si llegan dos pedidos a la vez con 2 en desarrollo, solo uno puede pasar. |
| D-05 | ¿Qué es una idea repetida? | Mismo título sin contar mayúsculas, tildes ni espacios de más. "App de Gastos" = "app de  gastos" = "App de gástos". |
| D-06 | ¿Las descartadas cuentan como repetidas? | No. Solo se compara contra las ideas que no están descartadas. |
| D-07 | ¿Qué cambios de estado se permiten? | nueva → análisis o descartada · análisis → desarrollo o descartada · desarrollo → terminada, análisis (pausar) o descartada · descartada → nueva (reactivar). Nada más. |
| D-08 | ¿Una terminada se toca? | No: queda de solo lectura. |
| D-09 | ¿Días para reactivar un descarte? | 7 días desde que se descartó. Después queda archivada. |
| D-10 | ¿Algo obligatorio para pasar a desarrollo? | Sí, escribir el "próximo paso" concreto (por ejemplo "armar el login"). |
| D-11 | ¿Separación entre recordatorios? | 30 minutos como mínimo entre dos recordatorios pendientes del mismo usuario, aunque sean de ideas distintas. |
| D-12 | ¿Cuántos recordatorios por idea? | Hasta 2 pendientes por idea. |
| D-13 | ¿Horario de recordatorios? | Entre las 08:00 y las 22:00 **hora de Argentina**, al menos 15 minutos en el futuro y como mucho a 90 días. |
| D-14 | ¿Qué pasa con los recordatorios al descartar o terminar? | Los pendientes se cancelan solos. |
| D-15 | ¿Se mandan avisos por mail? | No. Los recordatorios se ven en la app (próximos y vencidos). |
| D-16 | ¿Valores por defecto al crear? | Estado "nueva" siempre; prioridad "media" si no se elige; categoría "otra" si no se elige. |
| D-17 | ¿Largo de los textos? | Título de 3 a 80 caracteres; descripción hasta 500; próximo paso de 3 a 140. |
| D-18 | ¿Qué pasa con el próximo paso al descartar? (salió probando la app) | Se borra, igual que al volver a análisis. Una terminada lo conserva como registro. |
