/**
 * LibroAlDía · Caso 24 · Biblioteca municipal
 * Archivo: Utilidades.js
 * Qué hace: funciones pequeñas que usan los demás archivos (hojas, fechas,
 * textos, correo y bitácora). Cada lógica vive en un solo lugar.
 */

// ---------- Hojas de cálculo ----------

function obtenerHoja(nombre) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!hoja) throw new Error('No existe la hoja «' + nombre + '»');
  return hoja;
}

/**
 * Lee una hoja completa y la convierte en objetos usando los encabezados.
 * Así el código usa nombres de columna (p.ID_Usuario) y no números de columna.
 */
function leerTabla(nombreHoja, columnasObligatorias) {
  const hoja = obtenerHoja(nombreHoja);
  const valores = hoja.getDataRange().getValues();
  const encabezados = valores[0].map(function (e) { return String(e).trim(); });
  (columnasObligatorias || []).forEach(function (col) {
    if (encabezados.indexOf(col) === -1) {
      throw new Error('A la hoja «' + nombreHoja + '» le falta la columna «' + col + '»');
    }
  });
  const filas = valores.slice(1).map(function (arreglo) {
    const obj = {};
    encabezados.forEach(function (enc, i) { if (enc) obj[enc] = arreglo[i]; });
    return obj;
  });
  return { hoja: hoja, encabezados: encabezados, filas: filas };
}

/** Escribe de vuelta solo las columnas indicadas (no toca lo que capturó la persona). */
function escribirColumnas(tabla, columnas) {
  if (tabla.filas.length === 0) return;
  columnas.forEach(function (col) {
    const numCol = tabla.encabezados.indexOf(col) + 1;
    if (numCol === 0) throw new Error('No existe la columna «' + col + '»');
    const datos = tabla.filas.map(function (f) {
      return [f[col] === undefined || f[col] === null ? '' : f[col]];
    });
    tabla.hoja.getRange(2, numCol, datos.length, 1).setValues(datos);
  });
}

/** Crea un diccionario {id: fila} para buscar rápido un libro o un usuario. */
function indexarPorId(filas, columnaId) {
  const indice = {};
  filas.forEach(function (f) {
    const id = normalizarId(f[columnaId]);
    if (id) indice[id] = f;
  });
  return indice;
}

// ---------- Textos ----------

/** Quita espacios, acentos y pasa a mayúsculas: « consulta » → «CONSULTA». */
function normalizarTexto(valor) {
  return String(valor === undefined || valor === null ? '' : valor)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .trim().toUpperCase();
}

function normalizarId(valor) {
  return normalizarTexto(valor).replace(/\s+/g, '');
}

/**
 * Regla del caso: los libros de CONSULTA se prestan 1 día y TODOS los demás 7.
 * Acepta variantes de escritura («Consulta», «de consulta», «CONSULTA »).
 */
function normalizarCategoria(valor) {
  const texto = normalizarTexto(valor);
  if (texto.indexOf('CONSULTA') !== -1) return { categoria: CATEGORIA_CONSULTA, observacion: '' };
  if (texto === '') {
    return { categoria: CATEGORIA_GENERAL, observacion: 'Libro sin categoría: se aplicó el plazo general' };
  }
  return { categoria: CATEGORIA_GENERAL, observacion: '' };
}

// ---------- Fechas ----------
// Todas las fechas se manejan como texto aaaa-mm-dd y se convierten a «número de día»
// para restar o sumar sin problemas de horas ni de horario de verano.

/**
 * Convierte lo que venga en la celda a 'aaaa-mm-dd'.
 * Devuelve '' si la celda está vacía y null si la fecha no es válida (p. ej. 32/11/2026).
 * Acepta: objeto Date de Sheets, '2026-11-20' y '20/11/2026'.
 */
function aFechaTexto(valor) {
  if (valor === '' || valor === null || valor === undefined) return '';
  if (Object.prototype.toString.call(valor) === '[object Date]') {
    if (isNaN(valor.getTime())) return null;
    return Utilities.formatDate(valor, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  const texto = String(valor).trim();
  if (texto === '') return '';
  let a, m, d, partes;
  if ((partes = texto.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) {
    a = +partes[1]; m = +partes[2]; d = +partes[3];
  } else if ((partes = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) {
    d = +partes[1]; m = +partes[2]; a = +partes[3];
  } else {
    return null;
  }
  const prueba = new Date(Date.UTC(a, m - 1, d));
  if (prueba.getUTCFullYear() !== a || prueba.getUTCMonth() !== m - 1 || prueba.getUTCDate() !== d) {
    return null; // por ejemplo 31 de noviembre
  }
  return a + '-' + dosDigitos(m) + '-' + dosDigitos(d);
}

function dosDigitos(n) { return (n < 10 ? '0' : '') + n; }

function aNumeroDia(fechaTexto) {
  const p = fechaTexto.split('-');
  return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
}

function sumarDias(fechaTexto, dias) {
  const f = new Date((aNumeroDia(fechaTexto) + dias) * 86400000);
  return f.getUTCFullYear() + '-' + dosDigitos(f.getUTCMonth() + 1) + '-' + dosDigitos(f.getUTCDate());
}

/** Días que van de «desde» a «hasta» (positivo si «hasta» es después). */
function diasEntre(desde, hasta) {
  return aNumeroDia(hasta) - aNumeroDia(desde);
}

// ---------- Correo y bitácora ----------

/** Única función que envía correos. Si falla, no detiene el flujo: devuelve el error. */
function enviarCorreo(para, asunto, cuerpo, adjunto) {
  const destino = String(para || '').trim();
  if (destino.indexOf('@') < 1) return { ok: false, error: 'Correo vacío o inválido' };
  try {
    const opciones = { to: destino, subject: asunto, body: cuerpo, name: 'Biblioteca Municipal (LibroAlDía)' };
    if (adjunto) opciones.attachments = [adjunto];
    MailApp.sendEmail(opciones);
    return { ok: true, error: '' };
  } catch (e) {
    return { ok: false, error: 'No se pudo enviar: ' + e.message };
  }
}

/** Agrega renglones a la hoja Bitacora en una sola escritura. */
function registrarBitacora(eventos) {
  if (!eventos.length) return;
  const hoja = obtenerHoja(HOJAS.BITACORA);
  const ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
  const filas = eventos.map(function (ev) { return [ahora, ev.tipo, ev.detalle]; });
  hoja.getRange(hoja.getLastRow() + 1, 1, filas.length, 3).setValues(filas);
}
