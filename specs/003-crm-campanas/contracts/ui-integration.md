# Contrato de integración de interfaz

**Feature**: `003-crm-campanas` | **Alcance**: `index.html`, `src/app.js`, componentes de campañas y de oportunidad | **Base visual**: [../../002-crm-ui-refresh/spec.md](../../002-crm-ui-refresh/spec.md)

Este contrato fija los ids, clases y atributos que comparten la interfaz y las pruebas. Los selectores existentes de `001`, `002`, `004` y `005` no cambian.

## 1. Navegación y vista

| Elemento | Contrato |
|---|---|
| Vista | `#view-campaigns`, clase `view view--standard`, `aria-labelledby="campaigns-heading"` |
| Título | `#campaigns-heading` — «Campañas» |
| Botón de navegación | `#nav-campaigns`, `data-module="campaigns"`, clase `nav-module` |
| Etiqueta del botón | `#nav-campaigns-label` — «Campañas» |
| Ruta hash | `#/campaigns` (el shell también acepta `#campaigns`) |
| Registro | `VIEW_IDS.campaigns = 'view-campaigns'`; `availableViews()` incluye `campaigns` |
| Estado activo | Se aplica la misma clase y lógica de `syncNavState` que el resto de módulos |
| Móvil | El botón se integra en el menú existente y respeta `aria-expanded`/`aria-controls` |

La vista reutiliza las tarjetas, la grilla de formulario, los mensajes y los estados vacíos de `002`/`005`. No redefine tokens globales.

## 2. Catálogo de campañas

| Elemento | Contrato |
|---|---|
| Contenedor | `#campaign-list` |
| Cuerpo | `#campaign-list-items` |
| Vacío | `#campaign-empty` con título «No hay campañas registradas» y acción «Crear campaña» |
| Fila/tarjeta | `[data-campaign-id]` con `data-campaign-status="futura|vigente|finalizada|deshabilitada"` |
| Código | `.campaign-code` |
| Nombre | `.campaign-name` |
| Vigencia | `.campaign-dates` con formato local `dd-mm-aaaa` |
| Beneficios | `.campaign-benefits`, cada uno con `[data-benefit-id]` |
| Saldo resumido | `.campaign-availability` con `data-available` (entero o `null`) |
| Acción editar | `button[data-action="edit-campaign"]` |
| Acción desactivar | `button[data-action="toggle-campaign"]` con `aria-pressed` |

El estado se muestra con **texto y color**: «Vigente», «Futura», «Finalizada», «Deshabilitada». El color nunca es la única señal.

## 3. Formulario de campaña y beneficios

| Elemento | Contrato |
|---|---|
| Formulario | `#campaign-form` |
| Modo | `data-mode="create|edit"` |
| ID oculto | `#campaign-id` |
| Código | `#campaign-code` con `aria-describedby="error-campaign-code"` |
| Nombre | `#campaign-name` |
| Descripción | `#campaign-description` |
| Inicio / fin | `#campaign-starts-at`, `#campaign-ends-at` |
| Habilitada | `#campaign-enabled` (`checkbox`) |
| Compatibilidad con manuales | `#campaign-allows-manual` |
| Campañas compatibles | `#campaign-compatible` (grupo de checkboxes con `data-campaign-id`) |
| Mensaje | `#campaign-message` con `role="status"` y `aria-live="polite"` |
| Errores | `#error-campaign-{code|name|startsAt|endsAt|compatible}` |
| Guardar | `#campaign-submit` |
| Cancelar edición | `#campaign-cancel-edit` |

| Elemento de beneficio | Contrato |
|---|---|
| Editor | `#benefit-editor` |
| Lista | `#benefit-list-items`, cada fila `[data-benefit-id]` |
| Nombre | `#benefit-name` |
| Mecanismo | `#benefit-mechanism` (`directo|codigo|dinamica`) |
| Código de canje | `#benefit-code` visible solo con `codigo` |
| Alcance | `#benefit-scope` (`partida|oportunidad`) |
| Tipo | `#benefit-type` (`porcentaje|fijo`) |
| Valor | `#benefit-value` |
| Prioridad | `#benefit-priority` |
| Cupo total | `#benefit-limit-total` |
| Cupo por cliente | `#benefit-limit-per-client` |
| Elegibilidad por producto | `#benefit-product-ids` |
| Permitir partidas sin referencia | `#benefit-allow-unreferenced` |
| Categorías de cliente | `#benefit-client-categories` |
| Resultados de dinámica | `#benefit-outcomes`, cada uno `[data-outcome-id]` con `data-prize` |
| Añadir resultado | `#benefit-add-outcome` |
| Suma de pesos | `#benefit-weight-total` |
| Guardar beneficio | `#benefit-submit` |
| Errores | `#error-benefit-{...}` |

## 4. Obtención de beneficios

| Elemento | Contrato |
|---|---|
| Formulario | `#redeem-form` |
| Cliente | `#redeem-entity` (selector de clientes existente) |
| Mecanismo | `#redeem-mechanism` (`codigo|dinamica`) |
| Código | `#redeem-code` visible con `codigo` |
| Beneficio de dinámica | `#redeem-benefit` visible con `dinamica` |
| Participar / canjear | `#redeem-submit` |
| Resultado | `#redeem-result` con `role="status"` y `aria-live="polite"`; solo se llena tras confirmar |
| Resultado sin premio | `#redeem-result[data-result="no-prize"]` — «Sin beneficio» |
| Error | `#redeem-message` con `role="alert"` |
| Disponibilidad | `#benefit-availability` con `[data-benefit-id]` y `[data-usage-state]` |

Reglas de interacción:

- El resultado no se muestra antes de que la escritura se confirme.
- Un rechazo conserva cliente, código y selección, y explica la causa.
- Recargar la vista muestra el mismo resultado confirmado y no repite el sorteo.
- El botón se deshabilita mientras la operación está en curso para evitar doble clic.

## 5. Editor de partidas dentro de Oportunidades

| Elemento | Contrato |
|---|---|
| Punto de montaje | `#opportunity-commercial` dentro de `#document-form`; solo visible con `isCrmProfile(getConfig())` |
| Editor | `#opportunity-lines` |
| Lista | `#line-list`, cada fila `[data-line-id]` |
| Añadir | `#line-add` |
| Descripción | `#line-description` |
| Producto | `#line-product-id` |
| Cantidad | `#line-quantity` |
| Precio unitario | `#line-unit-price` |
| Base de la partida | `.line-base` con `data-line-base` |
| Eliminar | `button[data-action="remove-line"]` |
| Vacío | `#line-empty` — «Agrega al menos una partida» |
| Errores | `#error-line-{description|quantity|unitPrice}` |
| Base total | `#offer-base-amount` (`output`) |
| Descuento total | `#offer-discount-total` (`output`) |
| Total final | `#offer-total-amount` (`output`) |
| Vista previa | `#offer-preview` |
| Desglose | `#offer-breakdown`, con `.offer-step[data-source][data-scope]` |

Campos de solo lectura en el perfil CRM: `#totalAmount`, `#offer-base-amount`, `#offer-discount-total` y `#offer-total-amount`. Los campos base `#quantity`, `#subtotal`, `#discount` y `#taxAmount` permanecen ocultos y sin cambios. El formulario genérico conserva su comportamiento actual.

## 6. Selección de beneficios y conflictos

| Elemento | Contrato |
|---|---|
| Panel | `#opportunity-offer` |
| Beneficios elegibles | `#offer-benefit-list`, cada uno `[data-benefit-id]` con `data-scope` y `data-available` |
| Beneficio no elegible | `[data-eligible="false"]` con `aria-disabled="true"` y motivo visible |
| Descuento manual | `#manual-discount-form`, `#manual-discount-reason`, `#manual-discount-value` |
| Conflicto | `#offer-conflicts` con `role="alert"` y una entrada por par |
| Confirmar selección | `#offer-apply` |
| Quitar beneficio | `button[data-action="remove-benefit"]` |
| Estado vacío | `#offer-empty` — «No hay beneficios elegibles para esta oportunidad» |

Un conflicto muestra los beneficios implicados y exige una acción explícita. Nada se sustituye automáticamente. Un beneficio de alcance `partida` permite elegir la partida destino; si hay varias elegibles, la UI lo pide antes de aplicar.

## 7. Desglose de solo lectura en la ficha

| Elemento | Contrato |
|---|---|
| Contenedor | `#opportunity-offer-breakdown` en `#opportunity-detail-body` |
| Función | `renderOfferBreakdown(container, offer)` reutilizada desde `offer-breakdown.js` |
| Pasos | `.offer-step` con `data-source="campana|manual"`, `data-scope`, `data-type` |
| Texto por paso | Origen, mecanismo, alcance, tipo, valor, monto descontado y saldo resultante |
| Totales | Base, descuentos y total final, con formato CLP |
| Vacío | «Sin descuentos aplicados» |
| Condiciones congeladas | Se muestran desde `conditionsSnapshot`, no desde el catálogo vigente |
| Registro depurado | «Referencia histórica» sin datos de contacto |

La ficha, el listado, el tablero y el panel leen el mismo `Document.totalAmount`. La ficha no recalcula.

## 8. Estados y mensajes

| Situación | Mensaje visible | Atributo |
|---|---|---|
| Campaña guardada | «Campaña guardada correctamente.» | `#campaign-message` éxito |
| Código duplicado | «Ya existe una campaña con ese código.» | `#error-campaign-code` |
| Fecha inválida | «La fecha final debe ser igual o posterior al inicio.» | `#error-campaign-endsAt` |
| Código inexistente | «El código no existe o no está vigente.» | `#redeem-message` |
| Cliente no elegible | «El cliente no cumple las condiciones de este beneficio.» | `#redeem-message` |
| Límite alcanzado | «No quedan cupos disponibles para este beneficio.» | `#redeem-message` |
| Resultado sin premio | «Sin beneficio en esta participación.» | `#redeem-result[data-result="no-prize"]` |
| Conflicto | «Estos beneficios no pueden combinarse. Elige cuál mantener.» | `#offer-conflicts` |
| Fijo excesivo | «El descuento supera el saldo disponible.» | `#error-manual-discount-value` |
| Revisión obsoleta | «Los datos cambiaron en otra pestaña. Recarga para continuar.» | `#document-message` / `#campaign-message` |
| Sin bloqueo | «Este navegador no permite coordinar pestañas. Abre la demo en Chrome o Firefox actuales para guardar.» | banner de almacenamiento |
| Guardado correcto | «Oportunidad guardada con sus partidas y beneficios.» | `#opportunity-message` éxito |

## 9. Accesibilidad

- Todo control tiene `<label for>` o `aria-label`; los grupos de checkboxes usan `fieldset`/`legend`.
- Los errores se asocian con `aria-describedby` y `aria-invalid`.
- Los mensajes de éxito usan `role="status"`; los errores de operación usan `role="alert"`.
- El foco se mueve al primer campo inválido con `focusFirstInvalid` (patrón existente).
- El desglose es una lista semántica (`ol`/`ul`) con texto, no solo color.
- Los botones de acción tienen nombre accesible («Editar campaña FERIA», «Quitar beneficio 10 % equipos»).
- El estado «Sin límite» se anuncia como texto y no como un número inventado.
- Se conserva el foco visible y la navegación por teclado de los modales de `ui-overlay.js`.

## 10. Formato y presentación

- CLP con el formateador vigente del proyecto, sin decimales: `$105.000`.
- Porcentajes como `10 %` con espacio fino o normal consistente con `005`.
- Fechas `dd-mm-aaaa` en la interfaz; `YYYY-MM-DD` en el modelo.
- Los importes son de solo lectura en el perfil CRM y nunca se editan como texto libre.
- Las clases nuevas usan prefijos `campaign-`, `benefit-`, `line-` y `offer-` para evitar colisiones con `005`.
- No se usan estilos en línea ni hexadecimales fuera de `:root`.

## 11. Puntos de prueba estables

Las pruebas de integración pueden apoyarse en:

```text
#nav-campaigns, #view-campaigns, #campaign-list-items, #campaign-form,
#benefit-editor, #benefit-list-items, #redeem-form, #redeem-result,
#opportunity-lines, #line-list, #offer-preview, #offer-breakdown,
#offer-base-amount, #offer-total-amount, #offer-conflicts,
#opportunity-offer-breakdown
[data-campaign-id], [data-benefit-id], [data-line-id], [data-outcome-id]
[data-campaign-status], [data-usage-state], [data-scope], [data-source]
[data-eligible], [data-result], [data-line-base]
```

Estos selectores son contrato: si cambian, se actualizan la interfaz, las pruebas y este documento en la misma tarea.
