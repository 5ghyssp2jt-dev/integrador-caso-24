# Misión 6 · Prueba de funcionamiento

## 1. Arquitectura general

```mermaid
flowchart LR
    subgraph NUBE["☁️ Nube de Google (corre aunque la computadora esté apagada)"]
        SH[("Google Sheets<br/>Config · Libros · Usuarios<br/>Prestamos · Reportes · Bitacora")]
        AS["Google Apps Script<br/>Configuracion.js · Utilidades.js<br/>Procesamiento.js · Reporte.js<br/>Disparadores.js"]
        TR["Disparadores<br/>al editar · diario 7:00<br/>mensual día 1, 8:00"]
        GM["MailApp / Gmail"]
    end
    BIB["👤 Bibliotecario<br/>captura préstamo o devolución"] --> SH
    TR --> AS
    SH <--> AS
    AS --> GM
    GM --> USU["👤 Usuarios<br/>recordatorio · bloqueo · rechazo"]
    GM --> RES["👤 Responsable<br/>incidencias · reporte mensual"]
    AS -. "copia del código" .-> GH["GitHub<br/>integrador-caso-24/flujo"]
```

## 2. Diagrama del flujo

```mermaid
flowchart TD
    A(["1 · Disparador<br/>al editar Prestamos · diario 7:00 · día 1 del mes"]) --> B["2 · Leer Config, Libros, Usuarios y Prestamos"]
    B --> C{"¿El registro es válido?<br/>usuario, libro y fechas"}
    C -- No --> C1["Estado = ERROR + motivo<br/>sigue con el siguiente"]
    C -- Sí --> D["3 · Identificar categoría del libro"]
    D --> E{"¿Es de consulta?"}
    E -- Sí --> E1["4 · Vence = préstamo + 1 día"]
    E -- No --> E2["4 · Vence = préstamo + 7 días"]
    E1 --> F{"¿Usuario bloqueado<br/>desde antes del préstamo?"}
    E2 --> F
    F -- Sí --> F1["Estado = RECHAZADO<br/>aviso al usuario (una vez)"]
    F -- No --> G{"¿Ya se devolvió?"}
    G -- Sí --> H{"¿Se devolvió después<br/>del vencimiento?"}
    H -- No --> H1["Estado = DEVUELTO · multa $0"]
    H -- Sí --> H2["8 · Multa = días de retraso × MULTA_POR_DIA<br/>Estado = DEVUELTO_CON_RETRASO"]
    G -- No --> I{"¿Cuántos días faltan<br/>para vencer?"}
    I -- "1 día" --> J["5 · Estado = POR_VENCER"]
    J --> J1{"¿Ya se envió<br/>recordatorio?"}
    J1 -- No --> J2["6 · Enviar recordatorio<br/>y anotar la fecha"]
    J1 -- Sí --> K
    I -- "0 o más de 1" --> I1["Estado = ACTIVO"]
    I -- "ya pasó" --> I2["7 · Estado = ATRASADO<br/>8 · multa acumulada a hoy"]
    C1 --> K
    F1 --> K
    H1 --> K
    H2 --> K
    J2 --> K
    I1 --> K
    I2 --> K
    K["9 · Contar ATRASADOS por usuario"] --> L{"¿Usuario con 3 o más<br/>y aún ACTIVO?"}
    L -- Sí --> L1["10 · BLOQUEAR: estado, fecha y motivo<br/>aviso al usuario<br/>rechazar sus préstamos de hoy"]
    L -- No --> M
    L1 --> M["Guardar columnas calculadas · Bitacora<br/>correo de incidencias al responsable si hay nuevas"]
    M --> N{"¿Lo disparó el activador<br/>mensual del día 1?"}
    N -- No --> Z(["Fin"])
    N -- Sí --> O["11 · Contar préstamos válidos del mes anterior por libro<br/>ordenar y guardar top 10 en Reportes"]
    O --> P["12 · Enviar reporte + CSV al responsable"]
    P --> Z
```

## 3. Configuración de cada paso

| Paso | Dónde está | Entrada | Qué hace | Salida |
|---|---|---|---|---|
| 1. Disparador | `Disparadores.js` → `instalarDisparadores()` crea 3 activadores; `alEditarPrestamos(e)` filtra la hoja | Edición en hoja Prestamos, reloj de Google | Llama a `procesarPrestamos()` (y el día 1, a `reporteMensualAutomatico()`) | Ejecución en la nube; candado `LockService` para que no corran dos a la vez |
| 2. Lectura | `leerConfig()`, `leerTabla()` | Hojas Config, Libros, Usuarios, Prestamos | Convierte cada fila en objeto por nombre de columna y valida que existan las columnas | Datos en memoria |
| 3. Categoría | `normalizarCategoria()` | Columna `Categoria` del libro | Quita acentos y espacios; si contiene «CONSULTA» → `CONSULTA`, si no → `GENERAL` | Columna `Categoria` del préstamo |
| 4. Vencimiento | `evaluarPrestamo()` + `sumarDias()` | Fecha de préstamo, `DIAS_CONSULTA`, `DIAS_GENERAL` | Suma 1 o 7 días naturales | `Fecha_Vencimiento` |
| 5. Próximos a vencer | `evaluarPrestamo()` + `diasEntre()` | Hoy y vencimiento | Si falta exactamente 1 día y no se ha devuelto | `Estado = POR_VENCER` |
| 6. Recordatorio | `ejecutarProcesamiento()` + `enviarCorreo()` | Préstamos `POR_VENCER` sin `Recordatorio_Enviado` | Envía el correo al usuario | `Recordatorio_Enviado = fecha` |
| 7. Atrasados | `evaluarPrestamo()` | Hoy > vencimiento y sin devolución | Marca el atraso | `Estado = ATRASADO`, `Dias_Retraso` |
| 8. Multa | `evaluarPrestamo()` | Días de retraso × `MULTA_POR_DIA` | Al devolver tarde calcula la multa definitiva; si no se ha devuelto, la acumulada | `Multa` |
| 9. Conteo | `contarAtrasadosPorUsuario()` | Préstamos `ATRASADO` | Agrupa por usuario | Lista de préstamos atrasados por usuario |
| 10. Bloqueo | `ejecutarProcesamiento()` | Conteo ≥ `LIMITE_ATRASOS` | Cambia `Estado`, `Fecha_Bloqueo` y `Motivo_Bloqueo`; avisa; vuelve a evaluar sus préstamos de hoy (quedan `RECHAZADO`) | Hoja Usuarios actualizada |
| 11. Reporte | `generarReporteMensual()` + `calcularRanking()` | Préstamos válidos del mes | Cuenta por libro, ordena (empates comparten lugar) | Filas en hoja Reportes (no se duplican) |
| 12. Envío | `enviarCorreo()` | `CORREO_RESPONSABLE` | Correo con el ranking y un CSV adjunto | Correo + renglón `REPORTE_MENSUAL` en Bitacora |

**Estados posibles de un préstamo:** `ACTIVO`, `POR_VENCER`, `ATRASADO`, `DEVUELTO`, `DEVUELTO_CON_RETRASO`, `RECHAZADO`, `ERROR`.

## 4. Archivos del flujo y cómo se conectan

| Archivo | Para qué |
|---|---|
| `flujo/appsscript.json` | Manifiesto: zona horaria `America/Mexico_City` y entorno `V8` (archivo de versiones) |
| `flujo/Configuracion.js` | Nombres de hojas, estados y lectura de la hoja Config |
| `flujo/Utilidades.js` | Hojas, fechas, textos, envío de correo y bitácora |
| `flujo/Procesamiento.js` | Pasos 2 a 10 |
| `flujo/Reporte.js` | Pasos 11 y 12 |
| `flujo/Disparadores.js` | Paso 1 y la ejecución programada para la demo |
| `datos-prueba/*.csv` | Una hoja de Google Sheets por archivo |

En Apps Script **todos los archivos comparten el mismo espacio**: una función de `Utilidades.js` se puede llamar desde `Procesamiento.js` sin importar nada. El proyecto está **vinculado a la hoja de cálculo** (se crea desde *Extensiones → Apps Script*), por eso `SpreadsheetApp.getActiveSpreadsheet()` siempre encuentra la hoja, incluso cuando lo ejecuta un disparador.

## 5. Instalación paso a paso

### A. Preparar la hoja de cálculo

1. En Google Drive crea una hoja nueva llamada **Biblioteca Municipal – LibroAlDía**.
2. *Archivo → Configuración*: **Configuración regional = México** y **Zona horaria = (GMT-06:00) Ciudad de México**. Guarda.
3. Crea 6 pestañas con estos nombres exactos: `Config`, `Libros`, `Usuarios`, `Prestamos`, `Reportes`, `Bitacora`.
4. En cada pestaña: *Archivo → Importar → Subir* el CSV del mismo nombre de `datos-prueba/` → **Reemplazar la hoja actual**, separador coma.
5. En `Config`, `Usuarios`: con *Editar → Buscar y reemplazar* cambia `tucorreo` por **tu usuario de Gmail** (los correos quedan como `tuusuario+u001@gmail.com`; Gmail entrega todos los `+algo` en tu bandeja, así pruebas sin usar correos reales).

### B. Crear el proyecto de Apps Script

1. En la hoja: *Extensiones → Apps Script*. Renombra el proyecto a **LibroAlDía**.
2. ⚙️ *Configuración del proyecto*: activa **Mostrar el archivo de manifiesto "appsscript.json"** y comprueba que la zona horaria sea Ciudad de México.
3. Pega el contenido de `flujo/appsscript.json` en el archivo `appsscript.json`.
4. Crea los archivos de script (botón **+ → Secuencia de comandos**) con estos nombres y pega su contenido: `Configuracion`, `Utilidades`, `Procesamiento`, `Reporte`, `Disparadores`. Borra el archivo `Código.gs` vacío.
5. Guarda (💾).

### C. Probar con fecha simulada

1. En `Config`, deja `FECHA_SIMULADA = 2026-11-20`.
2. En el editor selecciona la función **`procesarPrestamos`** → **Ejecutar**. La primera vez Google pide permisos: *Revisar permisos → tu cuenta → Configuración avanzada → Ir a LibroAlDía (no seguro) → Permitir*. (Aparece «no seguro» porque es un script propio que Google no ha verificado.)
3. Revisa: la hoja `Prestamos` con sus estados, `Usuarios` con U003 bloqueado, `Bitacora` y tu bandeja de Gmail (6 correos). Los resultados esperados están en [7-calidad.md](7-calidad.md).
4. Ejecuta **`ejecutarDemo`** para generar además el reporte de noviembre 2026.

### D. Dejarlo corriendo solo en la nube

1. Selecciona **`instalarDisparadores`** → **Ejecutar** (una sola vez). En el menú ⏰ *Activadores* deben aparecer 3: `procesarPrestamos` (diario), `reporteMensualAutomatico` (mensual) y `alEditarPrestamos` (al editar).
2. **Borra el valor de `FECHA_SIMULADA`** para que use la fecha real.
3. Desde ahora, capturar una fila en `Prestamos` o llenar una `Fecha_Devolucion` dispara el proceso en segundos. Cierra la computadora: los disparadores diario y mensual siguen funcionando.

### E. Mantener el código igual en Apps Script y en GitHub

Los archivos de `flujo/` son exactamente los que corren en Apps Script (el editor les pone `.gs`; en GitHub se guardan como `.js`). **Cada vez que cambies algo en el editor**, abre el archivo en GitHub → lápiz ✏️ → pega la versión nueva → *Commit changes*, para que el repositorio tenga siempre la versión que corre.

> Alternativa: la herramienta oficial **clasp** (`clasp pull`) baja el código automáticamente; no se usó porque requiere instalar Node.js y no era necesaria para 6 archivos.

## 6. Prueba de funcionamiento con los datos del docente

1. Borra las filas de prueba de `Prestamos` (deja el encabezado) y, si el docente los trae, reemplaza también `Libros` y `Usuarios`.
2. Pega los datos del docente en las columnas `ID_Prestamo` a `Fecha_Devolucion`. **El pegado dispara el flujo solo** (activador al editar).
3. Si además quieres el reporte del mes en curso: ejecuta `programarDemo` una vez; en ~1 minuto corre solo `ejecutarDemo`. A partir de ahí **no se toca nada**.
4. Se muestran: la hoja `Prestamos` llenándose, `Usuarios` con bloqueos, la `Bitacora` y los correos recibidos.
5. Si los datos traen errores (fechas mal escritas, IDs que no existen) esas filas quedan en `ERROR` con su motivo y el resto se procesa.

## 7. Ejemplos con los datos de prueba (hoy simulado = 2026-11-20, multa $5 por día)

| Situación | Préstamo | Resultado |
|---|---|---|
| Préstamo general | P001: L004 *Pedro Páramo*, 2026-11-14 | Vence 2026-11-21 → `POR_VENCER`, recordatorio enviado hoy |
| Préstamo de consulta | P002: L001 *Diccionario*, 2026-11-20 | Vence 2026-11-21 (1 día) → recordatorio el mismo día |
| Devolución a tiempo | P003: vence 11-08, devuelto 11-08 | `DEVUELTO`, multa $0 |
| Devolución tarde | P004: vence 11-09, devuelto 11-12 | `DEVUELTO_CON_RETRASO`, 3 días, **$15** |
| Consulta devuelta tarde | P005: L002 «Consulta», vence 11-11, devuelto 11-13 | 2 días, **$10** |
| Bloqueo | U003 con P006 (8 días), P007 (7), P008 (2) | U003 `BLOQUEADO` el 2026-11-20 |
| Préstamo de bloqueado | P011 (U006, bloqueado desde 11-01) y P020 (U003, mismo día) | `RECHAZADO` + aviso |
| Límite no alcanzado | U005 con 2 atrasados | Sigue `ACTIVO` |
| Datos con errores | P012 usuario U099, P013 libro L999, P014 fecha 32/11/2026, P015 devolución antes del préstamo | `ERROR` con motivo; el resto continúa |
| Libro sin categoría | P016: L012 sin categoría | Plazo general (7 días) + observación |
| Reporte noviembre 2026 | 16 préstamos válidos | 1.º L001 y L004 (3 c/u), 3.º L005 (2) |

## 8. Guion del video (2 minutos)

| Tiempo | En pantalla | Qué se dice |
|---|---|---|
| 0:00–0:15 | README del repositorio | «Somos AutoLibro Consultores. Automatizamos los préstamos de la Biblioteca Municipal: vencimientos de 1 y 7 días, recordatorios, multas, bloqueo con 3 atrasados y reporte mensual, en Google Apps Script.» |
| 0:15–0:30 | Hoja `Prestamos` vacía de resultados y ⏰ Activadores con los 3 disparadores | «El proceso corre en la nube. Estos son sus disparadores: al registrar un préstamo, diario a las 7 y el día 1 de cada mes.» |
| 0:30–0:45 | Se pegan los préstamos de prueba en la hoja (el **disparo**). Se suelta el mouse | «Pego los préstamos del día y ya no toco nada.» |
| 0:45–1:15 | La hoja se llena sola: categoría, vencimiento, estados; zoom a P002 (consulta, 1 día), P004 (multa $15) y filas `ERROR` | «El libro de consulta vence en 1 día y el general en 7. Esta devolución llegó 3 días tarde: $15. Estas filas traían errores y el flujo siguió.» |
| 1:15–1:35 | Hoja `Usuarios` (U003 bloqueado) y Gmail: recordatorio, bloqueo, rechazo, incidencias | «Carla acumuló 3 libros atrasados y su cuenta se bloqueó; su nuevo préstamo se rechazó. Los usuarios reciben el recordatorio un día antes.» |
| 1:35–1:55 | Hoja `Reportes` y correo del reporte con CSV | «El día 1 el responsable recibe los libros más solicitados del mes.» |
| 1:55–2:00 | Carpeta `flujo/` en GitHub | «Todo el código y la documentación están en GitHub. Gracias.» |

## 9. Cambio solicitado por el cliente (revisión 2)

**Lo que pidió la biblioteca.** Con la regla original, un usuario bloqueado por tener 3 libros atrasados se quedaba bloqueado aunque ya los hubiera devuelto, y el personal tenía que acordarse de reactivarlo a mano. El cliente pidió que **la cuenta se reactive sola en cuanto el usuario devuelva sus libros atrasados**.

**Regla nueva (RF8).** En cada ejecución, después de contar los atrasos (paso 10), el flujo revisa a los usuarios `BLOQUEADO`:

- Si el bloqueo lo puso el flujo (motivo «N libros atrasados: …») y el usuario ya no tiene ningún préstamo `ATRASADO`, pasa a `ACTIVO`, se borra la fecha de bloqueo y el motivo queda como «Desbloqueado el aaaa-mm-dd: devolvió sus libros atrasados».
- El usuario recibe el correo «Tu cuenta de la Biblioteca Municipal fue reactivada» y el responsable lo ve en el resumen de incidencias del día.
- La Bitacora registra un renglón `DESBLOQUEO`.
- Un bloqueo que la biblioteca puso a mano (otro motivo, como U006) **no se toca**.
- La multa de los días de retraso queda registrada en cada préstamo (`DEVUELTO_CON_RETRASO`).

Las reglas obligatorias del caso no cambian: consulta 1 día, general 7 días, recordatorio un día antes, multa por día, bloqueo con 3 atrasados y reporte mensual.

**Dónde está en el código:** `flujo/Procesamiento.js`, bloque «Cambio del cliente (RF8)» dentro de `ejecutarProcesamiento()`, y las funciones `esBloqueoPorAtrasos()` y `textoDesbloqueo()` (commit `489ea98`).

**Cómo se probó:** pruebas T26 y T27 de `7-calidad.md`.
