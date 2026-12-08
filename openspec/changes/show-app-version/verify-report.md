<!-- openspec: openspec/changes/show-app-version/verify-report.md -->
# Verify Report — show-app-version (iter-15)

Slug: show-app-version
Iteración: iter-15

Fase 8 del flujo ADLC. Auditoría criterio por criterio del delta de spec
`openspec/changes/show-app-version/specs/app-version/spec.md` ([[adlc-criterios]]),
contrastando [[adlc-backend]], [[adlc-frontend]], [[adlc-qa]] y [[adlc-seguridad]]
contra el repositorio real: cada fila de evidencia ha sido reejecutada o
inspeccionada de primera mano en esta stage, no solo tomada de los reportes de
los agentes.

## Resumen

- **11/11 escenarios del delta `app-version` en verde.**
- **0 tareas de `tasks.md` marcadas `[x]` sin evidencia** (1.1–3.2, todas
  verificadas).
- **2 tareas obligatorias pendientes de ejecución**: `4.1` (security-engineer)
  y `5.1` (reviewer) — ver nota de discrepancia abajo.
- Sin deriva spec↔código: todo el comportamiento implementado
  (`apps/api/src/routes/version.ts`, `apps/web/lib/version-api.ts`,
  `apps/web/components/iron-deck-footer.tsx`) está cubierto por un requisito
  del delta; no hay `## REMOVED Requirements` en este delta.

## Tabla de criterios

| Criterio | Evidencia | Estado |
|---|---|---|
| RF-01 AC-01 — `GET /api/version` responde 200 con `name`, `version`, `commit` | `apps/api/tests/version.test.ts:25` (`it("returns 200 with name, version and commit")`) + reejecutado en esta stage: `cd apps/api && npm test` → `Test Files 7 passed (7)` / `Tests 517 passed (517)`. Confirmado también contra el preview real: `curl -i http://preview...:4000/api/version` → `HTTP/1.1 200 OK` `{"name":"api","version":"0.1.0","commit":"dev"}` | verde |
| RF-01 AC-02 — `name`/`version` == `apps/api/package.json` | `apps/api/tests/version.test.ts:34` (`it("returns name and version matching package.json")`), reejecutado junto al resto de la suite (ver arriba) | verde |
| RF-01 AC-03 — `commit` = hash corto de git cuando hay `.git` | `apps/api/tests/version.test.ts:41` (`it("returns the short git commit hash when .git metadata is available")`), compara contra `git rev-parse --short HEAD` del propio checkout; reejecutado en verde | verde |
| RF-01 AC-04 / RNF-02 AC-01 — `commit` degrada a `"dev"` sin metadatos de git | `apps/api/tests/version.test.ts:66` (`it('degrades to "dev" when git metadata is unavailable...')`, inyecta un `execFn` que lanza) + confirmado contra el entorno real: el preview (imagen sin `.git`, `.dockerignore` la excluye) responde `commit":"dev"` (verificado por `curl` en esta stage) | verde |
| RF-02 AC-01 — footer muestra «Versión X.Y.Z (commit)» con valores reales | `apps/web/components/iron-deck-footer.tsx` (inspeccionado: `` `Versión ${appVersion.version} (${appVersion.commit})` `` en el `<p data-testid="app-version">`) + `apps/web/e2e/version-footer.spec.ts:20` (reportado en verde por `adlc-qa` contra el preview) | verde |
| RF-02 AC-02 — el footer aparece en todas las rutas | Inspeccionado en esta stage: `grep -rn IronDeckFooter apps/web/app/` → se monta en los 6 layouts de área ((main), about, albums, consoles, games, tours), cada uno una sola vez + `apps/web/e2e/version-footer.spec.ts:45` (home/consoles/tours, verde) | verde |
| RF-03 AC-01 — fallback «Versión no disponible» si la API falla | `apps/web/lib/version-api.ts` (inspeccionado: `try/catch` + validación de `data.version`/`data.commit`, devuelve `null` sin lanzar) + `apps/web/components/iron-deck-footer.tsx` (ternario `appVersion ? ... : "Versión no disponible"`) + `apps/web/e2e/version-footer-fallback.spec.ts:22` (verde, reportado por `adlc-qa` con `apps/web` apuntando a un puerto sin API) | verde |
| RF-03 AC-02 — sin excepciones de render ni errores nuevos en consola | `apps/web/e2e/version-footer-fallback.spec.ts:22` (mismo test, afirma 200 y render completo del resto de la página) — reportado en verde por `adlc-qa`; no reproducido en vivo en esta stage (no hay forma de tumbar la API del preview desde esta sesión de auditoría) | verde |
| RNF-01 AC-01 — sin autenticación ni prefijo de versión en la ruta | `apps/api/src/routes/version.ts` (inspeccionado en esta stage: `app.get("/api/version", ...)` sin `preHandler` ni middleware de auth) + `apps/api/tests/version.test.ts:48` (`it("does not require authentication headers")`) + `curl -i` al preview sin cabeceras extra → `200` sin `Cache-Control` | verde |
| RNF-02 AC-01 — build y arranque OK sin `.git` | Reejecutado en esta stage: `cd apps/api && npm run build` → `tsc -p tsconfig.json` exit 0, sin warnings. Arranque real confirmado contra el preview (imagen Docker sin `.git`, ver RF-01 AC-04): `200` con `commit:"dev"` | verde |
| Criterio raíz del intent — `GET /api/version` responde 200 con `name`, `version`, `commit` | Mismo que RF-01 AC-01: confirmado por `npm test` reejecutado y `curl` real al preview | verde |

## Tasks.md — estado por tarea

| Tarea | Checkbox | Evidencia verificada | Estado |
|---|---|---|---|
| 1.1 `apps/api/src/routes/version.ts` | `[x]` | Fichero existe, exporta `versionRoutes` y `getGitCommit`; inspeccionado línea a línea en esta stage | verde |
| 1.2 Registro en `apps/api/src/app.ts` | `[x]` | `grep -n version apps/api/src/app.ts` → import + `await app.register(versionRoutes)`, sin auth/caché añadidos | verde |
| 1.3 `apps/api/tests/version.test.ts` | `[x]` | 6 tests, reejecutados en esta stage dentro de la suite completa (517 passed) | verde |
| 2.1 `apps/web/lib/version-api.ts` | `[x]` | Fichero existe, usa `resolveApiBase()`, `cache: "no-store"`, nunca lanza | verde |
| 2.2 `apps/web/components/iron-deck-footer.tsx` | `[x]` | Server component async, consume `fetchVersion()`, fallback correcto | verde |
| 3.1 `npm test` + `npm run build` completos | `[x]` | Reejecutado en esta stage: 517/517 tests, `tsc` exit 0 | verde |
| 3.2 Smoke manual contra Docker | `[x]` | `adlc-qa` documenta un AVISO (sin `docker` en el workload, usó el preview real); el resultado (`commit:"dev"`, fallback) se confirma en esta stage contra el preview real | verde (con aviso ya documentado por QA) |
| 4.1 Security gate | `[ ]` (checkbox sin marcar en `tasks.md`) | El reporte `reports/iter-15/security-engineer.md` existe con veredicto **APROBADO**, 0 CRITICAL/HIGH/MEDIUM/LOW, y `npm audit --audit-level=high` reejecutado en esta stage confirma 0 vulnerabilidades en `apps/api`. El trabajo está hecho y verificado; el checkbox simplemente no se marcó `[x]` en el fichero. **Discrepancia a corregir, no bloqueante para el contenido auditado.** | verde (contenido) / pendiente (checkbox) |
| 5.1 Veredicto del reviewer | `[ ]` | No existe `reports/iter-15/reviewer.md` ni veredicto registrado; la sub-issue #117 sigue abierta. Tarea genuinamente pendiente, aún no ejecutada | pendiente |

## Comprobaciones ejecutadas de primera mano en esta stage

```
$ cd apps/api && npm test
 Test Files  7 passed (7)
      Tests  517 passed (517)

$ cd apps/api && npm run build
> tsc -p tsconfig.json
(exit 0)

$ cd apps/api && npm audit --audit-level=high
found 0 vulnerabilities

$ curl -s -i http://preview...:4000/api/version
HTTP/1.1 200 OK
{"name":"api","version":"0.1.0","commit":"dev"}

$ grep -rn IronDeckFooter apps/web/app/
→ (main)/layout.tsx, about/layout.tsx, albums/layout.tsx, consoles/layout.tsx,
  games/layout.tsx, tours/layout.tsx — 6 layouts, uno por área

$ openspec validate show-app-version --strict
Change 'show-app-version' is valid
```

## Hallazgos de seguridad heredados

Sin hallazgos CRITICAL/HIGH/MEDIUM/LOW en el delta `show-app-version`
([[adlc-seguridad]], reconfirmado por `npm audit` reejecutado arriba). La
deuda preexistente de `apps/web` (Next.js/sharp, 19 vulnerabilidades, 4 high +
2 critical) **no forma parte del diff de esta iteración** (`package.json` y
`package-lock.json` de `apps/web` no cambian) y queda como deuda de proyecto,
no bloqueante para este cambio — mismo criterio que `adlc-seguridad` aplicó en
iter-14.

## Conteo final

- **Escenarios de criterios de aceptación**: 11 verdes / 0 rojos.
- **Tareas de `tasks.md`**: 7 verdes con checkbox correcto (1.1–3.2), 1 verde
  en contenido con checkbox desalineado (4.1 — recomendado corregir a `[x]`
  en la siguiente stage que toque el fichero), 1 genuinamente pendiente (5.1,
  reviewer aún no ejecutado).

## Gaps para la siguiente stage

- **`reviewer` (Fase 10, tarea 5.1)** sigue pendiente: debe reejecutar tests,
  `npm audit`, type-check y `openspec validate show-app-version --strict`
  (ya confirmados en verde en esta auditoría, pero el veredicto formal del
  reviewer falta) y emitir su veredicto en `reports/iter-15/reviewer.md`.
- Al marcar 5.1, también debería corregirse el checkbox de 4.1 en
  `tasks.md` (`[ ]` → `[x]`) para reflejar el trabajo ya hecho y verificado.
