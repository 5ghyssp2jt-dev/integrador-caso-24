# Misión 7 · Calidad

## 1. Indicadores antes y después

**Cómo se mide:** una persona hace a mano el proceso con **5 préstamos** de `datos-prueba/` (P001, P004, P006, P007, P008: calcular vencimiento, decidir si toca recordatorio, calcular multa, contar atrasados de U003 y decidir el bloqueo) y otra cronometra con el celular. Después se cronometra el proceso automatizado desde que se pegan las mismas 5 filas hasta que la hoja muestra los resultados. Los errores se cuentan comparando contra la tabla de pruebas de abajo.

> Llenar con lo que **realmente** se midió. Los valores entre paréntesis son solo la referencia de la Misión 2.

| Indicador | Antes (a mano) | Después (automatizado) | Cómo se midió |
|---|---|---|---|
| **I1. Tiempo por operación** (tiempo por préstamo procesado) | ___ min (referencia ≈ 2 a 4 min) | **0.22 s** (5.234 s para 24 préstamos, ejecución del 7 dic 2026) | Cronómetro del celular a mano; duración registrada en *Apps Script → Ejecuciones* |
| **I2. Errores** (resultados distintos al esperado en 5 préstamos: vencimiento, multa o bloqueo) | ___ de 5 | **0 de 5** | Comparar contra la columna «Esperado» de la tabla de pruebas |
| **I3. Propio del caso: recordatorios enviados a tiempo** (préstamos que vencen mañana que recibieron aviso el día anterior) | ___ % (hoy depende de que alguien revise el cuaderno) | **100 %** (2 de 2 préstamos que vencían al día siguiente) | Préstamos `POR_VENCER` vs. columna `Recordatorio_Enviado` y bandeja de Gmail |

## 2. Proceso manual contra automatizado

| Aspecto | Manual | Con LibroAlDía |
|---|---|---|
| Fecha de vencimiento | Se calcula con calendario; error común con libros de consulta | Automática: 1 o 7 días según categoría |
| Recordatorio | Llamada o mensaje si alguien se acuerda | Correo automático un día antes, una sola vez |
| Multa | Calculadora; se olvidan días o se cobra distinto | Días de retraso × tarifa de Config, igual para todos |
| Bloqueo | Revisión ocasional; se presta a quien debe libros | Bloqueo inmediato al tercer atraso y rechazo de nuevos préstamos |
| Datos con errores | Pasan desapercibidos | Se marcan `ERROR` con su motivo y se avisa al responsable |
| Reporte mensual | ~4 horas contando a mano | Llega solo el día 1 con CSV |
| Evidencia | Cuaderno | Hoja Bitacora con fecha y hora de cada acción |

## 3. Pruebas de los requisitos

Datos: `datos-prueba/` con `FECHA_SIMULADA = 2026-11-20` y `MULTA_POR_DIA = 5`. La columna «Obtenido» es el resultado de la **ejecución real en Apps Script del 7 de diciembre de 2026** (hoja *Biblioteca Municipal – LibroAlDía*). Las pruebas marcadas con † (T17, T21 a T25) se corrieron en la simulación local del código, porque modifican datos o configuración.

| Prueba | Requisito | Datos de entrada | Esperado | Obtenido | Pasa |
|---|---|---|---|---|---|
| T1 | RF1 | P002: L001 (CONSULTA), 2026-11-20 | Vence 2026-11-21 | 2026-11-21, `POR_VENCER` | ✅ |
| T2 | RF1 | P001: L004 (GENERAL), 2026-11-14 | Vence 2026-11-21 | 2026-11-21 | ✅ |
| T3 | RF1 | P005: L002 «Consulta», P008: L003 «de consulta» | 1 día de plazo | Vencen 11-11 y 11-18 (1 día) | ✅ |
| T4 | RF1 | P016: L012 sin categoría | 7 días + observación | Vence 2026-11-23, «Libro sin categoría…» | ✅ |
| T5 | RF2 | P001 y P002 vencen el 21; hoy 20 | 2 recordatorios | 2 correos, `Recordatorio_Enviado = 2026-11-20` | ✅ |
| T6 | RF2 | Ejecutar el flujo una segunda vez | 0 correos nuevos | 0 correos nuevos | ✅ |
| T7 | RF3 | P004: vence 11-09, devuelto 11-12 | 3 días, $15 | `DEVUELTO_CON_RETRASO`, 3, $15 | ✅ |
| T8 | RF3 | P003: vence 11-08, devuelto 11-08 | $0 | `DEVUELTO`, $0 | ✅ |
| T9 | RF3 | P006 sin devolver, vence 11-12 | Atrasado 8 días, $40 acumulado | `ATRASADO`, 8, $40 | ✅ |
| T10 | RF4 | U003 con P006, P007, P008 atrasados | `BLOQUEADO` y aviso | `BLOQUEADO`, 2026-11-20, «3 libros atrasados: P006, P007, P008» | ✅ |
| T11 | RF4 | U005 con 2 atrasados (límite) | Sigue `ACTIVO` | `ACTIVO` | ✅ |
| T12 | RF5 | P011: U006 bloqueado desde 11-01 | `RECHAZADO` + aviso | `RECHAZADO`, «Usuario bloqueado desde 2026-11-01» | ✅ |
| T13 | RF5 | P020: U003 pide libro el mismo día de su bloqueo | `RECHAZADO` | `RECHAZADO`; P006–P008 sin cambio | ✅ |
| T14 | RF6 | Reporte noviembre 2026 | 1.º L001 y L004 (3), 3.º L005 (2); sin ERROR ni RECHAZADO | Igual; total 16 préstamos válidos; correo con CSV | ✅ |
| T15 | RF6 | Generar el reporte de noviembre dos veces | No se duplican filas en Reportes | Las filas de 2026-11 se reemplazan | ✅ |
| T16 | RF7 | P012 (U099), P013 (L999), P014 (32/11/2026), P015 (devolución antes) | 4 `ERROR` con motivo; los otros 20 se procesan; 1 correo al responsable | Igual | ✅ |
| T17 † | RF7 | Correo de usuario sin «@» | El flujo no se detiene; observación en la fila | «Recordatorio no enviado: Correo vacío o inválido» | ✅ |
| T18 | RNF1 | Computadora apagada, día siguiente | Renglón `EJECUCION` en Bitacora entre 7:00 y 8:00 | `procesarPrestamos` corrió sola el 8 dic 2026 a las 7:29 a.m. (tipo «Basada en el tiempo», 3.748 s, Completada) | ✅ |
| T19 | RNF2 | 500 préstamos ficticios | Ejecución < 60 s | **13.266 s** para 524 préstamos (500 ficticios + los 24 de prueba), ejecución del 8 dic 2026, 9:32 a.m. | ✅ |
| T20 | RNF3 | Buscar correos, «password», «token» en `flujo/*.js` | Ningún dato fijo | Ninguno | ✅ |
| T21 † | RF1 | Préstamo de consulta el 2026-12-31 | Vence 2027-01-01 (cambio de año) | 2027-01-01 | ✅ |
| T22 † | — | `DIAS_CONSULTA = "uno"` en Config | El flujo se detiene con mensaje claro | «Config: «DIAS_CONSULTA» debe ser un número…» | ✅ |
| T23 † | RF7 | P001 registrado dos veces | El 1.º se procesa; el 2.º `ERROR` | 2.º `ERROR`, «ID_Prestamo duplicado («P001» ya está registrado)» | ✅ |
| T24 † | RF7 | Devolución 2026-11-25 con hoy = 2026-11-20 | `ERROR` | `ERROR`, «La fecha de devolución es posterior a hoy» | ✅ |
| T25 † | RF5 | Rechazo a un usuario cuyo correo falla | `RECHAZADO` sin marcar `Aviso_Enviado`; se reintenta | `Aviso_Enviado` vacío, «Aviso de rechazo no enviado: …»; en la 2.ª ejecución lo vuelve a intentar | ✅ |

## 4. Revisión de código

**Revisor:** Diego Rosas (Juan Diego Rosas Vázquez), de otro equipo, el 9 de diciembre de 2026. Su reporte se publicó en el grupo de la materia: *Reporte de revisión LibroAlDía*. **Dictamen: APROBADO CON OBSERVACIONES.** Confirmó la tabla de abajo y encontró 2 observaciones, que ya se corrigieron en Apps Script y en GitHub.

| Revisión | Sí / No | Dónde (archivo y línea) | Commit de la corrección |
|---|---|---|---|
| Hay lógica repetida en dos o más lugares | No — un solo `enviarCorreo`, una sola `evaluarPrestamo`, fechas en `Utilidades.js` | — | — |
| Hay archivos o código que no se usan | No — cada función se llama desde un disparador o desde otra función | — | — |
| Las versiones del archivo coinciden con la ficha del stack | Sí coinciden — `appsscript.json`: V8, America/Mexico_City | `flujo/appsscript.json` | — |
| Hay páginas web, HTML o archivos de interfaz que el proyecto no pide | No | — | — |
| Hay contraseñas o datos fijos escritos dentro del código | No — el correo del responsable y las reglas están en Config | — | — |
| **Observación 01.** Faltaba validar ID de préstamo duplicado y fecha de devolución posterior a hoy | Sí → corregido: el ID repetido y la devolución futura quedan como `ERROR` con su motivo | `flujo/Procesamiento.js`, `ejecutarProcesamiento` (evaluación) y `evaluarPrestamo` (validaciones) | [`5f4f4c8`](https://github.com/5ghyssp2jt-dev/integrador-caso-24/commit/5f4f4c83dc63a51d37696be349f8df92e06f83d1) |
| **Observación 02.** El aviso de rechazo se marcaba como enviado aunque el correo fallara | Sí → corregido: `Aviso_Enviado` solo se llena si el correo salió; si falla queda la observación, un `ERROR_CORREO` en Bitacora y se reintenta en la siguiente ejecución | `flujo/Procesamiento.js`, bloque `RECHAZADO` | [`5f4f4c8`](https://github.com/5ghyssp2jt-dev/integrador-caso-24/commit/5f4f4c83dc63a51d37696be349f8df92e06f83d1) |

La observación «Interfaz y experiencia de usuario: mejorable» no se cambió a propósito: el proyecto **no pide** páginas ni interfaces (ver la fila de HTML de arriba). La biblioteca trabaja directo en Google Sheets y recibe correos.
| *(Hallazgos del revisor)* | ___ | ___ | ___ |

## 5. Evidencias que se presentan

- Capturas de la hoja `Prestamos` antes y después de ejecutar.
- Captura de ⏰ *Activadores* con los 3 disparadores.
- Captura de *Ejecuciones* (duración y que fueron disparadas por «Reloj» y «Editar»).
- Correos recibidos: recordatorio, bloqueo, rechazo, incidencias y reporte mensual con CSV.
- Hoja `Bitacora` con las ejecuciones automáticas de días distintos.
- Historial de commits de cada integrante y tablero de GitHub Projects con los 3 sprints.
- Video de 2 minutos (liga en el README).
