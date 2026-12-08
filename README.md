# LibroAlDía · Caso 24 · Biblioteca municipal

**Empresa (equipo consultor):** AutoLibro Consultores
**Cliente:** Biblioteca Municipal de Villa Esperanza *(cliente ficticio; todos los datos son inventados)*
**Proceso automatizado:** préstamos de libros — vencimiento, recordatorios, multas, bloqueos y reporte mensual.

| Equipo | Rol |
|---|---|
| Yadira Martínez Pérez | Análisis, construcción del flujo y pruebas |
| *(compañero/a, si aplica)* | *(rol)* |

🎥 **Video de 2 minutos:** [Ver video en Google Drive](https://drive.google.com/file/d/1uosj2-7uxj1uZz_29UGs5fSE55G5NPIy/view?usp=sharing)

## Qué hace

Cada vez que la biblioteca registra un préstamo o una devolución en Google Sheets, y además todos los días a las 7:00, un script de **Google Apps Script que corre en los servidores de Google**:

1. Calcula la fecha de vencimiento: **libros de consulta 1 día, los demás 7 días** (restricción del caso).
2. Envía un **recordatorio por correo un día antes** de vencer.
3. Calcula la **multa por cada día de retraso**.
4. **Bloquea** al usuario que acumula **3 libros atrasados** y rechaza sus nuevos préstamos.
5. El día 1 de cada mes envía al responsable el **reporte de los libros más solicitados**.

Nadie tiene que presionar nada: los disparadores de Apps Script lo hacen solos aunque la computadora esté apagada.

## Contenido del repositorio

| Archivo | Misión |
|---|---|
| [2-negocio.md](2-negocio.md) | Lienzo del modelo de negocio y ahorro |
| [3-requisitos.md](3-requisitos.md) | Requisitos con su criterio «se cumple si…» |
| [4-planos.md](4-planos.md) | Casos de uso, clases y trazabilidad |
| [5-herramientas.md](5-herramientas.md) | Matriz de decisión, ficha del stack y decisiones |
| [6-flujo.md](6-flujo.md) | Diagrama del flujo, configuración e instalación |
| [7-calidad.md](7-calidad.md) | Indicadores, pruebas y revisión de código |
| [flujo/](flujo/) | Código del proyecto de Apps Script y `appsscript.json` (versiones) |
| [datos-prueba/](datos-prueba/) | Datos ficticios para cargar en Google Sheets |
| [evidencias/](evidencias/) | Capturas de la ejecución real en Apps Script (7 dic 2026) |

**Tablero:** [GitHub Projects](https://github.com/users/5ghyssp2jt-dev/projects/2) con 3 sprints (Revisión 1, Revisión 2 y Entrega).
