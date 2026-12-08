# Tareas — show-deployed-version

Slug: show-deployed-version
Iteración: iter-15

Trazabilidad: issue #94 de juananmora/adlc-claude-code-workspace. Cada casilla es una sub-issue.

Agentes del catálogo elegidos, con la skill que invocan: `backend-engineer`
(`Skill(skill: "generate-product-api")`), `frontend-engineer`
(`Skill(skill: "create-catalog-ui")`), `qa-engineer`
(`Skill(skill: "generate-tests")`), `security-engineer`
(`Skill(skill: "security-review")`), `reviewer` (`Skill(skill: "review-pr")`).

## 1. backend-engineer

- [ ] 1.1 Implementar `GET /api/version` en `apps/api` (nueva ruta o handler en
  `apps/api/src/app.ts` / `apps/api/src/routes/version.ts`) que lee `name` y
  `version` de `apps/api/package.json` y resuelve `commit` con el orden de
  `design.md`: `process.env.GIT_COMMIT` → `git rev-parse --short HEAD` vía
  `child_process.execSync` envuelto en `try/catch` → `"dev"`. Responde
  siempre `200`. (RF-01)
  - Verificación: `apps/api/tests/version.test.ts` (AC-01) + `npm test` en
    `apps/api`.
- [ ] 1.2 Tests Vitest del endpoint con `app.inject()` siguiendo el patrón de
  `apps/api/tests/products.test.ts`: shape 200 (`name`, `version`, `commit`),
  caso con `GIT_COMMIT` fijado en el test, y caso sin ninguna fuente de
  commit devolviendo `"dev"`. Depende de 1.1. (RF-04)
  - Verificación: `npm test` en `apps/api`, suite completa en verde incluidos
    estos casos.
- [ ] 1.3 Confirmar que `GET /health` no cambia de contrato: ejecutar la
  suite existente (`apps/api/tests/products.test.ts`, `describe("health")`)
  sin tocar sus aserciones tras añadir la ruta nueva. Depende de 1.1. (RNF-02)
  - Verificación: `npm test` en `apps/api`, ese `describe` pasa sin
    modificaciones.
- [ ] 1.4 Verificar que no se añaden dependencias en `apps/api`: la
  implementación usa solo `process.env` y `child_process` del runtime de
  Node. Depende de 1.1. (RNF-01)
  - Verificación: `git diff --name-only` no incluye
    `apps/api/package-lock.json`; `apps/api/package.json` sin cambios de
    dependencias.

## 2. frontend-engineer

- [ ] 2.1 Convertir `apps/web/components/iron-deck-footer.tsx` en un
  componente que consulta `GET /api/version` (vía `resolveApiBase()` de
  `apps/web/lib/api.ts`, igual que el resto de clientes HTTP del repo) y
  muestra el texto «Versión X.Y.Z (commit)» con los valores de la respuesta.
  Al estar montado en los 6 layouts existentes (`app/(main)`, `app/about`,
  `app/albums`, `app/consoles`, `app/games`, `app/tours`), el texto aparece
  en todas las páginas sin duplicar el componente. Depende de 1.1 (contrato
  del endpoint). (RF-02)
  - Verificación: inspección visual en el entorno preview + base para
    `apps/web/e2e/footer-version.spec.ts` (grupo 3).
- [ ] 2.2 Implementar la degradación: si la petición a `GET /api/version`
  falla (timeout, error de red o respuesta no-200), el footer muestra
  «Versión no disponible» en el mismo lugar, sin bloquear el render del
  resto de la página ni de la propia barra del footer. Depende de 2.1.
  (RF-03)
  - Verificación: base para el caso API-caída de
    `apps/web/e2e/footer-version.spec.ts` (grupo 3).
- [ ] 2.3 Verificar que no se añaden dependencias en `apps/web`: el fetch usa
  la API nativa (`fetch`) y `resolveApiBase()` ya existente. Depende de 2.1.
  (RNF-01)
  - Verificación: `git diff --name-only` no incluye
    `apps/web/package-lock.json`; `apps/web/package.json` sin cambios de
    dependencias.

## 3. qa-engineer

- [ ] 3.1 Escribir `apps/web/e2e/footer-version.spec.ts` con Playwright
  cubriendo: (a) texto «Versión X.Y.Z (commit)» visible con la API
  respondiendo 200, recorriendo las 6 rutas de layout; (b) «Versión no
  disponible» cuando `GET /api/version` falla (mock de `fetch` rechazado o
  no-200), con el resto de la página (header, navegación) operativo.
  Depende de 2.1, 2.2. (RF-05, RF-02, RF-03)
  - Verificación: `npm run test:e2e` en `apps/web`, suite en verde incluidos
    estos casos.
- [ ] 3.2 Smoke de consola y red en las 6 rutas contra el entorno preview:
  `GET /api/version` sin 4xx/5xx inesperados, 0 errores de consola en el
  footer. Depende de 3.1. (RF-02, RF-03)
  - Verificación: `playwright-browser_console_messages` (level error) y
    `playwright-browser_network_requests` sobre las 6 rutas; reporte en
    `reports/iter-15/qa-test-plan.md`.
- [ ] 3.3 Ejecutar `npm audit --audit-level=high` en `apps/api` y en
  `apps/web` como apoyo previo al gate de seguridad. Depende de 1.4, 2.3.
  (RNF-03)
  - Verificación: ambos comandos terminan sin hallazgos high/critical;
    resultado volcado en `reports/iter-15/qa-engineer.md`.

## 4. security-engineer

- [ ] 4.1 Security gate (Fase 7, obligatorio): auditar que no se añadieron
  dependencias (RNF-01) y que `npm audit --audit-level=high` sigue en 0 en
  ambas apps (RNF-03) tras el cambio completo. Depende de 3.3. (RNF-01,
  RNF-03)
  - Verificación: `reports/iter-15/security-engineer.md` con veredicto sin
    CRITICAL/HIGH abiertos.

## 5. reviewer

- [ ] 5.1 Reviewer independiente (Fase 10, obligatorio): auditar RF-01 a
  RF-05 y RNF-01 a RNF-03 contra
  `openspec/changes/show-deployed-version/specs/version-info/spec.md`,
  re-ejecutando él mismo `npm test` en `apps/api`, `npm run test:e2e` en
  `apps/web` y `npm audit --audit-level=high` en ambas. Depende de 4.1.
  (RF-01, RF-02, RF-03, RF-04, RF-05, RNF-01, RNF-02, RNF-03)
  - Verificación: `reports/iter-15/reviewer.md` con veredicto APROBAR.

## 6. Verificación de integración

- [ ] 6.1 Verificación end-to-end en el entorno preview: `curl` a
  `GET /api/version` del servicio `api` del preview devuelve 200 con
  `name`/`version`/`commit`, y una página real de `apps/web` (preview) muestra
  el footer con el texto de versión. Depende de 5.1. (RF-01, RF-02)
  - Verificación: salida de `curl` + captura de pantalla del footer en el
    preview; recogido en la auditoría de Fase 8
    (`openspec/changes/show-deployed-version/verify-report.md`, siguiente
    stage).

## Cobertura de requisitos

| Requisito | Tareas |
|---|---|
| RF-01 | 1.1, 5.1, 6.1 |
| RF-02 | 2.1, 3.1, 3.2, 5.1, 6.1 |
| RF-03 | 2.2, 3.1, 3.2, 5.1 |
| RF-04 | 1.2, 5.1 |
| RF-05 | 3.1, 5.1 |
| RNF-01 | 1.4, 2.3, 4.1, 5.1 |
| RNF-02 | 1.3, 5.1 |
| RNF-03 | 3.3, 4.1, 5.1 |

Ningún requisito queda sin tarea.

## Agentes no necesarios

- `cloud-architect` y `terraform-engineer`: no hay cambios de infraestructura
  ni de topología cloud; el endpoint y el footer corren sobre `apps/api` y
  `apps/web` ya desplegados.
- `cicd-engineer`: no se toca `.github/workflows/**`; `design.md` deja
  explícitamente fuera de alcance (Non-Goal) inyectar `GIT_COMMIT` en build —
  el contrato exige degradar a `"dev"` sin ella.
- `observability-engineer`: no se añaden métricas, logs ni alertas nuevas;
  el endpoint es de consulta puntual, no un indicador operativo.

Sus stages se saltan en esta iteración.

## Gates

- **Fase 7 (security-engineer, tarea 4.1)**: bloquea si hay CRITICAL/HIGH
  abiertos (RNF-01 o RNF-03). APROBADO o APROBADO CON OBSERVACIONES = pass.
- **Fase 10 (reviewer, tarea 5.1)**: bloquea si el veredicto no es APROBAR.
- **Fase 11 (humano)**: aprobación explícita de este plan antes de tocar
  código (lección de iter-1, `DEC-002`), y de la iteración completa antes de
  `/ship`.

### Bucles de corrección

- Si security-engineer devuelve CRITICAL/HIGH → tarea de fix al agente
  responsable (backend-engineer o frontend-engineer según el hallazgo) →
  re-ejecutar 4.1.
- Si reviewer devuelve CAMBIOS REQUERIDOS → tareas de fix en los grupos 1-3 →
  re-ejecutar 5.1.
- Si los tests fallan tras un fix → qa-engineer (grupo 3) recheck antes de
  volver a lanzar el gate correspondiente.

## Workflow follow-up

- Archivar el cambio en `openspec/specs/` (en este repo, `specs/areas/
  version-info/spec.md`) antes de la pull request, en la Fase 12 de cierre.
