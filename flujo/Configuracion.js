/**
 * LibroAlDía · Caso 24 · Biblioteca municipal
 * Archivo: Configuracion.js
 * Qué hace: define los nombres de las hojas y los estados, y lee la hoja «Config».
 * Las reglas del negocio (días de préstamo, multa, límite de atrasos) NO están
 * escritas en el código: se leen de la hoja Config para que el cliente pueda
 * cambiarlas sin programar.
 */

const HOJAS = {
  CONFIG: 'Config',
  LIBROS: 'Libros',
  USUARIOS: 'Usuarios',
  PRESTAMOS: 'Prestamos',
  REPORTES: 'Reportes',
  BITACORA: 'Bitacora'
};

const ESTADOS = {
  ACTIVO: 'ACTIVO',                             // prestado y aún con tiempo
  POR_VENCER: 'POR_VENCER',                     // vence mañana: toca recordatorio
  ATRASADO: 'ATRASADO',                         // venció y no se ha devuelto
  DEVUELTO: 'DEVUELTO',                         // devuelto a tiempo
  DEVUELTO_CON_RETRASO: 'DEVUELTO_CON_RETRASO', // devuelto tarde: lleva multa
  RECHAZADO: 'RECHAZADO',                       // lo pidió un usuario bloqueado
  ERROR: 'ERROR'                                // el registro trae datos incorrectos
};

const CATEGORIA_CONSULTA = 'CONSULTA';
const CATEGORIA_GENERAL = 'GENERAL';
const USUARIO_BLOQUEADO = 'BLOQUEADO';
const USUARIO_ACTIVO = 'ACTIVO';
const LUGARES_REPORTE = 10; // cuántos libros aparecen en el reporte mensual

/** Lee la hoja Config (columnas Clave | Valor) y valida cada valor. */
function leerConfig() {
  const valores = obtenerHoja(HOJAS.CONFIG).getDataRange().getValues();
  const crudo = {};
  valores.slice(1).forEach(function (fila) {
    const clave = String(fila[0]).trim();
    if (clave) crudo[clave] = fila[1];
  });

  // minimo = 1 para plazos y límite (un 0 dejaría sin sentido la regla del caso); 0 solo para la multa
  function numero(clave, minimo, entero) {
    const n = Number(crudo[clave]);
    if (crudo[clave] === '' || crudo[clave] === undefined || !isFinite(n) || n < minimo ||
        (entero && Math.floor(n) !== n)) {
      throw new Error('Config: «' + clave + '» debe ser un número ' + (entero ? 'entero ' : '') +
        'mayor o igual a ' + minimo);
    }
    return n;
  }

  const correo = String(crudo.CORREO_RESPONSABLE || '').trim();
  if (correo.indexOf('@') < 1) throw new Error('Config: falta un CORREO_RESPONSABLE válido');

  let fechaSimulada = '';
  if (crudo.FECHA_SIMULADA !== undefined && crudo.FECHA_SIMULADA !== '') {
    fechaSimulada = aFechaTexto(crudo.FECHA_SIMULADA);
    if (!fechaSimulada) throw new Error('Config: FECHA_SIMULADA no es una fecha válida');
  }

  return {
    diasConsulta: numero('DIAS_CONSULTA', 1, true),   // regla del caso: 1
    diasGeneral: numero('DIAS_GENERAL', 1, true),     // regla del caso: 7
    multaPorDia: numero('MULTA_POR_DIA', 0, false),
    limiteAtrasos: numero('LIMITE_ATRASOS', 1, true), // regla del caso: 3
    correoResponsable: correo,
    fechaSimulada: fechaSimulada
  };
}

/** Fecha de «hoy» como texto aaaa-mm-dd. Si hay FECHA_SIMULADA (solo para pruebas), usa esa. */
function fechaHoy(cfg) {
  if (cfg.fechaSimulada) return cfg.fechaSimulada;
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}
