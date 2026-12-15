# Misión 3 · Requisitos

Prioridad: **Debe** (sin esto el caso no está resuelto) · **Debería** (importante, pero el proceso funciona sin él).
Todos los criterios se prueban con los datos de `datos-prueba/` y con `FECHA_SIMULADA = 2026-11-20`.

## Requisitos funcionales

| ID | Requisito | Se cumple si… | Prioridad |
|---|---|---|---|
| **RF1** | **Restricción del caso.** Al registrar un préstamo, el sistema identifica la categoría del libro y genera automáticamente la fecha de vencimiento: **1 día** si es libro de consulta y **7 días** para cualquier otro libro. | Con un préstamo del libro de consulta L001 hecho el 2026-11-20 la hoja muestra vencimiento **2026-11-21**, y con el libro general L004 prestado el 2026-11-14 muestra **2026-11-21**; las variantes «Consulta» y «de consulta» también reciben 1 día. | Debe |
| **RF2** | El sistema envía un **recordatorio por correo un día antes** de la fecha de vencimiento, una sola vez por préstamo, solo si el libro no se ha devuelto. | Con hoy = 2026-11-20, P001 y P002 (vencen el 21) reciben 1 correo cada uno y quedan con `Recordatorio_Enviado = 2026-11-20`; al ejecutar el flujo otra vez **no** se envía ningún correo nuevo. | Debe |
| **RF3** | Cuando un libro se devuelve después del vencimiento, el sistema calcula la **multa = días de retraso × multa por día** (valor de la hoja Config). Para libros aún no devueltos muestra la multa acumulada a la fecha. | P004 (vence 2026-11-09, devuelto 2026-11-12) queda `DEVUELTO_CON_RETRASO`, 3 días, **$15**; P003 devuelto a tiempo queda con multa **$0**. | Debe |
| **RF4** | El sistema identifica los libros atrasados, los **cuenta por usuario** y, cuando un usuario llega a **3 libros atrasados**, **bloquea su cuenta** automáticamente y le avisa por correo. | U003, con 3 préstamos vencidos sin devolver (P006, P007, P008), queda `BLOQUEADO` con fecha y motivo; U005, con 2 atrasados, sigue `ACTIVO`. | Debe |
| **RF5** | El sistema **rechaza** los préstamos que se registran para un usuario bloqueado a partir de la fecha de su bloqueo y le avisa por correo. | P011 (U006, bloqueado desde 2026-11-01) y P020 (U003, bloqueado el mismo día) quedan `RECHAZADO`; los préstamos de U003 anteriores al bloqueo no cambian. | Debe |
| **RF6** | El sistema genera el **reporte mensual de los libros más solicitados** (hasta 10 lugares), lo guarda en la hoja «Reportes» y lo **envía por correo al responsable** con un CSV adjunto, el día 1 de cada mes. | Para noviembre 2026 el reporte pone en 1.er lugar a L001 y L004 con **3 préstamos** cada uno y en 3.º a L005 con 2; los préstamos con ERROR o RECHAZADO no se cuentan; el responsable recibe el correo con el CSV. | Debe |
| **RF7** | El sistema **valida cada registro** y, si trae errores (usuario o libro inexistente, fecha inválida, devolución antes del préstamo, fecha futura), lo marca como `ERROR` con la explicación, **sigue procesando los demás** y avisa una vez al responsable. | De los 24 préstamos de prueba, P012, P013, P014 y P015 quedan en `ERROR` con su motivo, los otros 20 se procesan normalmente y el responsable recibe un solo correo de incidencias. | Debe |
| **RF8** | **Cambio del cliente (revisión 2).** Cuando un usuario que fue bloqueado por atrasos ya devolvió sus libros atrasados, el sistema **lo desbloquea automáticamente**, le avisa por correo y lo informa al responsable. Los bloqueos que la biblioteca puso a mano (otro motivo) no se tocan y la multa queda registrada. | U003, bloqueado por P006, P007 y P008, registra la devolución de los tres: en la siguiente ejecución queda `ACTIVO`, recibe el correo «Tu cuenta… fue reactivada» y la Bitacora registra `DESBLOQUEO`; U006 (bloqueo manual) sigue `BLOQUEADO`. | Debe |

## Requisitos no funcionales

| ID | Requisito | Se cumple si… | Prioridad |
|---|---|---|---|
| **RNF1** | **Autonomía en la nube.** El proceso corre en los servidores de Google con disparadores (al editar la hoja Prestamos, diario a las 7:00 y mensual el día 1) sin que una persona ejecute pasos. | Con la computadora apagada, al día siguiente la hoja Bitacora tiene un renglón `EJECUCION` entre 7:00 y 8:00, y en «Activadores» de Apps Script aparecen los 3 disparadores. | Debe |
| **RNF2** | **Desempeño.** Una ejecución completa procesa al menos 500 préstamos en menos de 60 segundos (el límite de Apps Script es 6 minutos por ejecución). | Al pegar 500 préstamos ficticios, el registro de «Ejecuciones» de Apps Script muestra una duración menor a 60 s. | Debería |
| **RNF3** | **Seguridad y privacidad.** No hay contraseñas, tokens ni correos reales escritos en el código; las reglas y el correo del responsable se leen de la hoja Config; solo se usan datos ficticios; `.clasp.json` y `.clasprc.json` no se suben a GitHub. | Al buscar en `flujo/*.js` direcciones de correo (`grep -E "[a-z0-9.+]+@[a-z]+\."`) y las palabras «password» o «token» no aparece ningún dato fijo, y `.gitignore` incluye los archivos de clasp. | Debe |

## Supuestos y aclaraciones (para defender el alcance)

- **«Libro atrasado»** = préstamo cuya fecha de vencimiento ya pasó y que **no se ha devuelto**. Al devolverlo deja de contar como atrasado (queda `DEVUELTO_CON_RETRASO` con su multa).
- El **monto de la multa por día** no lo fija el caso: es un parámetro de la hoja Config (`MULTA_POR_DIA`, $5 en las pruebas). Se cambia sin tocar código.
- Los plazos se cuentan en **días naturales** (el caso no menciona días hábiles).
- El **desbloqueo** de un usuario lo decide el personal de la biblioteca cambiando su estado a `ACTIVO`; el caso solo pide bloquear. Si todavía tiene 3 atrasados, el sistema lo vuelve a bloquear.
- «Más solicitados» = préstamos válidos registrados en el mes (no se cuentan los rechazados ni los que tienen error).
