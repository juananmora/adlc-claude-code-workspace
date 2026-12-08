# api-health Specification

## Purpose

El endpoint `GET /health` de `apps/api` existe para que monitoring, scripts de
arranque y humanos verifiquen que el servicio está vivo; esta capability fija
su primer contrato formal: el campo `status` ya existente más un campo nuevo
de uptime legible por humanos, sin introducir un cambio BREAKING.

## Requirements

### Requirement: RF-01 Dependencia `ms` en versión exacta

`apps/api/package.json` SHALL declarar la dependencia de producción `ms`
fijada en versión exacta (sin prefijo `^` ni `~`), y `apps/api/package-lock.json`
SHALL reflejar esa instalación tras ejecutar `npm install` dentro de `apps/api`.

#### Scenario: AC-01 package.json sin rango semver

- **GIVEN** `apps/api/package.json` antes del cambio sin la dependencia `ms`
- **WHEN** se ejecuta `npm install ms@<versión-exacta> --save-exact` dentro de `apps/api`
- **THEN** `apps/api/package.json` lista `"ms": "<versión-exacta>"` sin `^` ni `~`
- Validación: `apps/api/package.json` (bloque `dependencies`) — inspección + `grep '"ms"' apps/api/package.json`.

#### Scenario: AC-02 package-lock.json actualizado

- **GIVEN** el `npm install` de RF-01 ejecutado dentro de `apps/api`
- **WHEN** se inspecciona `apps/api/package-lock.json`
- **THEN** contiene la entrada resuelta de `ms` en la misma versión exacta
- Validación: `git diff -- apps/api/package-lock.json` muestra la entrada `ms` añadida.

### Requirement: RF-02 `GET /health` expone `uptimeHuman`

`GET /health` de `apps/api` SHALL responder con el campo existente
`status: "ok"` y además con un campo `uptimeHuman` (string no vacío),
calculado a partir de `process.uptime()` (segundos convertidos a
milisegundos) formateado con la librería `ms` (por ejemplo `"2h"`), sin
eliminar ni renombrar `status`.

#### Scenario: AC-01 Respuesta con status y uptimeHuman

- **GIVEN** la aplicación `apps/api` arrancada
- **WHEN** un cliente hace `GET /health`
- **THEN** la respuesta HTTP 200 incluye `status: "ok"` y `uptimeHuman` como string no vacío
- Validación: `apps/api/tests/products.test.ts` (`describe("health")`) + `npm test` en `apps/api`.

#### Scenario: AC-02 Compatibilidad del campo `status`

- **GIVEN** un consumidor que solo lee el campo `status` de `GET /health`
- **WHEN** se despliega este cambio
- **THEN** ese consumidor sigue funcionando sin cambios porque `status` no se renombra ni se elimina
- Validación: `apps/api/src/app.ts` (handler de `/health`) — inspección del diff.

### Requirement: RF-03 Test del campo `uptimeHuman`

El test existente de health en `apps/api/tests/products.test.ts` SHALL
verificar `status: "ok"` y la presencia/forma de `uptimeHuman` (string no
vacío, formato producido por `ms`), reemplazando el `toEqual` exacto previo
que solo admitía `{ status: "ok" }`.

#### Scenario: AC-01 Suite de tests en verde

- **GIVEN** el test de health actualizado para esperar `status` y `uptimeHuman`
- **WHEN** se ejecuta `npm test` en `apps/api`
- **THEN** la suite completa pasa en verde, incluido el test de health
- Validación: comando `npm test` (workspace `apps/api`).

### Requirement: RNF-01 `apps/web` no se modifica

Este cambio SHALL limitarse a `apps/api`; ningún archivo bajo `apps/web/`
SHALL aparecer modificado.

#### Scenario: AC-01 Diff sin archivos de apps/web

- **GIVEN** el cambio completo aplicado
- **WHEN** se inspecciona el diff del repositorio
- **THEN** no aparece ningún archivo bajo `apps/web/`
- Validación: comando `git diff --name-only` (sin rutas `apps/web/...`).

### Requirement: RNF-02 Sin nuevas vulnerabilidades

`npm audit --audit-level=high` ejecutado en `apps/api` SHALL seguir
reportando 0 vulnerabilidades de severidad alta o crítica tras añadir `ms`.

#### Scenario: AC-01 Audit limpio tras instalar ms

- **GIVEN** `ms` instalado como dependencia de `apps/api`
- **WHEN** se ejecuta `npm audit --audit-level=high` dentro de `apps/api`
- **THEN** el comando termina sin hallazgos de severidad `high` o `critical`
- Validación: comando `npm audit --audit-level=high` (workspace `apps/api`).

### Requirement: RNF-03 Compatibilidad hacia atrás del contrato de health

Cualquier consumidor que solo lea el campo `status` de `GET /health` SHALL
seguir funcionando sin cambios tras este cambio, porque el campo nuevo se
añade y ninguno de los campos previos se elimina o renombra.

#### Scenario: AC-01 status se mantiene presente

- **GIVEN** la respuesta de `GET /health` antes y después del cambio
- **WHEN** se compara el campo `status`
- **THEN** sigue presente, con el mismo nombre y mismo valor `"ok"`
- Validación: `apps/api/tests/products.test.ts` (`describe("health")`).

## Notas de implementación (no normativas)

- `apps/api/package.json` añade también `@types/ms` como **devDependency**
  (tipado de la librería `ms` para que `tsc --noEmit` pase sin `any`). No es
  un requisito de esta spec (RF-01 solo exige versión exacta para la
  dependencia de **producción** `ms`, que se cumple) ni cambia el contrato
  de `GET /health`; se documenta aquí como detalle de implementación menor,
  decidido en el Cierre de iter-14 (DEC-009).
