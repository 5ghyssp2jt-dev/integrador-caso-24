# Misión 4 · Los planos

## 1. Diagrama de casos de uso

Mermaid no tiene un tipo «casos de uso», así que se dibuja con un diagrama de flujo: los **actores** van a los lados y los **casos de uso** son óvalos dentro del recuadro del sistema. Las flechas punteadas marcan relaciones `<<include>>` (siempre ocurre) y `<<extend>>` (ocurre solo si se cumple una condición).

```mermaid
flowchart TB
    BIB["👤 Bibliotecario"]
    REL["⏰ Disparador de tiempo<br/>(Apps Script)"]

    subgraph SIS["Sistema LibroAlDía"]
        CU1(["CU1 Registrar préstamo"])
        CU3(["CU3 Validar registro"])
        CU4(["CU4 Calcular fecha de vencimiento"])
        CU8(["CU8 Rechazar préstamo de usuario bloqueado"])
        CU2(["CU2 Registrar devolución"])
        CU6(["CU6 Detectar atraso y calcular multa"])
        CU5(["CU5 Enviar recordatorio un día antes"])
        CU7(["CU7 Bloquear usuario con 3 atrasados"])
        CU9(["CU9 Generar y enviar reporte mensual"])
        CU10(["CU10 Notificar incidencias"])
    end

    USU["👤 Usuario lector"]
    RES["👤 Responsable de la biblioteca"]
    GM["✉️ Gmail<br/>(sistema externo)"]

    BIB --> CU1
    BIB --> CU2
    REL --> CU5
    REL --> CU6
    REL --> CU7
    REL --> CU9
    CU1 -. include .-> CU3
    CU1 -. include .-> CU4
    CU2 -. include .-> CU6
    CU8 -. extend .-> CU1
    CU10 -. extend .-> CU7
    CU5 --> USU
    CU7 --> USU
    CU8 --> USU
    CU9 --> RES
    CU10 --> RES
    CU5 --> GM
    CU9 --> GM
```

| Caso de uso | Actor que lo inicia | Qué hace el sistema por él |
|---|---|---|
| CU1 Registrar préstamo | Bibliotecario (captura una fila en la hoja Prestamos) | Dispara el flujo por edición; valida y calcula vencimiento |
| CU2 Registrar devolución | Bibliotecario (llena `Fecha_Devolucion`) | Cierra el préstamo y calcula la multa si hubo retraso |
| CU3 Validar registro | Sistema | Marca `ERROR` los registros con datos incorrectos sin detener el resto |
| CU4 Calcular fecha de vencimiento | Sistema | 1 día consulta / 7 días los demás |
| CU5 Enviar recordatorio | Disparador diario | Correo al usuario cuyo libro vence mañana |
| CU6 Detectar atraso y calcular multa | Disparador diario / devolución | Días de retraso × multa por día |
| CU7 Bloquear usuario | Disparador diario | Con 3 atrasados cambia el estado a `BLOQUEADO` y avisa |
| CU8 Rechazar préstamo | Sistema (extiende CU1) | Si el usuario está bloqueado, el préstamo queda `RECHAZADO` |
| CU9 Reporte mensual | Disparador mensual | Ranking de libros más solicitados al responsable |
| CU10 Notificar incidencias | Sistema | Un correo al responsable con bloqueos, rechazos y errores nuevos |

## 2. Diagrama de clases

Es un **modelo de análisis**: muestra los conceptos del negocio y sus responsabilidades. En Apps Script no se crean clases con `class`; cada clase se implementa como un grupo de funciones en un archivo (ver la tabla de abajo).

```mermaid
classDiagram
    direction LR
    class Configuracion {
        +int diasConsulta
        +int diasGeneral
        +float multaPorDia
        +int limiteAtrasos
        +string correoResponsable
        +date fechaSimulada
        +leerConfig() Configuracion
        +fechaHoy() date
    }
    class Libro {
        +string idLibro
        +string titulo
        +string autor
        +string categoria
        +normalizarCategoria() string
        +esConsulta() bool
    }
    class Usuario {
        +string idUsuario
        +string nombre
        +string correo
        +string estado
        +date fechaBloqueo
        +string motivoBloqueo
        +estaBloqueado() bool
        +bloquear(fecha, motivo) void
    }
    class Prestamo {
        +string idPrestamo
        +date fechaPrestamo
        +date fechaDevolucion
        +date fechaVencimiento
        +string estado
        +int diasRetraso
        +float multa
        +date recordatorioEnviado
        +string avisoEnviado
        +string observaciones
        +validar() string[]
        +calcularVencimiento(cfg) date
        +calcularMulta(cfg) float
        +evaluarEstado(hoy) string
        +venceManana(hoy) bool
    }
    class ProcesadorPrestamos {
        +procesarPrestamos() Resumen
        +evaluarPrestamo(p, hoy, cfg) Prestamo
        +contarAtrasadosPorUsuario() Map
    }
    class Notificador {
        +enviarCorreo(para, asunto, cuerpo, adjunto) Resultado
        +textoRecordatorio() string
        +textoBloqueo() string
        +textoRechazo() string
        +textoIncidencias() string
    }
    class ReporteMensual {
        +string periodo
        +int total
        +List ranking
        +calcularRanking(prestamos, periodo) List
        +guardarReporte() void
        +generarReporteMensual(anio, mes) ReporteMensual
    }
    class Bitacora {
        +datetime fechaHora
        +string tipo
        +string detalle
        +registrarBitacora(eventos) void
    }
    class Disparadores {
        +instalarDisparadores() void
        +alEditarPrestamos(e) void
        +programarDemo() void
    }

    Usuario "1" --> "0..*" Prestamo : solicita
    Libro "1" --> "0..*" Prestamo : se presta en
    ProcesadorPrestamos ..> Configuracion : usa reglas
    ProcesadorPrestamos "1" --> "0..*" Prestamo : evalúa
    ProcesadorPrestamos --> Usuario : bloquea
    ProcesadorPrestamos --> Notificador : avisa
    ReporteMensual ..> Prestamo : cuenta
    ReporteMensual --> Notificador : envía
    ProcesadorPrestamos --> Bitacora : registra
    ReporteMensual --> Bitacora : registra
    Disparadores --> ProcesadorPrestamos : ejecuta
    Disparadores --> ReporteMensual : ejecuta
```

**De la clase al código**

| Clase | Dónde vive | Funciones que la implementan |
|---|---|---|
| Configuracion | Hoja **Config** + `flujo/Configuracion.js` | `leerConfig()`, `fechaHoy()` |
| Libro | Hoja **Libros** | `normalizarCategoria()` en `Utilidades.js` |
| Usuario | Hoja **Usuarios** | bloqueo dentro de `ejecutarProcesamiento()` |
| Prestamo | Hoja **Prestamos** | `evaluarPrestamo()` en `Procesamiento.js` |
| ProcesadorPrestamos | `flujo/Procesamiento.js` | `procesarPrestamos()`, `ejecutarProcesamiento()`, `evaluarPrestamo()`, `contarAtrasadosPorUsuario()` |
| Notificador | `flujo/Utilidades.js` y `Procesamiento.js` | `enviarCorreo()` (única función que manda correos) y `texto…()` |
| ReporteMensual | Hoja **Reportes** + `flujo/Reporte.js` | `reporteMensualAutomatico()`, `generarReporteMensual()`, `calcularRanking()`, `guardarReporte()` |
| Bitacora | Hoja **Bitacora** | `registrarBitacora()` |
| Disparadores | `flujo/Disparadores.js` | `instalarDisparadores()`, `alEditarPrestamos()`, `programarDemo()`, `ejecutarDemo()` |

## 3. Tabla de trazabilidad

Ningún requisito queda sin caso de uso y ninguna clase queda sin requisito. Los pasos corresponden al diagrama de [6-flujo.md](6-flujo.md).

| Requisito | Caso de uso | Clase | Paso del flujo | Función |
|---|---|---|---|---|
| RF1 Vencimiento 1 / 7 días | CU1, CU4 | Libro, Prestamo, Configuracion | 3. Identificar categoría · 4. Calcular vencimiento | `normalizarCategoria()`, `evaluarPrestamo()` |
| RF2 Recordatorio un día antes | CU5 | Prestamo, Notificador | 5. Identificar próximos a vencer · 6. Enviar recordatorio | `evaluarPrestamo()` (estado `POR_VENCER`), `enviarCorreo()` |
| RF3 Multa por día | CU2, CU6 | Prestamo, Configuracion | 7. Identificar atrasados · 8. Calcular multa | `evaluarPrestamo()`, `diasEntre()` |
| RF4 Bloqueo con 3 atrasados | CU7 | Usuario, ProcesadorPrestamos, Notificador | 9. Contar atrasados · 10. Bloquear | `contarAtrasadosPorUsuario()`, `ejecutarProcesamiento()` |
| RF5 Rechazar préstamo de bloqueado | CU8 | Usuario, Prestamo | 10. Bloquear (re-evaluación) | `evaluarPrestamo()` |
| RF6 Reporte mensual | CU9 | ReporteMensual, Notificador | 11. Generar reporte · 12. Enviar al responsable | `generarReporteMensual()`, `calcularRanking()` |
| RF7 Validar registros con errores | CU3, CU10 | Prestamo, Bitacora, Notificador | 2. Leer registros (validación) | `evaluarPrestamo()`, `aFechaTexto()`, `registrarBitacora()` |
| RF8 Desbloqueo automático (cambio del cliente) | CU7 | Usuario, ProcesadorPrestamos, Notificador | 10. Bloquear / desbloquear usuario | `ejecutarProcesamiento()`, `esBloqueoPorAtrasos()`, `textoDesbloqueo()` |
| RNF1 Autonomía en la nube | Todos | Disparadores | 1. Disparador | `instalarDisparadores()`, `alEditarPrestamos()` |
| RNF2 Desempeño | Todos | ProcesadorPrestamos | 2 a 10 | lectura y escritura por columnas completas (`leerTabla()`, `escribirColumnas()`) |
| RNF3 Seguridad y privacidad | Todos | Configuracion | Todos | `leerConfig()` (correo y reglas fuera del código), `.gitignore` |
