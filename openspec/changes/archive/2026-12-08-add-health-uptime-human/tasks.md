# Tasks — add-health-uptime-human

Slug: add-health-uptime-human
Iteración: iter-14

Agentes necesarios: `backend-engineer`, `qa-engineer`, `security-engineer`,
`reviewer`. Se saltan sus stages:

- `cloud-architect` / `terraform-engineer`: no hay cambio de infraestructura.
- `frontend-engineer`: RNF-01 prohíbe tocar `apps/web`; no hay tarea de UI.
- `cicd-engineer`: no se toca `.github/workflows/**`.
- `observability-engineer`: el propio cambio (RF-02) es la mejora de
  observabilidad; no hay métricas/alertas/SLOs nuevos que diseñar aparte.

> **Re-plan tras veredicto RECHAZAR del reviewer (iter-14, primera vuelta):**
> el delta de spec no cambia (RNF-02 ya exigía 0 hallazgos high/critical);
> lo que faltaba era una tarea de corrección porque `npm audit
> --audit-level=high` encontró 7 HIGH en dependencias **transitivas**
> (`fastify`→`find-my-way`/`nanoid`, `vitest`→`vite`/`source-map-js`/`postcss`)
> no actualizadas al instalar `ms`. Los rangos `^5.1.0` (fastify) y `^4.1.6`
> (vitest) en `apps/api/package.json` ya permiten las versiones parcheadas:
> basta refrescar `package-lock.json` con `npm install`, sin tocar
> `package.json`. Se añaden las tareas 1.5, 3.3 y 4.2 para cerrar ese ciclo;
> las demás tareas no cambian.

## 1. backend-engineer

- [x] 1.1 Instalar `ms` en `apps/api` fijada en versión exacta con
  `npm install ms@<versión> --save-exact` (RF-01)
  - Verificación: `grep '"ms"' apps/api/package.json` sin `^`/`~`; `git diff -- apps/api/package-lock.json` muestra la entrada `ms`.
- [x] 1.2 Añadir `uptimeHuman` al handler de `GET /health` en
  `apps/api/src/app.ts` usando `ms(Math.round(process.uptime() * 1000))`,
  sin tocar el campo `status` (RF-02, RNF-03) — depende de 1.1
  - Verificación: inspección de `apps/api/src/app.ts` (handler `/health`).
- [x] 1.3 Actualizar `describe("health")` en
  `apps/api/tests/products.test.ts` para esperar `status: "ok"` y
  `uptimeHuman` como string no vacío, en vez del `toEqual` exacto previo
  (RF-03) — depende de 1.2
  - Verificación: `npm test` en `apps/api`.
- [x] 1.4 Confirmar que ningún archivo bajo `apps/web/` aparece modificado
  (RNF-01) — depende de 1.1, 1.2, 1.3
  - Verificación: `git diff --name-only` sin rutas `apps/web/...`.
- [x] 1.5 Refrescar `apps/api/package-lock.json` con `npm install` (sin
  tocar `package.json`) para que `fastify`, `vitest` y sus transitivas
  (`find-my-way`, `nanoid`, `vite`, `source-map-js`, `postcss`) resuelvan a
  las versiones parcheadas ya permitidas por los rangos `^5.1.0`/`^4.1.6`
  (RNF-02) — depende de 1.1, motivada por el veredicto RECHAZAR del
  reviewer en la primera vuelta de iter-14
  - Verificación: `git diff -- apps/api/package.json` sin cambios; `npm
    test` en `apps/api` sigue en verde (511/511) tras el refresco.

## 2. qa-engineer

- [x] 2.1 Ejecutar la suite completa de `apps/api` y confirmar que
  `describe("health")` pasa con el nuevo campo (RF-03) — depende de 1.3,
  re-ejecutar tras 1.5
  - Verificación: `npm test` (workspace `apps/api`), reporte en
    `reports/iter-14/qa-engineer.md`.
- [x] 2.2 Smoke manual de `GET /health` validando que la respuesta trae
  `status: "ok"` y `uptimeHuman` con forma de `ms` (p. ej. `"2h"`, `"45s"`)
  (RF-02, RNF-03) — depende de 1.2
  - Verificación: captura de la respuesta HTTP en
    `reports/iter-14/qa-engineer.md`.

## 3. security-engineer

- [x] 3.1 Ejecutar `npm audit --audit-level=high` en `apps/api` tras
  instalar `ms` y confirmar 0 hallazgos high/critical (RNF-02) — depende
  de 1.1 y 1.5 (el primer intento sin 1.5 dio 7 HIGH y motivó el RECHAZAR)
  - Verificación: salida de `npm audit --audit-level=high` en
    `reports/iter-14/security-engineer.md`.
- [x] 3.2 Revisar la dependencia `ms` (origen, mantenimiento, superficie de
  ataque) dado que queda fijada sin rango semver (RF-01, RNF-02) —
  depende de 1.1
  - Verificación: apartado de supply-chain en
    `reports/iter-14/security-engineer.md`, veredicto APROBADO o con
    hallazgos no bloqueantes.
- [x] 3.3 Re-emitir el veredicto del gate Fase 7 (CRITICAL/HIGH abiertos →
  BLOQUEADO; 0 CRITICAL/HIGH → APROBADO) tras el refresco de 1.5 (RNF-02)
  — depende de 1.5, 3.1
  - Verificación: línea de veredicto en `reports/iter-14/security-engineer.md`
    cambia de BLOQUEADO a APROBADO (o queda BLOQUEADO con motivo nuevo).

## 4. reviewer

- [x] 4.1 Revisar el diff completo (handler, test, `package.json`,
  `package-lock.json`) y confirmar que `apps/web` no aparece y que
  `status` se mantiene sin renombrar (RNF-01, RNF-03) — depende de 2.1,
  2.2, 3.1, 3.2
  - Verificación: `reports/iter-14/reviewer.md`, veredicto APROBAR o
    CAMBIOS REQUERIDAS. **Resultado real: RECHAZAR** (RNF-02 en rojo por
    7 HIGH transitivos; ver tarea 4.2).
- [x] 4.2 Re-auditar sobre el diff final una vez 1.5 y 3.3 estén en verde,
  y emitir veredicto definitivo (APROBAR / CAMBIOS REQUERIDOS / RECHAZAR)
  (RF-01, RF-02, RF-03, RNF-01, RNF-02, RNF-03) — depende de 1.5, 2.1, 2.2,
  3.1, 3.3
  - Verificación: addendum en `reports/iter-14/reviewer.md` ("Re-auditoría
    definitiva..."), veredicto **APROBAR**, tabla de criterios 8/8 en verde
    (re-ejecutados por mí: `npm test` 511/511, `npm audit --audit-level=high`
    0 hallazgos, `tsc --noEmit` limpio, `openspec validate --strict` válido).

## 5. Verificación de integración

- [x] 5.1 Confirmar en `openspec/changes/add-health-uptime-human/verify-report.md`
  que los seis criterios (RF-01, RF-02, RF-03, RNF-01, RNF-02, RNF-03)
  quedan en verde con evidencia de los reportes de `reports/iter-14/`
  (RF-01, RF-02, RF-03, RNF-01, RNF-02, RNF-03) — depende de 1.4, 1.5,
  2.1, 2.2, 3.1, 3.2, 3.3, 4.2
  - Verificación: tabla `criterio | evidencia | estado` en
    `verify-report.md`, 0 criterios en rojo sin motivo documentado.

## Workflow follow-up

- Archivar el delta `openspec/changes/add-health-uptime-human/specs/api-health/spec.md`
  en `specs/areas/api-health/spec.md` al cerrar el cambio (Fase 12).
- Añadir la decisión `DEC-009` a `openspec/config.yaml` en el cierre,
  incluyendo la lección: "refrescar el lockfile con `npm install` tras
  añadir una dependencia nueva, no solo instalar la dependencia en sí,
  antes de dar RNF-02 (sin nuevas vulnerabilidades) por cumplido".
