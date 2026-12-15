# Evidencias · Caso 24 Biblioteca municipal

Capturas de la ejecución real en Apps Script del **7 de diciembre de 2026** (prueba con `FECHA_SIMULADA` = 2026-11-20).

| # | Captura | Qué demuestra | Pruebas |
|---|---|---|---|
| 1 | [Préstamos](01-prestamos.png) | Fecha de vencimiento automática (1 día consulta / 7 días general), estados POR_VENCER, ATRASADO, DEVUELTO_CON_RETRASO, RECHAZADO y ERROR, días de retraso y multa ($5 por día) | RF1, RF2, RF3, RF4 |
| 2 | [Usuarios](02-usuarios.png) | U003 bloqueado automáticamente por 3 libros atrasados (P006, P007, P008) | RF5 |
| 3 | [Reportes](03-reportes.png) | Ranking de libros más solicitados de 2026-11 (empates comparten lugar) | RF6 |
| 4 | [Bitácora](04-bitacora.png) | Registro de cada acción: recordatorios, bloqueo, rechazos, errores de datos, ejecuciones y reporte | RF7 |
| 5 | [Correos](05-correos.png) | Correos enviados solos: recordatorios, aviso de bloqueo, préstamos rechazados, resumen de incidencias y reporte mensual | RF3, RF5, RF6 |
| 6 | [Ejecuciones](06-ejecuciones.png) | `procesarPrestamos` completado en 5.234 s (24 préstamos → 0.22 s por préstamo, indicador I1) | RNF1 |
| 7 | [Activadores](07-activadores.png) | Los 3 disparadores instalados: diario, al editar y mensual | Misión 6 |
| 8 | [Ejecuciones automáticas](08-ejecuciones-automaticas.png) | `procesarPrestamos` corrió solo todos los días del 8 al 14 de diciembre de 2026 (tipo «Basada en el tiempo», Completada), sin que nadie abriera Apps Script | RNF1, T18, T30 |

> En la captura de correos solo se dejaron los mensajes del sistema. En las capturas de Usuarios y Bitácora se taparon los correos de prueba (observación del docente del 11 de diciembre).
