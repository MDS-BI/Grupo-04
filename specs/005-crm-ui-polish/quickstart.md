# Guía de validación: pulido visual y consistencia del CRM

**Feature**: `005-crm-ui-polish` | **Fecha**: 2026-11-29 | **Especificación**: [spec.md](spec.md) | **Contrato**: [contracts/ui-polish.md](contracts/ui-polish.md)

Esta guía prueba el resultado de punta a punta. No contiene código de implementación: describe qué hacer, qué mirar y qué debe ocurrir.

## 1. Requisitos previos

- Node.js y las dependencias ya instaladas (`npm ci` si el entorno está limpio).
- Navegador moderno con herramientas de desarrollo (Chrome o Firefox actuales).
- Resolución de escritorio de al menos 1280 × 800; se recomienda 1366 × 768 para la prueba del formulario.
- Una copia de seguridad o un perfil de navegador limpio si se va a cargar datos de demostración.

## 2. Comandos

```bash
npm run dev          # servidor de desarrollo (Vite)
npm test -- --run    # suite completa en una pasada
npm run lint         # ESLint
npm run format:check # Prettier
npm run build        # compilación de producción
```

URL esperada del servidor de desarrollo: la que imprime Vite (por defecto `http://localhost:5173`).

## 3. Preparación de datos

Con la aplicación vacía:

1. Crear al menos **tres clientes** con nombres de distinta longitud, uno de ellos largo (por ejemplo, `Agroindustrial del Sur SpA`).
2. Crear **cinco oportunidades** distribuidas así: una en *Nueva*, una en *Contactada*, una en *Propuesta*, una en *Negociación* y una *Ganada*; opcionalmente una *Perdida*.
3. Asignar montos distintos: por ejemplo `$3.200.000`, `$8.500.000` y `$12.400.000`.
4. Crear **tres actividades**: una completada, una pendiente con vencimiento futuro y una con vencimiento pasado (vencida).
5. Crear **tres tickets** con prioridades Alta, Media y Baja, y estados distintos (`En espera`, `En proceso`, `Resuelto`).
6. Dejar al menos un **seguimiento vencido** y un **ticket vencido de SLA** para probar los KPIs críticos.

> Si el equipo usa la carga de demostración de `004`, hacerlo de forma explícita. La aplicación no debe cargar datos sola.

## 4. Escenario 1 — Contraste, buscador, menú y ancho

**US-UI-01 · `FR-UI-001…006` · `SC-UI-001…004`**

1. Abrir el Panel y hacer clic en *Panel* en el menú lateral.
2. Inspeccionar el ítem activo: texto blanco, peso 600, fondo `#0F766E`; medir contraste con el inspector (≥ 4.5:1).
3. Ir a Tickets y revisar *Nuevo ticket*; repetir el hover y el foco con Tab. El texto debe seguir blanco y el contraste ≥ 4.5:1.
4. Enfocar el buscador de la cabecera: fondo `#111827`, borde `1px solid #334155`, texto `#F8FAFC`, placeholder `#94A3B8` y anillo de foco claro.
5. Recorrer el menú lateral: *Clientes*, *Oportunidades*, *Panel*, *Tickets* y *Actividades* deben verse en formato oración, 14 px y peso 500. Ninguno debe aparecer en mayúsculas.
6. Abrir Clientes, Tickets y Actividades en 1280 px: el contenido ocupa el ancho disponible, sin quedar encajonado a la izquierda. En Clientes y Actividades el ancho se detiene en 1200 px; en Tickets llega al 100 %.
7. Repetir el punto 3 y 4 en tema oscuro del sistema operativo. El contraste debe mantenerse.

**Resultado esperado**: ningún texto oscuro sobre verde; buscador integrado; menú homogéneo; contenedores anchos.

## 5. Escenario 2 — Embudo comercial

**US-UI-02 · `FR-UI-007…011` · `SC-UI-005…007`**

1. Ir al Panel y ubicar el *Embudo comercial*.
2. Observar una tarjeta con datos completos. Debe leerse en cuatro líneas separadas: título, cliente, monto y `Cierre: … · Responsable`.
3. Verificar la jerarquía: título 14/600 claro, cliente 13 atenuado, monto 14/600, cierre 12 más atenuado.
4. Revisar el contorno: un solo borde alrededor de la tarjeta; el selector *Mover a…* dentro del mismo contenedor.
5. Forzar un título largo y un cliente largo (o reducir la ventana a 1024 px). El texto debe partirse entre palabras, nunca dentro de una palabra (`Agroindu-strial` no debe aparecer).
6. Contar los bordes superiores: cada columna tiene una franja de 3 px. Azul en *Nueva*, *Contactada* y *Propuesta*; ámbar en *Negociación*; verde en *Ganada*; rojo en *Perdida*.
7. Mover una oportunidad con *Mover a…* y comprobar que el cambio de etapa sigue funcionando.

**Resultado esperado**: tarjetas legibles, un solo borde, franjas semánticas y comportamiento intacto.

## 6. Escenario 3 — Resumen del embudo y KPIs

**US-UI-03 · `FR-UI-012…016` · `SC-UI-008…011`**

1. Bajar hasta el resumen inferior: debe existir el título *Resumen del embudo* encima de la tarjeta, visualmente separado de *Soporte*.
2. Comparar los anchos de las barras con los montos. Con `$8.500.000`, `$12.400.000` y `$3.200.000`, la de `$12.400.000` debe ocupar todo el ancho y las otras ser proporcionales; ya no deben verse iguales.
3. Verificar colores: etapas abiertas azul `#0EA5E9`, *Ganada* verde `#10B981`, *Perdida* roja `#EF4444`.
4. Revisar los tres KPIs críticos: con valor `1` deben mostrar franja izquierda roja y cifra en rojo; al dejarlos en `0` deben volver al estilo neutro.
5. Leer las cifras: `50%`, `66.7%` sin espacio antes del símbolo; `80.0 h` con unidad; `4.0 / 5` con separador espaciado.
6. Vaciar las oportunidades (o usar un perfil limpio) y confirmar que el resumen no muestra barras absurdas ni `NaN`.

**Resultado esperado**: sección identificable, proporciones correctas, sin ambigüedad de color y formatos consistentes.

## 7. Escenario 4 — Tickets

**US-UI-04 · `FR-UI-017…021` · `SC-UI-012…014`**

1. Abrir Tickets: *Nuevo ticket* debe estar en la esquina superior derecha, junto al título.
2. Verificar los filtros: etiqueta encima de cada selector (Estado, Prioridad, Técnico, Orden) y los cuatro más *Limpiar filtros* en una sola fila en 1280 px.
3. Revisar la tabla: folio `TKT-2026-0003` completo en una línea; técnico y prioridad sin cortes; badges de estado completos (`En espera`, `En proceso`, `Resuelto`).
4. Comprobar la columna Asunto: mantiene un ancho legible y puede envolver sin empujar al resto.
5. Reducir el ancho de la ventana: solo la tabla debe desplazarse horizontalmente, nunca la página.
6. Verificar las pills de prioridad: Alta roja, Media ámbar, Baja gris, con etiqueta y número.
7. Ordenar por Prioridad dos veces: el encabezado debe mostrar ↓ o ↑ según el sentido y la flecha debe invertirse.

**Resultado esperado**: filtros ordenados, cero recortes, prioridades con color y orden visible.

## 8. Escenario 5 — Formulario de Clientes

**US-UI-05 · `FR-UI-022…024` · `SC-UI-015…016`**

1. Abrir Clientes en 1366 × 768.
2. Verificar la grilla: Nombre + Código, Tipo + Próximo contacto, Correo electrónico + Teléfono; Descripción a todo el ancho.
3. Comprobar que el botón *Guardar* es visible sin desplazamiento vertical.
4. Desplegar Tipo: la primera opción debe decir `Seleccionar tipo…`, no `--`.
5. Revisar los asteriscos de los campos obligatorios: deben verse en rojo suave `#F87171`.
6. Reducir la ventana por debajo de 640 px: la grilla debe pasar a una columna sin perder campos.
7. Guardar un cliente válido y comprobar que la fila aparece y que los datos se conservan al recargar.

**Resultado esperado**: formulario compacto, guardado a la vista, placeholders descriptivos y obligatorios reconocibles.

## 9. Escenario 6 — Actividades registradas

**US-UI-05 · `FR-UI-025…028` · `SC-UI-017…018`**

1. Abrir Actividades y comparar los badges: *Completada* verde, *Pendiente* ámbar, *Vencida* roja. El texto debe leerse sin esfuerzo.
2. Verificar que el badge queda al extremo derecho del encabezado y el título al inicio.
3. Revisar las acciones: *Marcar como completada*, *Editar* y *Eliminar* como botones compactos, sin subrayado, separados por 8 px y con jerarquía visual distinta.
4. Pasar el cursor y el foco por cada acción; deben conservar contraste y foco visible.
5. Revisar los metadatos: `Reunión`, `Llamada`, `Nota`, `Correo` con mayúscula inicial y tilde.
6. Marcar una actividad como completada: el badge debe cambiar a verde y la acción debe desaparecer o quedar inutilizable.
7. Confirmar que una actividad vencida no muestra también *Pendiente*.

**Resultado esperado**: estados distinguibles, acciones jerarquizadas y ortografía consistente.

## 10. Escenario 7 — No regresión

**`NFR-UI-003`, `NFR-UI-005`, `SC-UI-019`**

1. Ejecutar `npm test -- --run`: la suite completa debe aprobar.
2. Ejecutar `npm run lint` y `npm run format:check`: sin errores.
3. Ejecutar `npm run build`: compilación correcta.
4. Crear, editar y eliminar un cliente; crear una oportunidad y moverla de etapa; crear y resolver un ticket. Todo debe seguir funcionando.
5. Recargar con datos existentes: no debe aparecer migración, advertencia ni pérdida de registros.
6. Comparar `localStorage` antes y después de los ajustes visuales: las claves y `schemaVersion` no cambian.
7. Comprobar en 390 px que la navegación, el drawer y las tarjetas de tabla siguen operativos.

## 11. Tabla de contraste para la revisión

| Elemento | Fondo | Texto | Ratio mínimo |
|---|---|---|---|
| Acción primaria | `#0F766E` | `#FFFFFF` | 4.5:1 |
| Acción primaria hover | `#115E59` | `#FFFFFF` | 4.5:1 |
| Ítem activo del menú | `#0F766E` | `#FFFFFF` | 4.5:1 |
| Buscador | `#111827` | `#F8FAFC` | 4.5:1 |
| Placeholder del buscador | `#111827` | `#94A3B8` | 4.5:1 |
| Badge Completada | `#E8F6EE` | `#0F6F3F` | 4.5:1 |
| Badge Pendiente | `#FFF8E1` | `#8A6100` | 4.5:1 |
| Badge Vencida | `#FEE2E2` | `#991B1B` | 4.5:1 |
| Cifra de KPI crítico (claro) | `#FFFFFF` | `#B42318` | 4.5:1 |
| Cifra de KPI crítico (oscuro) | `#0F1726` | `#F87171` | 4.5:1 |
| Foco en topbar | `#111827` | `#F8FAFC` | 3:1 |

## 12. Lista de comprobación final

- [ ] No hay texto oscuro sobre acción primaria ni ítem activo.
- [ ] El buscador es oscuro, con borde, texto y placeholder correctos.
- [ ] Todos los módulos del menú comparten 14 px / 500 / formato oración.
- [ ] Clientes y Actividades usan hasta 1200 px; Tickets usa el 100 %.
- [ ] Ninguna tarjeta del embudo concatena datos ni parte palabras.
- [ ] Solo hay un borde por tarjeta del embudo.
- [ ] Las seis columnas tienen su franja de 3 px.
- [ ] El resumen tiene título y barras proporcionales al monto máximo.
- [ ] *Perdida* y *Ganada* se distinguen por color.
- [ ] Los KPIs críticos solo se resaltan con valor > 0.
- [ ] Los formatos `50%`, `66.7%`, `80.0 h` y `4.0 / 5` son consistentes.
- [ ] *Nuevo ticket* está junto al título y los filtros en una fila.
- [ ] Folio, técnico, prioridad y estado se leen completos.
- [ ] La tabla se desplaza dentro de su contenedor, no la página.
- [ ] Las prioridades usan pills y el encabezado ordenado muestra flecha.
- [ ] El formulario de Clientes usa dos columnas y deja ver el guardado.
- [ ] Los selectores vacíos son descriptivos y los asteriscos son rojos.
- [ ] Completada, Pendiente y Vencida se distinguen sin leer.
- [ ] Las acciones de actividad son botones compactos y jerarquizados.
- [ ] Los tipos se leen `Reunión`, `Llamada`, `Nota`, `Correo`.
- [ ] La suite, el lint, el formato y el build pasan sin regresiones.
