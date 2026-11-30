# Contrato de API de dominio

**Feature**: `003-crm-campanas` | **Alcance**: `src/campaign-rules.js` y `src/opportunity-pricing.js` | **Modelo**: [../data-model.md](../data-model.md)

Estos módulos son **puros**: no leen `localStorage`, no tocan el DOM, no usan `Date.now()` ni `Math.random()` y no mutan sus entradas. La fecha (`today`) y la fuente aleatoria (`random`) se inyectan. La vista previa y la confirmación invocan exactamente las mismas funciones.

## Tipos compartidos

```js
/** @typedef {'directo'|'codigo'|'dinamica'} Mechanism */
/** @typedef {'partida'|'oportunidad'} Scope */
/** @typedef {'porcentaje'|'fijo'} DiscountType */
/** @typedef {'reservado'|'consumido'|'liberado'} UsageState */
/** @typedef {'futura'|'vigente'|'finalizada'|'deshabilitada'} CampaignStatus */

/**
 * @typedef {Object} RuleError
 * @property {string} code      // código estable, ver §5
 * @property {string} field     // campo o entidad afectada
 * @property {string} message   // texto en español para el usuario
 */

/**
 * @typedef {Object} Evaluation
 * @property {boolean} valid
 * @property {RuleError[]} errors
 * @property {RuleError[]} conflicts
 * @property {BenefitAvailability[]} candidates
 * @property {Object<string, {total:number|null, reserved:number, consumed:number, available:number|null}>} availability
 */
```

## 1. `src/campaign-rules.js`

### 1.1 Normalización y estado

```js
normalizeCampaignCode(value: unknown): string
```
Recorta, colapsa espacios internos y convierte a mayúsculas. `null`, `undefined` y no strings producen `''`. Es la misma normalización para códigos de campaña y de canje.

```js
campaignStatus(campaign: Campaign, today: string): CampaignStatus
```
`today` es `YYYY-MM-DD` local. Las fechas son inclusivas: `endsAt === today` sigue siendo `vigente`. `enabled === false` gana sobre cualquier fecha.

```js
benefitAvailability(input: {
  benefit: Benefit,
  entityId: string,
  usages: Usage[],
  participations: Participation[]
}): {
  total: number|null,
  reserved: number,
  consumed: number,
  available: number|null,
  participationsUsed: number,
  participationsRemaining: number|null
}
```
Cuenta `reservado + consumido`, filtra por `entityId` cuando corresponde y excluye `liberado`. `null` en el límite significa «sin límite».

`participationsRemaining` usa `limits.maxParticipationsPerClient` y devuelve `null` cuando el beneficio no es `dinamica`. `evaluarCondiciones` devuelve `PARTICIPATION_LIMIT_REACHED` cuando `participationsRemaining === 0`.

### 1.2 Validación de campañas y beneficios

```js
validateCampaign(payload: CampaignInput, context: {
  campaigns: Campaign[],
  today?: string,
  currentId?: string
}): { valid: boolean, errors: RuleError[], value?: Campaign }
```

Reglas obligatorias:

| Regla | Error |
|---|---|
| `code` no vacío y único tras `normalizeCampaignCode`, excluyendo `currentId` | `CAMPAIGN_CODE_REQUIRED`, `CAMPAIGN_CODE_DUPLICATE` |
| `name` recortado, 1–120 | `CAMPAIGN_NAME_REQUIRED`, `CAMPAIGN_NAME_TOO_LONG` |
| `startsAt` y `endsAt` son fechas reales | `CAMPAIGN_DATE_INVALID` |
| `endsAt >= startsAt` | `CAMPAIGN_DATE_ORDER` |
| `compatibleCampaignIds` existen, no se auto-referencian y son recíprocos | `CAMPAIGN_COMPAT_UNKNOWN`, `CAMPAIGN_COMPAT_SELF`, `CAMPAIGN_COMPAT_ASYMMETRIC` |

```js
validateBenefit(payload: BenefitInput, context: {
  campaigns: Campaign[],
  benefits: Benefit[],
  currentId?: string
}): { valid: boolean, errors: RuleError[], value?: Benefit }
```

| Regla | Error |
|---|---|
| `campaignId` existe | `BENEFIT_CAMPAIGN_UNKNOWN` |
| `mechanism ∈ {directo, codigo, dinamica}` | `BENEFIT_MECHANISM_INVALID` |
| `codigo` exige `redemptionCode` único global normalizado | `BENEFIT_CODE_REQUIRED`, `BENEFIT_CODE_DUPLICATE` |
| `directo` y `dinamica` no llevan `redemptionCode` | `BENEFIT_CODE_NOT_ALLOWED` |
| `scope ∈ {partida, oportunidad}` | `BENEFIT_SCOPE_INVALID` |
| `porcentaje`: entero 1–100 | `BENEFIT_PERCENT_RANGE` |
| `fijo`: entero > 0 | `BENEFIT_FIXED_RANGE` |
| `priority` entero ≥ 0 | `BENEFIT_PRIORITY_INVALID` |
| `limits.total` y `limits.perClient` son `null` o enteros > 0 | `BENEFIT_LIMIT_INVALID` |
| `dinamica`: `limits.maxParticipationsPerClient` es entero ≥ 1; en `directo`/`codigo` debe ser `null` | `BENEFIT_PARTICIPATION_LIMIT_INVALID` |
| `eligibility.productIds` es arreglo de strings no vacíos | `BENEFIT_ELIGIBILITY_INVALID` |
| `eligibility.clientCategories` es subconjunto válido | `BENEFIT_CATEGORY_INVALID` |

```js
validateDynamic(benefit: BenefitInput): { valid: boolean, errors: RuleError[] }
```

| Regla | Error |
|---|---|
| Al menos un resultado | `DYNAMIC_EMPTY` |
| Cada `weight > 0` | `DYNAMIC_WEIGHT_INVALID` |
| Suma exactamente `100` (tolerancia `0`) | `DYNAMIC_WEIGHT_SUM` |
| Resultado con `prize = true` exige `type` y `value` válidos | `DYNAMIC_PRIZE_INVALID` |
| Resultado con `prize = false` no lleva `type` ni `value` | `DYNAMIC_NO_PRIZE_INVALID` |

### 1.3 Evaluación de una selección

```js
evaluarCondiciones(input: {
  today: string,
  entity: Entity,
  document?: Document | null,
  lines: Line[],
  selection: Selection,          // { discounts: DiscountDraft[] }
  campaigns: Campaign[],
  benefits: Benefit[],
  usages: Usage[],
  participations: Participation[],
  discountBeingEdited?: string | null
}): Evaluation
```

Para cada beneficio del catálogo, la salida indica:

- `eligible`: campaña `vigente`, cliente en `clientCategories`, producto/partida compatible y cupo disponible.
- `reason`: si no es elegible, uno de `CAMPAIGN_NOT_ACTIVE`, `CLIENT_NOT_ELIGIBLE`, `PRODUCT_NOT_ELIGIBLE`, `BENEFIT_LIMIT_REACHED`, `PARTICIPATION_LIMIT_REACHED`, `BENEFIT_CONFLICT`.
- `availability`: saldo global y por cliente según §1.1.
- `conflicts`: pares de beneficios incompatibles o beneficio manual sin `allowsManualDiscount`.

Reglas de compatibilidad:

1. Dos beneficios de la **misma campaña** son compatibles.
2. Dos beneficios de **campañas distintas** son compatibles solo si ambas campañas se incluyen mutuamente en `compatibleCampaignIds`.
3. Un descuento `manual` exige `allowsManualDiscount = true` en **todas** las campañas de los beneficios aplicados.
4. El mismo beneficio no puede repetirse en la misma partida. Un beneficio de alcance `partida` sí puede aplicarse a distintas partidas, con un uso por cada una.
5. Al editar una reserva existente, `discountBeingEdited` se excluye del saldo ocupado antes de evaluar la selección completa.

La función **no elige** por el usuario: devuelve conflictos y la UI exige confirmación explícita.

### 1.4 Sorteo determinista

```js
resolverDinamica(benefit: Benefit, random: number): {
  outcomeId: string,
  label: string,
  prize: boolean,
  type?: DiscountType,
  value?: number
}
```

- `random ∈ [0, 1)`. Valores fuera de rango se normalizan con `Math.min(Math.max(random, 0), 0.999999999999)`.
- Se recorre la suma acumulada de `weight` en el orden declarado.
- `random = 0` devuelve el primer resultado. Un valor cercano a `1` devuelve el último.
- El resultado se persiste con la participación; una recarga devuelve el mismo resultado y no vuelve a sortear.

## 2. `src/opportunity-pricing.js`

```js
calcularOferta(input: {
  lines: Line[],
  discounts: DiscountDraft[],
  benefits: Benefit[],
  campaigns: Campaign[],
  entity: Entity,
  today: string
}): {
  valid: boolean,
  baseAmount: number,
  totalAmount: number,
  lineDetails: Array<{
    lineId: string,
    description: string,
    quantity: number,
    unitPrice: number,
    baseAmount: number,
    discountTotal: number,
    finalAmount: number,
    steps: DiscountStep[]
  }>,
  discountDetails: DiscountStep[],
  errors: RuleError[],
  rejections: RuleError[]
}
```

```js
/** @typedef {Object} DiscountStep
 * @property {string} discountId
 * @property {string|null} lineId
 * @property {'campana'|'manual'} source
 * @property {Scope} scope
 * @property {DiscountType} type
 * @property {number} value
 * @property {number} baseBefore
 * @property {number} amount
 * @property {number} baseAfter
 * @property {number} order
 */
```

### 2.1 Algoritmo obligatorio

1. Validar partidas: `quantity` entero > 0, `unitPrice` entero ≥ 0, descripción no vacía. Si hay errores, `valid = false` y `totalAmount = 0`.
2. `baseAmount = Σ(quantity × unitPrice)`.
3. Ordenar los descuentos de alcance `partida` por `priority` ascendente y, en empate, por `benefitId` o `id` ascendente.
4. Aplicar cada descuento de partida sobre el saldo de **su** partida.
5. Ordenar los descuentos de alcance `oportunidad` con el mismo criterio y aplicarlos sobre el saldo global restante.
6. Porcentaje: `amount = roundHalfUp(baseBefore × value / 100)`, con `roundHalfUp` = `Math.floor(x + 0.5)` para `x ≥ 0`.
7. Fijo: `amount = value`, una vez por partida elegible o una vez por oportunidad. Si `value > baseBefore` o `baseBefore === 0`, se rechaza con `DISCOUNT_EXCEEDS_BALANCE` / `DISCOUNT_ZERO_BALANCE` y no se aplica.
8. Nunca producir `amount < 0` ni `baseAfter < 0`. El 100 % de un saldo positivo deja `baseAfter = 0`.
9. `totalAmount = baseAmount − Σ(amount)`; entero ≥ 0.
10. Los descuentos rechazados se devuelven en `rejections`; no alteran el total.

### 2.2 Ejemplos de aceptación

| Caso | Entrada | Salida |
|---|---|---|
| Base | 2 × $50.000 + 1 × $20.000 | `baseAmount = 120000` |
| Descuento de partida 10 % | Sobre compresores ($100.000) | `amount = 10000` |
| General fijo | $5.000 sobre el total | `amount = 5000`, `totalAmount = 105000` |
| Fijo excesivo | $110.001 | `DISCOUNT_EXCEEDS_BALANCE`; total sin ese descuento |
| Redondeo sucesivo | Dos 10 % sobre $105 | `11` y `9`; `totalAmount = 85` |
| Precio cero | Partida con `unitPrice = 0` | Válida; descuento sobre ella se rechaza por saldo cero |
| Cantidad inválida | `quantity = 0` o `1.5` | `valid = false`, error junto al campo |

## 3. Invariantes de pureza

- Sin acceso a `localStorage`, `document`, `window`, `Date.now()` ni `Math.random()`.
- Sin mutación de `lines`, `discounts`, `benefits`, `campaigns`, `usages` ni `participations`.
- Orden determinista en todos los arreglos de salida.
- Todos los importes son enteros seguros (`Number.isSafeInteger`) y ≥ 0.
- Los textos de `RuleError.message` son aptos para mostrarse al usuario; el `code` es el contrato para pruebas.

## 4. Integración con almacenamiento

El componente de UI:

1. Llama a `calcularOferta` y `evaluarCondiciones` para la vista previa.
2. Envía el borrador completo, `operationId` y `expectedRevision` a la operación de almacenamiento.
3. La operación de almacenamiento relee los datos vigentes dentro del bloqueo, vuelve a llamar a las mismas funciones y solo escribe si el resultado coincide con la intención del borrador.
4. Si el recálculo produce un error o un total distinto, se rechaza y se devuelve el motivo; la UI conserva el borrador.

Ver [storage-v5.md](storage-v5.md) §4.

## 5. Códigos de error estables

| Código | Uso |
|---|---|
| `CAMPAIGN_CODE_REQUIRED`, `CAMPAIGN_CODE_DUPLICATE` | Validación de campaña |
| `CAMPAIGN_NAME_REQUIRED`, `CAMPAIGN_NAME_TOO_LONG` | Validación de campaña |
| `CAMPAIGN_DATE_INVALID`, `CAMPAIGN_DATE_ORDER` | Validación de campaña |
| `CAMPAIGN_COMPAT_UNKNOWN`, `CAMPAIGN_COMPAT_SELF`, `CAMPAIGN_COMPAT_ASYMMETRIC` | Compatibilidad |
| `BENEFIT_*` | Validación de beneficio |
| `DYNAMIC_*` | Validación de dinámica |
| `CLIENT_NOT_ELIGIBLE`, `PRODUCT_NOT_ELIGIBLE`, `CAMPAIGN_NOT_ACTIVE` | Elegibilidad |
| `BENEFIT_LIMIT_REACHED`, `PARTICIPATION_LIMIT_REACHED` | Cupos |
| `BENEFIT_CONFLICT`, `MANUAL_NOT_COMPATIBLE` | Combinación |
| `DISCOUNT_EXCEEDS_BALANCE`, `DISCOUNT_ZERO_BALANCE`, `DISCOUNT_INVALID_VALUE` | Cálculo |
| `LINE_*` | Validación de partida |
| `STALE_REVISION`, `OPERATION_DUPLICATE`, `STORAGE_QUOTA`, `STORAGE_CORRUPT`, `LOCK_UNAVAILABLE` | Persistencia |

Los códigos no cambian sin actualizar este contrato y las pruebas que los verifican.
