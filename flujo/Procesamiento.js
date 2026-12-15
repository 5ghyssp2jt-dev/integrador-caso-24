/**
 * LibroAlDía · Caso 24 · Biblioteca municipal
 * Archivo: Procesamiento.js
 * Qué hace: pasos 2 a 10 del flujo. Lee los préstamos, identifica la categoría,
 * calcula vencimiento, detecta los que vencen mañana y manda el recordatorio,
 * detecta atrasos, calcula multas, cuenta atrasados por usuario y bloquea.
 * Cambio del cliente (RF8): desbloquea solo al usuario que ya devolvió sus libros atrasados.
 * Se puede ejecutar muchas veces: nunca duplica recordatorios ni bloqueos.
 */

const COLUMNAS_PRESTAMOS = ['ID_Prestamo', 'ID_Usuario', 'ID_Libro', 'Fecha_Prestamo', 'Fecha_Devolucion',
  'Categoria', 'Fecha_Vencimiento', 'Estado', 'Dias_Retraso', 'Multa',
  'Recordatorio_Enviado', 'Aviso_Enviado', 'Observaciones'];
const COLUMNAS_CALCULADAS = ['Categoria', 'Fecha_Vencimiento', 'Estado', 'Dias_Retraso', 'Multa',
  'Recordatorio_Enviado', 'Aviso_Enviado', 'Observaciones'];
const COLUMNAS_USUARIOS = ['ID_Usuario', 'Nombre', 'Correo', 'Estado', 'Fecha_Bloqueo', 'Motivo_Bloqueo'];
const COLUMNAS_LIBROS = ['ID_Libro', 'Titulo', 'Autor', 'Categoria'];

/** Punto de entrada de los disparadores. El candado evita dos ejecuciones al mismo tiempo. */
function procesarPrestamos() {
  const candado = LockService.getScriptLock();
  if (!candado.tryLock(30000)) {
    Logger.log('Otra ejecución sigue en curso; esta se omite.');
    return null;
  }
  try {
    const resumen = ejecutarProcesamiento();
    Logger.log(JSON.stringify(resumen));
    return resumen;
  } finally {
    candado.releaseLock();
  }
}

function ejecutarProcesamiento() {
  const cfg = leerConfig();
  const hoy = fechaHoy(cfg);

  // Paso 2. Lectura de registros
  const libros = indexarPorId(leerTabla(HOJAS.LIBROS, COLUMNAS_LIBROS).filas, 'ID_Libro');
  const tablaUsuarios = leerTabla(HOJAS.USUARIOS, COLUMNAS_USUARIOS);
  const usuarios = indexarPorId(tablaUsuarios.filas, 'ID_Usuario');
  const tablaPrestamos = leerTabla(HOJAS.PRESTAMOS, COLUMNAS_PRESTAMOS);

  const resumen = { fecha: hoy, procesados: 0, porVencer: 0, recordatorios: 0, atrasados: 0,
    multaAtrasos: 0, bloqueados: [], desbloqueados: [], rechazados: 0, errores: 0 };
  const eventos = [];

  // Pasos 3, 4, 5, 7 y 8: evaluar cada préstamo (un ID repetido se marca como error)
  const idsVistos = {};
  tablaPrestamos.filas.forEach(function (p) {
    if (filaVacia(p)) { limpiarCalculados(p); return; }
    const id = normalizarId(p.ID_Prestamo);
    if (id && idsVistos[id]) {
      Object.assign(p, { Categoria: '', Fecha_Vencimiento: '', Estado: ESTADOS.ERROR, Dias_Retraso: '', Multa: '',
        Observaciones: 'ID_Prestamo duplicado («' + p.ID_Prestamo + '» ya está registrado)' });
      return;
    }
    if (id) idsVistos[id] = true;
    Object.assign(p, evaluarPrestamo(p, libros, usuarios, hoy, cfg));
  });

  // Pasos 9 y 10: contar atrasados por usuario y bloquear al llegar al límite
  const atrasadosPorUsuario = contarAtrasadosPorUsuario(tablaPrestamos.filas);
  Object.keys(atrasadosPorUsuario).forEach(function (id) {
    const lista = atrasadosPorUsuario[id];
    const usuario = usuarios[id];
    if (lista.length >= cfg.limiteAtrasos && normalizarTexto(usuario.Estado) !== USUARIO_BLOQUEADO) {
      usuario.Estado = USUARIO_BLOQUEADO;
      usuario.Fecha_Bloqueo = hoy;
      usuario.Motivo_Bloqueo = lista.length + ' libros atrasados: ' + lista.join(', ');
      resumen.bloqueados.push(id);
      const aviso = enviarCorreo(usuario.Correo, 'Tu cuenta de la Biblioteca Municipal fue bloqueada',
        textoBloqueo(usuario, lista, tablaPrestamos.filas, libros));
      eventos.push({ tipo: 'BLOQUEO', detalle: id + ' · ' + usuario.Motivo_Bloqueo +
        (aviso.ok ? '' : ' · aviso al usuario no enviado: ' + aviso.error) });
    }
  });

  // Cambio del cliente (RF8): quien fue bloqueado por atrasos y ya devolvió esos libros se
  // desbloquea solo. Un bloqueo puesto a mano por la biblioteca (otro motivo) no se toca.
  tablaUsuarios.filas.forEach(function (usuario) {
    const id = normalizarId(usuario.ID_Usuario);
    if (!id || normalizarTexto(usuario.Estado) !== USUARIO_BLOQUEADO) return;
    if (!esBloqueoPorAtrasos(usuario.Motivo_Bloqueo) || atrasadosPorUsuario[id]) return;
    usuario.Estado = USUARIO_ACTIVO;
    usuario.Fecha_Bloqueo = '';
    usuario.Motivo_Bloqueo = 'Desbloqueado el ' + hoy + ': devolvió sus libros atrasados';
    resumen.desbloqueados.push(id);
    const aviso = enviarCorreo(usuario.Correo, 'Tu cuenta de la Biblioteca Municipal fue reactivada',
      textoDesbloqueo(usuario));
    eventos.push({ tipo: 'DESBLOQUEO', detalle: id + ' · ya no tiene libros atrasados' +
      (aviso.ok ? '' : ' · aviso al usuario no enviado: ' + aviso.error) });
  });

  // Un usuario recién bloqueado no puede quedarse con préstamos registrados desde hoy,
  // y uno recién desbloqueado ya puede recibir los que aún no se le habían rechazado
  const cambiaron = resumen.bloqueados.concat(resumen.desbloqueados);
  if (cambiaron.length) {
    tablaPrestamos.filas.forEach(function (p) {
      if (!filaVacia(p) && p.Estado !== ESTADOS.ERROR &&
          cambiaron.indexOf(normalizarId(p.ID_Usuario)) !== -1) {
        Object.assign(p, evaluarPrestamo(p, libros, usuarios, hoy, cfg));
      }
    });
  }

  // Paso 6 y avisos: recordatorios, rechazos y errores (cada aviso se manda una sola vez)
  const incidencias = { rechazos: [], errores: [] };
  tablaPrestamos.filas.forEach(function (p) {
    if (filaVacia(p)) return;
    resumen.procesados++;
    const usuario = usuarios[normalizarId(p.ID_Usuario)];
    const libro = libros[normalizarId(p.ID_Libro)];

    if (p.Estado === ESTADOS.POR_VENCER) {
      resumen.porVencer++;
      if (!p.Recordatorio_Enviado) {
        const r = enviarCorreo(usuario.Correo, 'Recordatorio: tu libro vence mañana', textoRecordatorio(usuario, libro, p));
        if (r.ok) {
          p.Recordatorio_Enviado = hoy;
          resumen.recordatorios++;
          eventos.push({ tipo: 'RECORDATORIO', detalle: p.ID_Prestamo + ' → ' + usuario.Correo });
        } else {
          p.Observaciones = unir(p.Observaciones, 'Recordatorio no enviado: ' + r.error);
          eventos.push({ tipo: 'ERROR_CORREO', detalle: p.ID_Prestamo + ' · ' + r.error });
        }
      }
    }
    if (p.Estado === ESTADOS.ATRASADO) {
      resumen.atrasados++;
      resumen.multaAtrasos += Number(p.Multa) || 0;
    }

    const marca = p.Estado + ' ' + hoy;
    const yaAvisado = String(p.Aviso_Enviado || '').indexOf(p.Estado + ' ') === 0;
    if (p.Estado === ESTADOS.RECHAZADO) {
      resumen.rechazados++;
      if (!yaAvisado) {
        const r = enviarCorreo(usuario.Correo, 'Préstamo no autorizado: cuenta bloqueada', textoRechazo(usuario, libro, p));
        incidencias.rechazos.push(p.ID_Prestamo + ' (' + p.ID_Usuario + ')');
        if (r.ok) {
          p.Aviso_Enviado = marca; // solo se marca como avisado si el correo sí salió
          eventos.push({ tipo: 'RECHAZO', detalle: p.ID_Prestamo + ' · usuario bloqueado ' + p.ID_Usuario });
        } else {
          p.Observaciones = unir(p.Observaciones, 'Aviso de rechazo no enviado: ' + r.error);
          eventos.push({ tipo: 'ERROR_CORREO', detalle: p.ID_Prestamo + ' · ' + r.error });
        }
      }
    }
    if (p.Estado === ESTADOS.ERROR) {
      resumen.errores++;
      if (!yaAvisado) {
        p.Aviso_Enviado = marca;
        incidencias.errores.push((p.ID_Prestamo || '(sin ID)') + ': ' + p.Observaciones);
        eventos.push({ tipo: 'ERROR_DATOS', detalle: (p.ID_Prestamo || '(sin ID)') + ' · ' + p.Observaciones });
      }
    }
  });

  // Aviso al responsable solo cuando hay algo nuevo que atender
  if (resumen.bloqueados.length || resumen.desbloqueados.length ||
      incidencias.rechazos.length || incidencias.errores.length) {
    enviarCorreo(cfg.correoResponsable, 'Biblioteca · incidencias del ' + hoy,
      textoIncidencias(hoy, resumen, usuarios, incidencias));
  }

  // Guardar resultados (solo columnas calculadas y estado de usuarios)
  escribirColumnas(tablaPrestamos, COLUMNAS_CALCULADAS);
  escribirColumnas(tablaUsuarios, ['Estado', 'Fecha_Bloqueo', 'Motivo_Bloqueo']);
  eventos.push({ tipo: 'EJECUCION', detalle: JSON.stringify(resumen) });
  registrarBitacora(eventos);
  return resumen;
}

/**
 * Corazón de las reglas del negocio. No lee ni escribe hojas: recibe datos y
 * devuelve el resultado, por eso se puede probar con cualquier dato.
 */
function evaluarPrestamo(p, libros, usuarios, hoy, cfg) {
  // Un rechazo ya notificado se conserva aunque el usuario sea desbloqueado después
  if (p.Estado === ESTADOS.RECHAZADO && String(p.Aviso_Enviado || '').indexOf(ESTADOS.RECHAZADO) === 0) {
    return {};
  }
  const errores = [];
  const usuario = usuarios[normalizarId(p.ID_Usuario)];
  const libro = libros[normalizarId(p.ID_Libro)];
  const fPrestamo = aFechaTexto(p.Fecha_Prestamo);
  const fDevolucion = aFechaTexto(p.Fecha_Devolucion);

  if (!normalizarId(p.ID_Prestamo)) errores.push('Falta ID_Prestamo');
  if (!usuario) errores.push('El usuario «' + p.ID_Usuario + '» no existe');
  if (!libro) errores.push('El libro «' + p.ID_Libro + '» no existe');
  if (!fPrestamo) errores.push('Fecha de préstamo vacía o inválida («' + p.Fecha_Prestamo + '»)');
  if (fDevolucion === null) errores.push('Fecha de devolución inválida («' + p.Fecha_Devolucion + '»)');
  if (fPrestamo && fPrestamo > hoy) errores.push('La fecha de préstamo es posterior a hoy');
  if (fDevolucion && fDevolucion > hoy) errores.push('La fecha de devolución es posterior a hoy');
  if (fPrestamo && fDevolucion && fDevolucion < fPrestamo) errores.push('La devolución es anterior al préstamo');
  if (errores.length) {
    return { Categoria: '', Fecha_Vencimiento: '', Estado: ESTADOS.ERROR, Dias_Retraso: '', Multa: '',
      Observaciones: errores.join('; ') };
  }

  // Paso 3. Categoría  ·  Paso 4. Fecha de vencimiento (restricción del caso: 1 o 7 días)
  const cat = normalizarCategoria(libro.Categoria);
  const dias = cat.categoria === CATEGORIA_CONSULTA ? cfg.diasConsulta : cfg.diasGeneral;
  const vencimiento = sumarDias(fPrestamo, dias);
  const base = { Categoria: cat.categoria, Fecha_Vencimiento: vencimiento, Observaciones: cat.observacion };

  // Usuario bloqueado: no se le presta desde la fecha de su bloqueo
  if (normalizarTexto(usuario.Estado) === USUARIO_BLOQUEADO) {
    const fBloqueo = aFechaTexto(usuario.Fecha_Bloqueo);
    if (!fBloqueo || fPrestamo >= fBloqueo) {
      return Object.assign(base, { Estado: ESTADOS.RECHAZADO, Dias_Retraso: 0, Multa: 0,
        Observaciones: unir(cat.observacion, 'Usuario bloqueado' + (fBloqueo ? ' desde ' + fBloqueo : '')) });
    }
  }

  // Paso 8. Multa al devolver tarde
  if (fDevolucion) {
    const retraso = Math.max(0, diasEntre(vencimiento, fDevolucion));
    return Object.assign(base, {
      Estado: retraso > 0 ? ESTADOS.DEVUELTO_CON_RETRASO : ESTADOS.DEVUELTO,
      Dias_Retraso: retraso, Multa: retraso * cfg.multaPorDia
    });
  }

  // Pasos 5 y 7. Próximo a vencer o atrasado
  const faltan = diasEntre(hoy, vencimiento);
  if (faltan < 0) {
    return Object.assign(base, { Estado: ESTADOS.ATRASADO, Dias_Retraso: -faltan, Multa: -faltan * cfg.multaPorDia,
      Observaciones: unir(cat.observacion, 'Multa acumulada a hoy; se confirma al devolver') });
  }
  return Object.assign(base, { Estado: faltan === 1 ? ESTADOS.POR_VENCER : ESTADOS.ACTIVO, Dias_Retraso: 0, Multa: 0 });
}

/** Paso 9. Devuelve {ID_Usuario: [ID_Prestamo atrasados]}. */
function contarAtrasadosPorUsuario(filas) {
  const conteo = {};
  filas.forEach(function (p) {
    if (p.Estado !== ESTADOS.ATRASADO) return;
    const id = normalizarId(p.ID_Usuario);
    (conteo[id] = conteo[id] || []).push(p.ID_Prestamo);
  });
  return conteo;
}

function filaVacia(p) {
  return ['ID_Prestamo', 'ID_Usuario', 'ID_Libro', 'Fecha_Prestamo', 'Fecha_Devolucion']
    .every(function (c) { return String(p[c] === undefined ? '' : p[c]).trim() === ''; });
}

function limpiarCalculados(p) {
  COLUMNAS_CALCULADAS.forEach(function (c) { p[c] = ''; });
}

function unir(a, b) {
  return [a, b].filter(function (x) { return x; }).join('; ');
}

// ---------- Textos de los correos ----------

function textoRecordatorio(usuario, libro, p) {
  return 'Hola ' + usuario.Nombre + ':\n\n' +
    'Te recordamos que el libro «' + libro.Titulo + '» (préstamo ' + p.ID_Prestamo + ') vence mañana, ' +
    p.Fecha_Vencimiento + '.\n' +
    'Si lo entregas después se cobrará una multa por cada día de retraso.\n\n' +
    'Biblioteca Municipal';
}

function textoRechazo(usuario, libro, p) {
  return 'Hola ' + usuario.Nombre + ':\n\n' +
    'El préstamo ' + p.ID_Prestamo + ' del libro «' + libro.Titulo + '» no fue autorizado porque tu cuenta está bloqueada.\n' +
    'Motivo: ' + (usuario.Motivo_Bloqueo || 'acumulación de libros atrasados') + '.\n\n' +
    'Acude a la biblioteca para regularizar tu situación.\n\nBiblioteca Municipal';
}

function textoBloqueo(usuario, lista, filas, libros) {
  const detalle = filas.filter(function (p) { return lista.indexOf(p.ID_Prestamo) !== -1; })
    .map(function (p) {
      const libro = libros[normalizarId(p.ID_Libro)];
      return '  - ' + p.ID_Prestamo + ' «' + libro.Titulo + '»: ' + p.Dias_Retraso + ' día(s) de retraso, multa acumulada $' + p.Multa;
    }).join('\n');
  return 'Hola ' + usuario.Nombre + ':\n\n' +
    'Tu cuenta fue bloqueada porque tienes ' + lista.length + ' libros atrasados:\n' + detalle + '\n\n' +
    'Mientras tu cuenta esté bloqueada no podrás recibir nuevos préstamos.\n\nBiblioteca Municipal';
}

/** Un bloqueo puesto por el flujo dice «N libros atrasados: …»; los puestos a mano dicen otra cosa. */
function esBloqueoPorAtrasos(motivo) {
  return /^\d+ libros atrasados/.test(String(motivo || '').trim());
}

function textoDesbloqueo(usuario) {
  return 'Hola ' + usuario.Nombre + ':\n\n' +
    'Ya no tienes libros atrasados, así que tu cuenta fue reactivada y puedes volver a pedir préstamos.\n' +
    'Si te quedó alguna multa por los días de retraso, puedes consultarla en la biblioteca.\n\nBiblioteca Municipal';
}

function textoIncidencias(hoy, resumen, usuarios, inc) {
  const partes = ['Resumen automático del ' + hoy + '.', ''];
  if (resumen.bloqueados.length) {
    partes.push('Usuarios bloqueados hoy:');
    resumen.bloqueados.forEach(function (id) { partes.push('  - ' + id + ' ' + usuarios[id].Nombre + ' · ' + usuarios[id].Motivo_Bloqueo); });
    partes.push('');
  }
  if (resumen.desbloqueados.length) {
    partes.push('Usuarios desbloqueados hoy (ya devolvieron sus libros atrasados):');
    resumen.desbloqueados.forEach(function (id) { partes.push('  - ' + id + ' ' + usuarios[id].Nombre); });
    partes.push('');
  }
  if (inc.rechazos.length) { partes.push('Préstamos rechazados (usuario bloqueado):'); inc.rechazos.forEach(function (r) { partes.push('  - ' + r); }); partes.push(''); }
  if (inc.errores.length) { partes.push('Registros con errores (revisar la hoja Prestamos):'); inc.errores.forEach(function (e) { partes.push('  - ' + e); }); partes.push(''); }
  partes.push('— LibroAlDía');
  return partes.join('\n');
}
