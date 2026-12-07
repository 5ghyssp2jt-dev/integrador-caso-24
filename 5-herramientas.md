# Misión 5 · Las herramientas

## 1. Opciones comparadas

Las tres salen del catálogo validado de la práctica (revisado en noviembre de 2026):

| | Google Apps Script | Make | n8n Cloud (prueba) |
|---|---|---|---|
| Qué es | Plataforma de Google para programar en JavaScript sobre Sheets, Gmail, Drive | Herramienta sin código de escenarios con módulos | Herramienta de flujos con nodos (sin código + nodos de código) |
| Corre en la nube | Sí, en servidores de Google | Sí | Sí |
| Lo que da gratis | 100 destinatarios de correo al día, 6 min por ejecución, 90 min diarios de disparadores | 1,000 créditos al mes (cada paso gasta uno), 2 escenarios activos, horario mínimo cada 15 min | 14 días y 1,000 ejecuciones; después es de paga |
| Cómo llega a GitHub | `clasp pull` baja el código y se sube con git | Exportar el *blueprint* (JSON) | Descargar el flujo (JSON) |

## 2. Matriz de decisión

Calificación de 1 (malo) a 5 (excelente) × peso. Máximo posible: 75 puntos.

| Criterio | Peso | Apps Script | Make | n8n Cloud |
|---|---|---|---|---|
| Cumple la restricción del caso (1 día consulta / 7 días los demás) | 3 | 5 → **15** | 4 → **12** | 5 → **15** |
| Corre en la nube, sin mi computadora encendida | 3 | 5 → **15** | 5 → **15** | 5 → **15** |
| Tiene el disparador que necesito (hora diaria, día 1 del mes y registro en la hoja) | 3 | 5 → **15** | 4 → **12** | 5 → **15** |
| La sabemos usar o aprender en el tiempo del proyecto | 2 | 4 → **8** | 3 → **6** | 3 → **6** |
| Es gratis o su versión de prueba alcanza | 1 | 5 → **5** | 2 → **2** | 2 → **2** |
| Se puede exportar y guardar en el repositorio | 1 | 5 → **5** | 4 → **4** | 5 → **5** |
| **Criterio propio:** procesar todos los préstamos y usuarios cada día sin gastar cuota por cada fila | 2 | 5 → **10** | 1 → **2** | 3 → **6** |
| **Total ponderado** | | **73** | **53** | **64** |

**Por qué esas calificaciones**

- **Restricción:** en Apps Script y en el nodo de código de n8n la regla 1/7 días es una línea de código; en Make se puede con funciones de fecha, pero repartida en filtros y rutas, más difícil de probar.
- **Disparador:** Apps Script tiene disparador al **editar la hoja**, diario y mensual sin costo. Make revisa la hoja como mínimo cada 15 minutos y cada revisión gasta créditos.
- **Saber usar:** ya conocemos JavaScript de otras materias; Make y n8n se tendrían que aprender desde cero.
- **Gratis:** Make con 1,000 créditos no alcanza: con ~24 préstamos revisados diario y 6 pasos por préstamo se gastan unos 4,300 créditos al mes. n8n alcanza para la entrega, pero la prueba de 14 días termina y la biblioteca tendría que pagar para seguir usándolo.
- **Criterio propio:** en Make cada fila que pasa por un módulo gasta un crédito; en n8n cada ejecución cuenta. En Apps Script se lee toda la hoja de una vez sin costo por fila.

## 3. Herramienta elegida: **Google Apps Script**

Gana con 73 de 75 puntos. Además es la que el catálogo marca como útil para el caso 24. La biblioteca ya puede usar Google Sheets como base de datos y Gmail para avisos, **sin pagar licencias** y sin que la prueba gratuita se termine después de la entrega. El flujo vive dentro de la hoja de cálculo y los disparadores corren en los servidores de Google.

**Zapier** se descartó desde el inicio: su plan gratis solo permite flujos de 2 pasos.

## 4. Ficha del stack

| Pieza | Tipo | Versión exacta | Qué hace en mi proyecto | Qué otra opción descarté y por qué |
|---|---|---|---|---|
| Google Apps Script | Servicio o API | Entorno **V8** (fijado en `flujo/appsscript.json`, `"runtimeVersion": "V8"`) | Ejecuta el flujo y los disparadores en la nube | Make y n8n Cloud: ver matriz (cuota y costo) |
| JavaScript | Lenguaje de programación | El del entorno V8 de Apps Script (la versión de V8 la administra Google; se comprueba que el proyecto usa V8 en ⚙️ Configuración del proyecto) | Lenguaje en que están escritas todas las reglas del negocio | Python con GitHub Actions: necesita guardar datos con commits y el horario puede retrasarse |
| Google Sheets | Servicio o API | Servicio en la nube sin número de versión pública (se documenta el nombre del archivo y su zona horaria) | Base de datos: hojas Config, Libros, Usuarios, Prestamos, Reportes y Bitacora | Excel en OneDrive: requiere Power Automate y cuenta institucional |
| MailApp (Gmail) | Servicio o API | Servicio integrado de Apps Script, sin versión | Envía recordatorios, avisos de bloqueo y rechazo, incidencias y reporte mensual | Bot de Telegram: los usuarios de la biblioteca no necesariamente tienen Telegram; el correo sí |
| Disparadores de Apps Script (ScriptApp) | Servicio o API | Servicio integrado, sin versión | Disparan el flujo: al editar la hoja, diario 7:00 y mensual día 1 | Google Forms como disparador: agrega una pieza más sin necesidad, el personal ya captura en la hoja |
| clasp | Librería | Anotar la salida de `clasp --version`: `_____` | Baja el código del proyecto de Apps Script (`clasp pull`) para subirlo a GitHub | Copiar y pegar el código a mano: se pierde el control de cambios |
| Node.js | Lenguaje de programación | Anotar la salida de `node -v`: `_____` | Solo sirve para instalar y ejecutar clasp en la computadora; el flujo **no** lo usa | Ninguna: clasp lo requiere |
| GitHub (con Git) | Servicio o API | Anotar la salida de `git --version`: `_____` | Repositorio, tablero de 3 sprints, issues y respaldo del código exportado | GitLab: el docente revisa en GitHub |
| Markdown | Formato de datos | — | Todos los archivos `.md` del repositorio (README y misiones) | Documento de Word: el docente pide que todo viva en GitHub |
| JSON | Formato de datos | — | `appsscript.json`: manifiesto con zona horaria y versión del entorno | — |
| CSV | Formato de datos | — | Datos de prueba para importar a Sheets y adjunto del reporte mensual | XLSX: CSV se abre en cualquier programa y se revisa en GitHub |
| Mermaid | Formato de datos | Escribir un bloque ` ```mermaid ` con la palabra `info` en GitHub y anotar la versión que muestra: `_____` | Diagramas de casos de uso, clases y flujo | Imágenes de draw.io: no se pueden revisar línea por línea en GitHub |

> **Cómo se comprueban las versiones (no se copian de internet):** en la terminal `node -v`, `clasp --version` y `git --version`; en el editor de Apps Script, ⚙️ **Configuración del proyecto** muestra que usa el entorno V8 y la zona horaria; el archivo `flujo/appsscript.json` lo deja fijado en el repositorio.

## 5. Decisiones de diseño

| Decisión | Opciones | Elegimos | Consecuencia |
|---|---|---|---|
| Dónde guardar los préstamos | Google Sheets, Excel en OneDrive, base de datos (Firebase) | **Google Sheets** con una hoja por entidad | El personal captura y consulta sin instalar nada y el script la lee directo. Si la biblioteca llegara a decenas de miles de préstamos habría que archivar años anteriores en otra hoja. |
| Dónde escribir las reglas (1 y 7 días, multa, límite de 3) | Constantes en el código, hoja Config | **Hoja Config** | Si el cliente cambia una regla (por ejemplo, la multa o los días), se cambia una celda y no el código. Hay que validar la hoja: si alguien escribe texto, el flujo se detiene con un mensaje claro («Config: DIAS_CONSULTA debe ser un número…») en el registro de ejecuciones y Google avisa por correo de la falla. |
| Cómo disparar el proceso y evitar avisos repetidos | Solo horario; solo al editar; ambos | **Ambos + marcas** `Recordatorio_Enviado` y `Aviso_Enviado` | Un préstamo de consulta registrado a las 10:00 recibe su recordatorio ese mismo día (no espera al otro día, cuando ya venció). Como el flujo puede correr varias veces al día, las marcas impiden mandar dos veces el mismo correo. |

## 6. Reglas de construcción que respeta el proyecto

- **Un solo lenguaje** (JavaScript). Node.js solo se usa en la computadora para clasp.
- **Versiones fijadas** en `flujo/appsscript.json` y anotadas en la ficha.
- **Sin lógica repetida:** un solo lugar para enviar correos (`enviarCorreo`), para fechas (`aFechaTexto`, `sumarDias`, `diasEntre`) y para las reglas (`evaluarPrestamo`).
- **Sin páginas web ni HTML:** entrada por hoja de cálculo, salida por correo y hoja.
- **Sin contraseñas en el código:** Apps Script usa la autorización de la cuenta de Google; `.clasp.json` y `.clasprc.json` están en `.gitignore`.
