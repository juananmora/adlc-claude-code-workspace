<!-- openspec: openspec/changes/show-app-version/verify-report.md -->
# Verify Report — show-app-version (iter-15)

Slug: show-app-version
Iteración: iter-15

Fase 8 del flujo ADLC. Auditoría criterio por criterio del delta de spec
`openspec/changes/show-app-version/specs/app-version/spec.md` ([[adlc-criterios]]),
contrastando [[adlc-backend]], [[adlc-frontend]], [[adlc-qa]] y [[adlc-seguridad]]
contra el repositorio real: cada fila de evidencia ha sido reejecutada o
inspeccionada de primera mano, no solo tomada de los reportes de los agentes.

**Actualizado en el Cierre (Fase 12)** tras el veredicto del reviewer
([[adlc-review]], Fase 10, APROBAR) y el gate humano de Fase 11
([[adlc-resumen]]): las dos tareas que seguían abiertas al cerrar la
auditoría original (`4.1` security, `5.1` reviewer) están ya hechas y
verificadas, con checkbox corregido en `tasks.md`.

## Resumen

- **11/11 escenarios del delta `app-version` en verde.**
- **9/9 tareas de `tasks.md` marcadas `[x]` con evidencia** (1.1–5.1).
- Sin deriva spec↔código: todo el comportamiento implementado
  (`apps/api/src/routes/version.ts`, `apps/web/lib/version-api.ts`,
  `apps/web/components/iron-deck-footer.tsx`) está cubierto por un requisito
  del delta; no hay `## REMOVED Requirements` en este delta.
- Security (Fase 7, [[adlc-seguridad]]): **APROBADO**, 0 CRITICAL/HIGH/MEDIUM/LOW.
- Reviewer (Fase 10, [[adlc-review]]): **APROBAR**.

## Tabla de criterios

| Criterio | Evidencia | Estado |
|---|---|---|
| RF-01 AC-01 — `GET /api/version` responde 200 con `name`, `version`, `commit` | `apps/api/tests/version.test.ts:25` + `npm test` en `apps/api` → `Test Files 7 passed (7)` / `Tests 517 passed (517)`. Confirmado contra el preview real: `curl -i http://preview...:4000/api/version` → `HTTP/1.1 200 OK` `{"name":"api","version":"0.1.0","commit":"dev"}` | verde |
| RF-01 AC-02 — `name`/`version` == `apps/api/package.json` | `apps/api/tests/version.test.ts:34`, reejecutado junto al resto de la suite | verde |
| RF-01 AC-03 — `commit` = hash corto de git cuando hay `.git` | `apps/api/tests/version.test.ts:41`, compara contra `git rev-parse --short HEAD` del propio checkout | verde |
| RF-01 AC-04 / RNF-02 AC-01 — `commit` degrada a `"dev"` sin metadatos de git | `apps/api/tests/version.test.ts:66` (inyecta un `execFn` que lanza) + confirmado contra el preview real (imagen sin `.git`): `commit":"dev"` | verde |
| RF-02 AC-01 — footer muestra «Versión X.Y.Z (commit)» con valores reales | `apps/web/components/iron-deck-footer.tsx` (`` `Versión ${appVersion.version} (${appVersion.commit})` ``) + `apps/web/e2e/version-footer.spec.ts:20` + smoke MCP real: «VERSIÓN 0.1.0 (DEV)» visible en home | verde |
| RF-02 AC-02 — el footer aparece en todas las rutas | `grep -rn IronDeckFooter apps/web/app/` → 6 layouts de área (main, about, albums, consoles, games, tours) + `apps/web/e2e/version-footer.spec.ts:45` + smoke MCP en home, /games y 404 | verde |
| RF-03 AC-01 — fallback «Versión no disponible» si la API falla | `apps/web/lib/version-api.ts` (try/catch que nunca lanza) + `apps/web/components/iron-deck-footer.tsx` (ternario) + `apps/web/e2e/version-footer-fallback.spec.ts:22` | verde |
| RF-03 AC-02 — sin excepciones de render ni errores nuevos en consola | `apps/web/e2e/version-footer-fallback.spec.ts:22` (afirma 200 y render completo); no reproducido en vivo contra el preview (no se puede tumbar la API del preview desde esta sesión) — riesgo residual bajo, confirmado por inspección de código | verde |
| RNF-01 AC-01 — sin autenticación ni prefijo de versión en la ruta | `apps/api/src/routes/version.ts` (`app.get("/api/version", ...)` sin `preHandler`) + `apps/api/tests/version.test.ts:48` + `curl -i` al preview sin cabeceras extra → `200` sin `Cache-Control` | verde |
| RNF-02 AC-01 — build y arranque OK sin `.git` | `npm run build` → `tsc -p tsconfig.json` exit 0. Arranque real confirmado contra el preview (imagen Docker sin `.git`) | verde |
| Criterio raíz del intent — `GET /api/version` responde 200 con `name`, `version`, `commit` | Mismo que RF-01 AC-01 | verde |

## Tasks.md — estado final por tarea

| Tarea | Checkbox | Evidencia | Estado |
|---|---|---|---|
| 1.1 `apps/api/src/routes/version.ts` | `[x]` | Fichero existe, exporta `versionRoutes` y `getGitCommit` | verde |
| 1.2 Registro en `apps/api/src/app.ts` | `[x]` | `grep -n version apps/api/src/app.ts` → import + `await app.register(versionRoutes)` | verde |
| 1.3 `apps/api/tests/version.test.ts` | `[x]` | 6 tests, en verde dentro de la suite completa (517 passed) | verde |
| 2.1 `apps/web/lib/version-api.ts` | `[x]` | Usa `resolveApiBase()`, `cache: "no-store"`, nunca lanza | verde |
| 2.2 `apps/web/components/iron-deck-footer.tsx` | `[x]` | Server component async, consume `fetchVersion()`, fallback correcto | verde |
| 3.1 `npm test` + `npm run build` completos | `[x]` | 517/517 tests, `tsc` exit 0 | verde |
| 3.2 Smoke manual contra Docker | `[x]` | Smoke confirmado contra el preview real (AVISO documentado por QA: sin `docker` en el workload) | verde (con aviso) |
| 4.1 Security gate | `[x]` | `reports/iter-15/security-engineer.md` — veredicto **APROBADO**, 0 CRITICAL/HIGH/MEDIUM/LOW; `npm audit --audit-level=high` → 0 vulnerabilidades. Checkbox corregido por el reviewer en Fase 10 | verde |
| 5.1 Veredicto del reviewer | `[x]` | `reports/iter-15/reviewer.md` — veredicto **APROBAR** | verde |

## Comprobaciones ejecutadas de primera mano (Fase 8 + reconfirmadas en Fase 10 y Cierre)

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
([[adlc-seguridad]], reconfirmado por `npm audit`). La deuda preexistente de
`apps/web` (Next.js/sharp, 19 vulnerabilidades, 4 high + 2 critical) **no
forma parte del diff de esta iteración** (`package.json` y
`package-lock.json` de `apps/web` no cambian) y queda como deuda de
proyecto, no bloqueante para este cambio — mismo criterio que
`adlc-seguridad` aplicó en iter-14.

## Conteo final

- **Escenarios de criterios de aceptación**: 11 verdes / 0 rojos.
- **Tareas de `tasks.md`**: 9/9 verdes con checkbox correcto.

## Cierre

Sin gaps pendientes para la siguiente stage. Change listo para archivar.
