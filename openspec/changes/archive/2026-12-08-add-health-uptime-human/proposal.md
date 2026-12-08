# Proposal — Uptime legible en el health de la API

Slug: add-health-uptime-human

> **Change ID:** `add-health-uptime-human`
> **Iteración:** siguiente a iter-13 (ver `openspec/config.yaml` § history)
> **Estado:** activa
> **Áreas afectadas:** nueva área `api-health`.

## Why

Intent de prueba de las integraciones de SonarCloud y Snyk sobre `apps/api`.
Hoy `GET /health` responde únicamente `{ status: "ok" }` (`apps/api/src/app.ts:31`,
cubierto por `apps/api/tests/products.test.ts:25-29` con `toEqual` exacto):
no expone ningún dato de uptime. Se necesita un cambio mínimo y trazable que
(a) añada una dependencia nueva fijada a versión exacta — para que los
sensores de calidad y seguridad tengan algo real que auditar en
`package.json`/`package-lock.json` — y (b) mejore la observabilidad básica del
servicio con un campo de uptime legible por humanos, sin tocar `apps/web` ni
el contrato de los campos existentes.

## What Changes

- **RF-01**: Añadir la dependencia `ms` a `apps/api/package.json` fijada en
  **versión exacta** (sin `^`/`~`), instalada con `npm install` dentro de
  `apps/api` para que se actualicen `apps/api/package.json` y
  `apps/api/package-lock.json`.
- **RF-02**: `GET /health` SHALL añadir el campo `uptimeHuman` (string),
  calculado a partir de `process.uptime()` (segundos → ms) formateado con
  `ms(...)` de la librería `ms` (p. ej. `"2h"`), sin cambiar ni eliminar el
  campo `status` existente.
- **RF-03**: Actualizar el test existente de health
  (`apps/api/tests/products.test.ts`, `describe("health")`) — hoy usa
  `toEqual({ status: "ok" })`, que rompería con el campo nuevo — para que
  valide `status: "ok"` y la presencia/forma de `uptimeHuman` (string no
  vacío, formato de `ms`).
- **RNF-01**: `apps/web` **no** se modifica (ningún archivo bajo `apps/web/`).
- **RNF-02**: `npm audit --audit-level=high` en `apps/api` SHALL seguir en 0
  vulnerabilidades tras instalar `ms`.
- **RNF-03**: Compatibilidad hacia atrás: cualquier consumidor que solo lea
  `status` sigue funcionando sin cambios (campo añadido, no removido ni
  renombrado).

## Capabilities

### New Capabilities

- `api-health`: comportamiento del endpoint `GET /health` de `apps/api`
  (hoy sin área propia en `specs/areas/`). Esta iteración fija su primer
  contrato: `status` + `uptimeHuman`.

### Modified Capabilities

(ninguna; no existe capability previa para el health de la API)

## Impact

- **Código**: `apps/api/src/app.ts` (handler de `/health`),
  `apps/api/package.json` y `apps/api/package-lock.json` (dependencia `ms`),
  `apps/api/tests/products.test.ts` (test de health).
- **API**: `GET /health` gana un campo (`uptimeHuman`); no hay cambio de
  método, ruta ni de los campos previos — no es un cambio **BREAKING**.
- **Dependencias**: nueva dependencia de producción `ms`, versión exacta.
- **Datos/infra**: ninguno.
- **Usuarios**: ninguno directo (endpoint operativo/observabilidad); mejora
  la legibilidad para quien consulte `/health` manualmente o desde monitoring.
- **Fuera de alcance explícito**: `apps/web`, cualquier otro endpoint de la
  API, documentación de contrato OpenAPI/swagger (no existe en el repo hoy).

```yaml
requirements:
  - id: RF-01
    title: Añadir dependencia ms en version exacta
    category: functional
    priority: must-have
    description: 'apps/api/package.json fija la dependencia ms sin rango semver, instalada con npm install dentro de apps/api para que se actualice apps/api/package-lock.json.'
    acceptance_criteria:
      - 'apps/api/package.json lista "ms" sin prefijo ^ ni ~'
      - 'apps/api/package-lock.json queda actualizado por npm install'
      - 'apps/web/package.json y apps/web/package-lock.json no cambian'
  - id: RF-02
    title: GET /health expone uptimeHuman
    category: functional
    priority: must-have
    description: 'El endpoint GET /health de apps/api añade el campo uptimeHuman calculado con la libreria ms a partir de process.uptime(), sin tocar el campo status existente.'
    acceptance_criteria:
      - 'La respuesta de GET /health incluye status: "ok" igual que hoy'
      - 'La respuesta de GET /health incluye uptimeHuman como string no vacio con formato tipo ms (ej. "2h")'
  - id: RF-03
    title: Test del nuevo campo uptimeHuman
    category: functional
    priority: must-have
    description: 'El test existente de health en apps/api/tests se actualiza para cubrir uptimeHuman en vez de un toEqual exacto que ya no aplica.'
    acceptance_criteria:
      - 'apps/api/tests/products.test.ts describe("health") verifica status y la forma de uptimeHuman'
      - 'npm test en apps/api pasa en verde'
  - id: RNF-01
    title: No tocar apps/web
    category: constraint
    priority: must-have
    description: 'El cambio se limita a apps/api; no se modifica ningun archivo bajo apps/web.'
    acceptance_criteria:
      - 'git diff no muestra cambios bajo apps/web/'
  - id: RNF-02
    title: Sin nuevas vulnerabilidades
    category: non-functional
    priority: must-have
    description: 'npm audit --audit-level=high en apps/api sigue en 0 vulnerabilidades tras anadir ms.'
    acceptance_criteria:
      - 'npm audit --audit-level=high en apps/api termina sin hallazgos high o critical'
  - id: RNF-03
    title: Compatibilidad hacia atras del contrato de health
    category: non-functional
    priority: must-have
    description: 'Los consumidores que solo leen el campo status de GET /health siguen funcionando sin cambios.'
    acceptance_criteria:
      - 'El campo status: "ok" se mantiene presente y sin renombrar en la respuesta'
```
