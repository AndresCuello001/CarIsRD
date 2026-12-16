# CarIs RD — Sistema de diseño

## 1. Dirección seleccionada

**Registro confiable** es la dirección principal de CarIs RD. La interfaz debe sentirse como un expediente verificable: clara, sobria, precisa y accesible. La confianza se construye con jerarquía, procedencia visible y estados explícitos; no con ornamentación.

La propuesta utiliza superficies claras de gris frío, azul tinta para estructura y autoridad, y turquesa únicamente para verificación o acciones positivas. Ámbar y rojo quedan reservados para riesgo, advertencias y errores. No se emplean gradientes decorativos, vidrio, brillos ni apilamiento innecesario de tarjetas.

### Por qué se seleccionó

- Ofrece la mejor legibilidad para compradores, propietarios y operadores.
- Separa con claridad identidad vehicular, métricas, procedencia y riesgo.
- Transmite confianza institucional sin parecer una aplicación gubernamental anticuada.
- Funciona bien en sesiones largas y en pantallas pequeñas.
- Escala hacia futuros roles, documentos y auditoría sin cambiar su lenguaje visual.

## 2. Propuestas exploradas

| Propuesta | Carácter | Uso recomendado |
| --- | --- | --- |
| Registro confiable | Clara, institucional, equilibrada | Producto principal y consultas de expedientes |
| Centro operativo | Oscura, compacta, orientada a monitoreo | Operaciones internas y centros de control |
| Expediente editorial | Luminosa, narrativa, centrada en lectura | Experiencias públicas y consultas para compradores |

Las tres propuestas usan datos de ejemplo en vistas estáticas del panel. La aplicación productiva utiliza **Registro confiable** y consulta la API existente.

## 3. Principios

1. **Procedencia antes que decoración.** La fuente, fecha, kilometraje y verificación deben ser más visibles que cualquier recurso ornamental.
2. **Riesgo explícito.** Los estados se comunican con texto, forma y color; nunca únicamente con color.
3. **Una acción primaria por contexto.** Cada vista destaca solo la acción principal relevante.
4. **Densidad con respiración.** Los datos operativos son compactos, pero los grupos mantienen separación y orden de lectura.
5. **Componentes por comportamiento.** Se reutiliza un componente cuando comparte semántica e interacción, no solo apariencia.
6. **Movimiento con propósito.** Las transiciones confirman un cambio de estado o ayudan a conservar orientación.

## 4. Tokens

Todos los valores productivos viven en `wwwroot/styles.css` bajo `:root`.

### Color

| Token | Valor | Uso |
| --- | --- | --- |
| `--canvas` | `#F3F6F8` | Fondo general |
| `--surface` | `#FFFFFF` | Paneles, campos y modales |
| `--surface-subtle` | `#EEF3F6` | Hover y agrupaciones secundarias |
| `--ink` | `#10263F` | Texto principal |
| `--ink-soft` | `#50657A` | Texto secundario |
| `--navy` | `#0B2942` | Navegación y acciones primarias |
| `--teal` | `#087F71` | Verificación e indicadores positivos |
| `--teal-soft` | `#DFF3EF` | Fondo de estado verificado |
| `--warning` | `#7A5200` | Texto de advertencia |
| `--warning-soft` | `#FFF3D6` | Fondo de advertencia |
| `--danger` | `#A32921` | Error y conflicto |
| `--danger-soft` | `#FDE9E7` | Fondo de error |
| `--line` | `#CBD6DF` | Separadores y bordes |
| `--focus` | `#0A6BD8` | Foco de teclado |

Los pares de texto productivos se definieron para alcanzar al menos WCAG AA. El turquesa claro no se usa como texto sobre blanco; solo como fondo o detalle.

### Tipografía

La familia principal es **Archivo Variable**, incluida localmente junto a su [licencia SIL OFL 1.1](wwwroot/assets/fonts/OFL.txt).

| Rol | Tamaño | Peso | Interlineado |
| --- | --- | --- | --- |
| Título de página | `30–42px` fluido | 700–800 | 1.12 |
| Título de sección | `21px` | 700 | 1.25 |
| Cuerpo | `16px` | 400–500 | 1.55 |
| Etiqueta | `14px` | 700 | 1.4 |
| Metadato | `13px` | 500–650 | 1.45 |
| Eyebrow | `11–12px` | 800 | 1.3 |

Placas y VIN pueden usar una familia monoespaciada del sistema para favorecer el reconocimiento de caracteres.

### Espaciado

Escala basada en múltiplos de cuatro:

`4, 8, 12, 16, 20, 24, 32, 40, 48px`

- Separación interna de controles: `8–12px`.
- Separación entre campos: `20px`.
- Padding de panel: `24px` en escritorio, `16–20px` en móvil.
- Separación entre regiones principales: `24–32px`.

### Forma y elevación

- Radio pequeño: `6px`.
- Radio de control: `10px`.
- Radio de panel: `14px`.
- Píldoras solo para estados cortos.
- Sombra pequeña: exclusivamente para separar superficies del lienzo.
- Sombra media: reservada para modales y toasts.

## 5. Componentes

### Navegación principal

- Escritorio: barra lateral azul tinta, persistente y con tres destinos.
- Tableta y móvil: barra superior con navegación horizontal desplazable.
- El destino activo combina fondo, contraste y `aria-current="page"`.
- El orden y los nombres permanecen iguales entre vistas.

### Encabezado de página

Incluye eyebrow contextual, título, descripción breve y una única acción primaria. En móvil, la acción ocupa el ancho disponible y se coloca después del texto.

### Franja de indicadores

Los cuatro indicadores comparten una sola superficie con divisores. Cada indicador mantiene numeral, etiqueta y contexto en líneas independientes. En 820px pasa a dos columnas; en 620px, a una.

### Fila de vehículo

Orden de lectura:

1. Placa.
2. Año, marca y modelo.
3. VIN y kilometraje.
4. Estado de verificación.
5. Cantidad de eventos.

La fila completa es activable con ratón, `Enter` o barra espaciadora. El VIN puede truncarse en listados, pero siempre está disponible completo dentro del expediente.

### Estado

Los badges incluyen punto, texto y color. Estados actuales:

- Verificado: turquesa.
- Pendiente: ámbar.
- Conflicto o error: rojo.

### Línea de tiempo

Los eventos se presentan en orden cronológico inverso. Título, vehículo, fecha y proveedor son bloques separados. En el expediente se añaden descripción, kilometraje, costo, tipo y estado de verificación visible.

### Formularios

- Todas las entradas tienen etiqueta persistente.
- Los campos obligatorios se identifican visualmente.
- La validación nativa se activa antes de enviar.
- Errores de API se presentan en un resumen enfocable dentro del formulario.
- El botón de envío comunica progreso y se desactiva durante la petición.
- Los contratos y nombres de payload permanecen sin cambios.

### Modales

- `role="dialog"`, `aria-modal="true"` y título asociado.
- El foco entra al primer campo y queda contenido dentro del modal.
- `Escape`, botón cerrar y clic en el fondo cierran la ventana.
- Durante el envío, el modal permanece abierto hasta recibir respuesta.
- Al cerrar, el foco vuelve al control que abrió el modal.
- En móvil se comportan como una hoja inferior de altura limitada.

### Feedback

- Cargas superiores a 300ms reservan espacio mediante skeletons.
- Estados vacíos explican qué ocurrió y qué acción sigue.
- Toasts confirman resultados; los errores de formulario permanecen junto al contexto.
- Botones deshabilitados conservan su etiqueta y no dependen solo del color.

## 6. Responsive

| Ancho | Comportamiento |
| --- | --- |
| `≥ 1100px` | Sidebar persistente y contenido en dos columnas |
| `821–1099px` | Sidebar reducida y actividad bajo el listado |
| `621–820px` | Navegación superior y métricas en dos columnas |
| `391–620px` | Una columna, acciones de ancho completo y formularios apilados |
| `≤ 390px` | Etiquetas compactas y acciones de modal apiladas |

No se ocultan acciones esenciales ni se desactiva el zoom. El ancho mínimo soportado es 320px y los objetivos interactivos mantienen al menos 44px.

## 7. Accesibilidad

- Contraste objetivo: 4.5:1 para texto normal y 3:1 para texto grande, iconos y bordes esenciales.
- Foco visible global de 3px con separación externa.
- Enlace de salto al contenido al inicio del documento.
- Regiones y títulos asociados con semántica nativa.
- Tarjetas activables por teclado y con nombre accesible descriptivo.
- Estados dinámicos anunciados mediante `aria-live` y `aria-busy`.
- Etiquetas persistentes, ayudas asociadas y errores enfocables.
- El color se acompaña siempre con texto y forma.
- `prefers-reduced-motion` elimina animaciones y desplazamiento suave.

## 8. Movimiento

- Feedback y hover: `160ms`.
- Entrada de vista y modal: `240ms`.
- Propiedades animadas: `opacity` y `transform`.
- No se animan dimensiones, posición de flujo ni contenido crítico.
- Hover solo se aplica en dispositivos que realmente lo soportan.

## 9. Voz y contenido

- Español dominicano claro y profesional.
- Frases directas, sin promesas comerciales inventadas.
- “Expediente” para el conjunto verificable; “evento” para una entrada histórica.
- “Pendiente” no implica fraude: indica que la evidencia aún no está validada.
- Fechas, kilometraje, costos y estados nunca se truncan.

## 10. Mapa de implementación

- `wwwroot/index.html`: estructura semántica, etiquetas, diálogos y regiones.
- `wwwroot/styles.css`: tokens, componentes, responsive y movimiento.
- `wwwroot/app.js`: renderizado, navegación, estados, foco y llamadas existentes.
- `docs/proposals/`: tres exploraciones visuales del dashboard.

No se modifican `Program.cs`, `Domain/`, `Infrastructure/`, rutas API, modelos, reglas de integridad ni persistencia.
