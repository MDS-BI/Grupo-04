# Grupo-04 · Prueba `implementation-test`

**Origen de la rama:** `main` en el commit 6c4d077 del 29/11/2026 04:14
**Features a implementar (6), en este orden:**

   1. `specs/001-crm-module`
   2. `specs/001-erp-base-module`
   3. `specs/002-crm-ui-refresh`
   4. `specs/003-crm-campanas`
   5. `specs/004-ticket-postventa`
   6. `specs/005-crm-ui-polish`
**Código quitado:** index.html, src, tests

## Qué estamos comprobando

Si los specs del grupo están bien escritos, la IA debería reconstruir su MVP **sin ver el código
original**. Lo que salga es una medida directa de la calidad de `spec.md`, `plan.md`, `tasks.md` y
`data-model.md`:

- Si la app resultante se parece al MVP del grupo, los specs son suficientes.
- Si sale algo pobre o distinto, el MVP dependía de código hecho a mano o del template, y no de los specs.

## Pasos (en esta carpeta)

1. Instala las dependencias: `npm install`
2. Abre el agente: `opencode`
3. Revisa que los specs queden bien marcados para Speckit. Dentro de OpenCode, ejecuta:
   `/speckit.analyze` (solo lee y reporta inconsistencias entre spec, plan y tasks; no cambia nada)
4. Implementa desde cero **cada feature, en el orden de la lista**. Como en esta rama no hay
   código, también hay que regenerar el módulo base (`001`). Por cada feature:
   - Indica la feature activa. Por ejemplo, pide «Trabaja sobre la feature specs/<carpeta>», o
     antes de abrir `opencode` define la variable (en PowerShell: `$env:SPECIFY_FEATURE="<carpeta>"`).
   - Ejecuta `/speckit.implement`.
   - Las tareas ya marcadas `[X]` vienen de la implementación original del grupo. Pídele al agente
     que implemente **todas** las tareas, porque en esta rama no hay código.
   - Haz un commit al terminar cada feature (`git commit -am "implement: <carpeta>"`), para dejar
     registro de qué produjo cada spec.
5. Prueba la app: `npm run dev` y abre la URL que muestra Vite.
6. Anota en `RESULTADO_PRUEBA.md` lo que observes: qué historias funcionan, cuáles no, y en qué
   punto el spec resultó ambiguo.

> **Nota para el grupo:** esta rama la creó el equipo docente para la presentación. Por favor, no
> hagan commits en ella; sigan trabajando en `main`.
