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

## 2. qa-engineer

- [ ] 2.1 Ejecutar la suite completa de `apps/api` y confirmar que
  `describe("health")` pasa con el nuevo campo (RF-03) — depende de 1.3
  - Verificación: `npm test` (workspace `apps/api`), reporte en
    `reports/iter-14/qa-engineer.md`.
- [ ] 2.2 Smoke manual de `GET /health` validando que la respuesta trae
  `status: "ok"` y `uptimeHuman` con forma de `ms` (p. ej. `"2h"`, `"45s"`)
  (RF-02, RNF-03) — depende de 1.2
  - Verificación: captura de la respuesta HTTP en
    `reports/iter-14/qa-engineer.md`.

## 3. security-engineer

- [ ] 3.1 Ejecutar `npm audit --audit-level=high` en `apps/api` tras
  instalar `ms` y confirmar 0 hallazgos high/critical (RNF-02) — depende
  de 1.1
  - Verificación: salida de `npm audit --audit-level=high` en
    `reports/iter-14/security-engineer.md`.
- [ ] 3.2 Revisar la dependencia `ms` (origen, mantenimiento, superficie de
  ataque) dado que queda fijada sin rango semver (RF-01, RNF-02) —
  depende de 1.1
  - Verificación: apartado de supply-chain en
    `reports/iter-14/security-engineer.md`, veredicto APROBADO o con
    hallazgos no bloqueantes.

## 4. reviewer

- [x] 4.1 Revisar el diff completo (handler, test, `package.json`,
  `package-lock.json`) y confirmar que `apps/web` no aparece y que
  `status` se mantiene sin renombrar (RNF-01, RNF-03) — depende de 2.1,
  2.2, 3.1, 3.2
  - Verificación: `reports/iter-14/reviewer.md`, veredicto APROBAR o
    CAMBIOS REQUERIDOS.

## 5. Verificación de integración

- [ ] 5.1 Confirmar en `openspec/changes/add-health-uptime-human/verify-report.md`
  que los seis criterios (RF-01, RF-02, RF-03, RNF-01, RNF-02, RNF-03)
  quedan en verde con evidencia de los reportes de `reports/iter-14/`
  (RF-01, RF-02, RF-03, RNF-01, RNF-02, RNF-03) — depende de 1.4, 2.1,
  2.2, 3.1, 3.2, 4.1
  - Verificación: tabla `criterio | evidencia | estado` en
    `verify-report.md`, 0 criterios en rojo sin motivo documentado.

## Workflow follow-up

- Archivar el delta `openspec/changes/add-health-uptime-human/specs/api-health/spec.md`
  en `specs/areas/api-health/spec.md` al cerrar el cambio (Fase 12).
- Añadir la decisión `DEC-009` a `openspec/config.yaml` en el cierre.
