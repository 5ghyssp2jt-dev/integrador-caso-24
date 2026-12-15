/**
 * LibroAlDía · Caso 24 · Biblioteca municipal
 * Archivo: Reporte.js
 * Qué hace: pasos 11 y 12. Cuenta los préstamos del mes por libro, arma el
 * ranking de los más solicitados, lo guarda en la hoja «Reportes» y lo envía
 * al responsable con un CSV adjunto. El correo de cada mes se envía una sola vez,
 * aunque el reporte se vuelva a generar (la hoja sí se actualiza).
 */

/** Lo llama el disparador mensual (día 1): reporta el mes que acaba de terminar. */
function reporteMensualAutomatico() {
  procesarPrestamos(); // primero deja los estados al día
  const hoy = fechaHoy(leerConfig());
  const partes = hoy.split('-');
  let anio = +partes[0];
  let mes = +partes[1] - 1;
  if (mes === 0) { mes = 12; anio--; }
  return generarReporteMensual(anio, mes);
}

function generarReporteMensual(anio, mes) {
  const cfg = leerConfig();
  const periodo = anio + '-' + dosDigitos(mes);
  const libros = indexarPorId(leerTabla(HOJAS.LIBROS, COLUMNAS_LIBROS).filas, 'ID_Libro');
  const prestamos = leerTabla(HOJAS.PRESTAMOS, COLUMNAS_PRESTAMOS).filas;

  const ranking = calcularRanking(prestamos, libros, periodo);
  const total = ranking.reduce(function (s, r) { return s + r.prestamos; }, 0);
  const top = ranking.slice(0, LUGARES_REPORTE);

  guardarReporte(periodo, top);

  const lineas = top.map(function (r) {
    return r.lugar + '. ' + r.titulo + ' (' + r.idLibro + ', ' + r.categoria + ') — ' + r.prestamos + ' préstamo(s)';
  });
  const cuerpo = 'Reporte mensual de libros más solicitados · ' + periodo + '\n\n' +
    'Préstamos válidos del mes: ' + total + '\n\n' +
    (top.length ? lineas.join('\n') : 'No hubo préstamos en este periodo.') +
    '\n\nSe adjunta el reporte en CSV y también quedó guardado en la hoja «Reportes».\n— LibroAlDía';
  const csv = ['Lugar,ID_Libro,Titulo,Categoria,Prestamos'].concat(top.map(function (r) {
    return [r.lugar, r.idLibro, '"' + String(r.titulo).replace(/"/g, '""') + '"', r.categoria, r.prestamos].join(',');
  })).join('\n');
  const adjunto = Utilities.newBlob(csv, 'text/csv', 'reporte-mas-solicitados-' + periodo + '.csv');

  // Envío único por periodo: si la Bitacora ya registra el envío de este mes, solo se actualiza la hoja
  if (reporteYaEnviado(periodo)) {
    registrarBitacora([{ tipo: 'REPORTE_MENSUAL', detalle: periodo + ' · ' + top.length + ' libros · total ' + total +
      ' · hoja actualizada; el correo de este periodo ya se había enviado' }]);
    return { periodo: periodo, total: total, ranking: top, enviado: false, yaEnviado: true };
  }
  const envio = enviarCorreo(cfg.correoResponsable, 'Biblioteca · libros más solicitados ' + periodo, cuerpo, adjunto);
  registrarBitacora([{ tipo: 'REPORTE_MENSUAL', detalle: periodo + ' · ' + top.length + ' libros · total ' + total +
    (envio.ok ? ' · enviado a ' + cfg.correoResponsable : ' · NO enviado: ' + envio.error) }]);
  return { periodo: periodo, total: total, ranking: top, enviado: envio.ok };
}

/** ¿La Bitacora ya tiene un envío exitoso del reporte de este periodo? */
function reporteYaEnviado(periodo) {
  return obtenerHoja(HOJAS.BITACORA).getDataRange().getValues().slice(1).some(function (f) {
    const detalle = String(f[2] || '');
    return String(f[1]) === 'REPORTE_MENSUAL' && detalle.indexOf(periodo + ' ') === 0 &&
      detalle.indexOf(' · enviado a ') !== -1;
  });
}

/**
 * Cuenta préstamos válidos (no ERROR ni RECHAZADO) cuya fecha de préstamo cae en el periodo.
 * Orden: más préstamos primero; si empatan, por título. Empates comparten lugar (1, 2, 2, 4).
 */
function calcularRanking(prestamos, libros, periodo) {
  const conteo = {};
  prestamos.forEach(function (p) {
    if (filaVacia(p) || p.Estado === ESTADOS.ERROR || p.Estado === ESTADOS.RECHAZADO) return;
    const fecha = aFechaTexto(p.Fecha_Prestamo);
    if (!fecha || fecha.indexOf(periodo) !== 0) return;
    const id = normalizarId(p.ID_Libro);
    if (!libros[id]) return;
    conteo[id] = (conteo[id] || 0) + 1;
  });
  const lista = Object.keys(conteo).map(function (id) {
    return { idLibro: libros[id].ID_Libro, titulo: libros[id].Titulo,
      categoria: normalizarCategoria(libros[id].Categoria).categoria, prestamos: conteo[id] };
  });
  lista.sort(function (a, b) {
    return b.prestamos - a.prestamos || String(a.titulo).localeCompare(String(b.titulo), 'es');
  });
  lista.forEach(function (r, i) {
    r.lugar = (i > 0 && r.prestamos === lista[i - 1].prestamos) ? lista[i - 1].lugar : i + 1;
  });
  return lista;
}

/** Reemplaza en la hoja Reportes las filas del mismo periodo (no se duplican si se corre dos veces). */
function guardarReporte(periodo, top) {
  const hoja = obtenerHoja(HOJAS.REPORTES);
  const valores = hoja.getDataRange().getValues();
  const encabezado = ['Periodo', 'Lugar', 'ID_Libro', 'Titulo', 'Categoria', 'Prestamos', 'Generado'];
  const conservar = valores.slice(1).filter(function (f) {
    return f[0] !== '' && aPeriodoTexto(f[0]) !== periodo;
  });
  const generado = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  const nuevas = top.map(function (r) {
    return ["'" + periodo, r.lugar, r.idLibro, r.titulo, r.categoria, r.prestamos, generado];
  });
  const todas = [encabezado].concat(conservar, nuevas);
  hoja.clearContents();
  hoja.getRange(1, 1, todas.length, encabezado.length).setValues(todas);
}

function aPeriodoTexto(valor) {
  if (Object.prototype.toString.call(valor) === '[object Date]') {
    return Utilities.formatDate(valor, Session.getScriptTimeZone(), 'yyyy-MM');
  }
  return String(valor).replace(/^'/, '').trim();
}
