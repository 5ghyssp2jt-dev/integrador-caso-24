# Misión 2 · El negocio

## Quién es el cliente

La **Biblioteca Municipal de Villa Esperanza** (ficticia) es un servicio público del Ayuntamiento. No vende libros: **presta** libros a la comunidad (estudiantes, docentes, adultos mayores, público general). Hoy los préstamos se anotan en un cuaderno y en una hoja de Excel local; la bibliotecaria revisa a mano qué libros vencen, llama o manda mensaje a cada usuario, calcula multas con calculadora y, a fin de mes, cuenta libro por libro para el informe que pide el Ayuntamiento.

## Lienzo del modelo de negocio (Business Model Canvas)

| Bloque | Contenido |
|---|---|
| **1. Segmentos de clientes** | Estudiantes de primaria a universidad (los que más usan libros de consulta); docentes; adultos y adultos mayores lectores; el **Ayuntamiento**, que recibe el informe mensual y financia la biblioteca. |
| **2. Propuesta de valor** | Préstamo gratuito de libros con reglas claras y parejas para todos: el usuario sabe cuándo devuelve (1 día consulta, 7 días los demás), recibe un aviso un día antes, la multa se calcula sin errores y el acervo vuelve a estar disponible más rápido. Para el Ayuntamiento: datos reales de qué libros se piden más, para decidir compras. |
| **3. Canales** | Mostrador de la biblioteca (registro del préstamo); **correo electrónico** automático (recordatorios, bloqueos, rechazos); hoja de Google Sheets compartida con el personal; correo mensual al responsable con el reporte. |
| **4. Relación con clientes** | Atención personal en mostrador + **comunicación automática** y personalizada por correo (nombre del usuario, título del libro y fecha). Reglas transparentes: el usuario bloqueado recibe por escrito qué libros tiene atrasados. |
| **5. Fuentes de ingresos** | Presupuesto municipal (principal); **multas por retraso** (se cobran por día, según la tarifa que fija la biblioteca en la hoja Config); credencial de usuario; donativos y programas estatales o federales de fomento a la lectura. |
| **6. Recursos clave** | Acervo (libros de consulta y generales); personal bibliotecario; base de datos de usuarios y préstamos en Google Sheets; cuenta de Google con Apps Script y Gmail; equipo de cómputo de mostrador. |
| **7. Actividades clave** | Registrar préstamos y devoluciones; controlar vencimientos; recordar devoluciones; calcular y cobrar multas; bloquear y desbloquear usuarios; elaborar el informe mensual; adquirir libros según la demanda. |
| **8. Socios clave** | Ayuntamiento (presupuesto y política de multas); escuelas de la zona; red estatal de bibliotecas públicas; Google (plataforma Workspace/Apps Script); donantes y editoriales. |
| **9. Estructura de costos** | Sueldos del personal (el mayor costo); compra y reparación de libros; luz, internet y equipo; papelería del cuaderno de préstamos (se elimina); **la automatización cuesta $0 en licencias** con una cuenta Gmail (cuotas gratuitas de Apps Script). |

## Ahorro estimado de la automatización

Fórmula de la práctica: **tiempo que tarda hoy una operación × operaciones por semana**.
Supuesto del cliente ficticio: **120 préstamos por semana** (unos 20 por día, de lunes a sábado), con un 25 % que se entregan tarde.

| Operación manual | Tiempo por operación (estimado) | Operaciones por semana | Minutos por semana a mano | Con LibroAlDía |
|---|---|---|---|---|
| Calcular y anotar la fecha de vencimiento | 1 min | 120 | 120 | 0 (automático) |
| Revisar el cuaderno y avisar al usuario un día antes (llamada o mensaje) | 3 min | 120 | 360 | 0 (correo automático) |
| Detectar atraso y calcular la multa | 4 min | 30 | 120 | 0 (automático) |
| Revisar quién tiene 3 atrasados y bloquearlo | 15 min | 6 (diario) | 90 | 0 (automático) |
| Informe mensual de libros más pedidos (4 h al mes) | 60 min | 1 (prorrateado) | 60 | 0 (automático) |
| **Total** | | | **750 min ≈ 12.5 h por semana** | **≈ 0 h** |

> La captura del préstamo en la hoja (nombre, libro, fecha) se sigue haciendo en mostrador; eso no cambia y no se cuenta como ahorro.

**En dinero:** con un costo de personal estimado de **$60 MXN por hora** (dato supuesto para el ejercicio), el ahorro es 12.5 h × $60 = **$750 por semana ≈ $3,000 por mes ≈ $36,000 por año**, que se reasignan a atención al público y actividades de lectura. A esto se suma lo que hoy se pierde por multas mal calculadas o no cobradas.

> Estos tiempos son **estimaciones** para justificar el proyecto. En la Misión 7 se cronometran de verdad con 5 registros y se reemplazan por los valores medidos.
