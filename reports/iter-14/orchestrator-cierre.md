# Fase 12 — Cierre — `add-health-uptime-human` (iter-14)

Slug: add-health-uptime-human
Iteración: iter-14

<!-- openspec: reports/iter-14/orchestrator-cierre.md -->

Cierro la iteración tras los gates obligatorios. No sustituyo ningún
veredicto de los agentes ejecutores; consolido la evidencia ya registrada
en [[adlc-resumen]], [[adlc-verify-report]] y [[adlc-review]], y verifico
yo mismo los comandos clave antes de archivar.

## Resumen

Cambio mínimo en `apps/api` (prueba de calidad de SonarCloud/Snyk, sin
tocar `apps/web`): dependencia `ms@2.1.3` añadida en versión exacta
(`apps/api/package.json` + `apps/api/package-lock.json` vía `npm install`),
`GET /health` ahora responde también `uptimeHuman` (p. ej. `"2h"`) junto al
`status` existente (sin renombrar ni eliminar), y el test de health
(`apps/api/tests/products.test.ts`) actualizado para cubrir ambos campos.

La iteración tuvo un re-plan a mitad de camino: la primera vuelta del
reviewer (tarea 4.1) dio **RECHAZAR** por 7 HIGH transitivos de
`fastify`/`vitest` no relacionados con `ms`. Se añadieron las tareas 1.5
(refrescar `apps/api/package-lock.json` con `npm install` sin tocar
`package.json`), 3.3 (re-emitir veredicto de seguridad) y 4.2
(re-auditoría definitiva del reviewer). Verifiqué yo mismo en este Cierre,
re-ejecutando los comandos en el working tree (HEAD `6879754`):

- `npm test` en `apps/api` → `Test Files 6 passed (6)`, `Tests 511 passed (511)`.
- `npm audit --audit-level=high` en `apps/api` → `found 0 vulnerabilities`.
- `grep '"ms"' apps/api/package.json` → `"ms": "2.1.3"`, sin rango.
- `git diff --name-only d35e042 HEAD -- apps/web | wc -l` → `0`.

## Criterios de aceptación (auditoría)

| Criterio | Estado | Evidencia |
|---|---|---|
| RF-01 AC-01 — `package.json` sin rango semver | 🟢 | `"ms": "2.1.3"`, sin `^`/`~` |
| RF-01 AC-02 — `package-lock.json` actualizado | 🟢 | entrada `ms@2.1.3` resuelta |
| RF-02 AC-01 — `/health` responde `status`+`uptimeHuman` | 🟢 | `npm test` 511/511; smoke manual `200 {"status":"ok","uptimeHuman":"<n><u>"}` |
| RF-02 AC-02 — `status` no se renombra/elimina | 🟢 | `apps/api/src/app.ts` handler `/health` |
| RF-03 AC-01 — suite completa en verde | 🟢 | `npm test` 511/511 |
| RNF-01 AC-01 — `apps/web` sin cambios | 🟢 | `git diff --name-only` — 0 archivos bajo `apps/web/` |
| RNF-02 AC-01 — `npm audit --audit-level=high` en 0 | 🟢 | `found 0 vulnerabilities` (tras tarea 1.5; antes 7 HIGH) |
| RNF-03 AC-01 — `status` se mantiene | 🟢 | mismo test + handler |

**8/8 criterios en verde.** Gate de seguridad: **APROBADO** (re-emitido en
tarea 3.3). Reviewer independiente: **APROBAR** (segunda vuelta, tarea 4.2,
tras RECHAZAR en la primera). QA: suite 511/511 + smoke manual (tareas
2.1/2.2). Los 4 gates obligatorios (criterios, QA, seguridad, reviewer)
están en verde — ver también [[adlc-resumen]] y [[adlc-verify-report]].

`tasks.md` del cambio: las 13 tareas (1.1–5.1) quedan marcadas `[x]`,
alineadas con la evidencia de cada agente y con el estado de las 13
sub-issues de GitHub (#74–#86, todas cerradas como «hecha»). La
discrepancia de bookkeeping que señaló la primera pasada de la auditoría
(2.1, 2.2, 3.1–3.3 sin marcar pese a tener evidencia sólida) se corrige en
este Cierre.

## Gaps y pendientes humanos

- **Ninguno de seguridad abierto.** Los 7 HIGH transitivos iniciales están
  resueltos y re-confirmados de forma independiente por security-engineer y
  por el reviewer.
- **Deriva spec-código corregida**: `@types/ms` se añadió como
  devDependency de `apps/api/package.json` (no mencionada en el delta
  original). Se documenta como nota de implementación no normativa en
  `specs/areas/api-health/spec.md` al archivar — no afecta RF-01 (que exige
  versión exacta solo para la dependencia de producción `ms`) ni el
  contrato de `/health`.
- **Nada pendiente de decisión humana de alto impacto**: no hay despliegue
  a producción, datos sensibles ni exposición pública nueva. La única
  decisión de esta fase (aceptar la deriva de `@types/ms` como detalle de
  implementación) la tomo yo en el Cierre, documentada arriba, por ser de
  bajo impacto y no bloqueante.
- La PR la prepara la stage siguiente (no la abro aquí).

## Comandos para reproducir

```bash
cd apps/api
npm test                         # 511/511
npm audit --audit-level=high     # found 0 vulnerabilities
npx tsc --noEmit                 # limpio
grep '"ms"' package.json         # "ms": "2.1.3"
curl -s http://127.0.0.1:4000/health | jq .   # {"status":"ok","uptimeHuman":"<n><u>"}
cd ..
git diff --name-only d35e042 HEAD -- apps/web | wc -l   # 0
openspec validate add-health-uptime-human --strict      # (pre-archivo)
```

## Archivado

- `openspec archive add-health-uptime-human -y` ejecutado: el delta de
  `specs/api-health/spec.md` se fusionó y el cambio se movió a
  `openspec/changes/archive/2026-12-08-add-health-uptime-human/`.
- Siguiendo la convención del repo (ver DEC-006/DEC-007: consoles y tours
  movidos a `specs/areas/<area>/spec.md`), el spec generado se trasladó de
  `openspec/specs/api-health/spec.md` a `specs/areas/api-health/spec.md`
  (nueva área), con la nota de implementación de `@types/ms` añadida.
- `openspec/config.yaml § history`: `iterations_closed` 12→13,
  `last_close` 2026-12-08, y decisión **DEC-009** añadida con el resumen
  completo de la iteración.

## Veredicto consolidado

Criterios 8/8 🟢 · Seguridad APROBADO · Reviewer independiente APROBAR
(segunda vuelta) · QA 511/511 + smoke sin regresiones · `apps/web` sin
tocar. Iteración `add-health-uptime-human` (iter-14) **cerrada y
archivada**.
