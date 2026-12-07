/**
 * LibroAlDía · Caso 24 · Biblioteca municipal
 * Archivo: Disparadores.js
 * Qué hace: paso 1 del flujo. Crea los disparadores que hacen que todo corra
 * solo en los servidores de Google, sin que nadie presione un botón.
 *
 *  - Por registro: al capturar o pegar un préstamo/devolución en la hoja Prestamos.
 *  - Por horario: todos los días entre 7:00 y 8:00 (recordatorios, atrasos y bloqueos).
 *  - Por horario: el día 1 de cada mes entre 8:00 y 9:00 (reporte del mes anterior).
 */

/** Se ejecuta UNA sola vez al instalar el proyecto (es configuración, no operación). */
function instalarDisparadores() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('procesarPrestamos').timeBased().everyDays(1).atHour(7).create();
  ScriptApp.newTrigger('reporteMensualAutomatico').timeBased().onMonthDay(1).atHour(8).create();
  ScriptApp.newTrigger('alEditarPrestamos').forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet()).onEdit().create();
  Logger.log('Disparadores instalados: ' + ScriptApp.getProjectTriggers().length);
}

/** Disparador por registro: solo reacciona a cambios en los datos de la hoja Prestamos. */
function alEditarPrestamos(e) {
  if (!e || !e.range) return;
  if (e.range.getSheet().getName() !== HOJAS.PRESTAMOS) return;
  if (e.range.getLastRow() < 2) return; // se editó solo el encabezado
  procesarPrestamos();
}

/**
 * Para la demostración y la prueba con datos del docente: programa una ejecución
 * completa (procesamiento + reporte del mes en curso) dentro de 1 minuto.
 * Después de correrlo nadie toca nada: el disparador hace el resto.
 */
function programarDemo() {
  ScriptApp.newTrigger('ejecutarDemo').timeBased().after(60 * 1000).create();
  Logger.log('Demo programada: se ejecutará sola en aproximadamente 1 minuto.');
}

function ejecutarDemo() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'ejecutarDemo') ScriptApp.deleteTrigger(t);
  });
  procesarPrestamos();
  const partes = fechaHoy(leerConfig()).split('-');
  generarReporteMensual(+partes[0], +partes[1]);
}
