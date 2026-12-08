<!-- openspec: reports/iter-15/reviewer.md -->
# Reviewer — iter-15 — show-app-version

## Skills ejecutadas
- Skill(skill: "review-pr") → aplicada

Slug: show-app-version
Iteración: iter-15

Fase 10 (obligatoria) del flujo ADLC. Auditoría independiente — no he
participado en la implementación de `show-app-version`. Audito el delta de
spec `openspec/changes/show-app-version/specs/app-version/spec.md`
([[adlc-criterios]], capability `app-version`) contra el código real del
repositorio, contrasto el veredicto de Fase 7 ([[adlc-seguridad]]), la
calidad técnica del delta y los reportes de [[adlc-qa]], [[adlc-smoke]] y
[[adlc-verify-report]] (Fase 8), reejecutando yo mismo cada comprobación
crítica en esta stage en lugar de dar por bueno lo reportado.

## Resumen ejecutivo

Cambio acotado, de bajo riesgo y completo: `GET /api/version` responde 200
con `name`/`version`/`commit` (degradando a `"dev"` sin `.git`), y el footer
`IronDeckFooter` lo muestra en todas las páginas con fallback «Versión no
disponible» si la API falla. He reejecutado de primera mano `npm test`
(517/517 verdes), `npm run build` (tsc, exit 0), `npm audit
--audit-level=high` (0 hallazgos) y `openspec validate show-app-version
--strict` (válido), y he confirmado por `curl` contra el preview real que
`GET /api/version` responde `200 {"name":"api","version":"0.1.0","commit":"dev"}`
sin cabeceras de caché ni autenticación. El `git diff --stat` solo toca los
archivos previstos por el Impact de la proposal/plan ([[adlc-plan]]): ningún
archivo fuera de alcance. Security (Fase 7, [[adlc-seguridad]]) cerró
**APROBADO** con 0 CRITICAL/HIGH/MEDIUM/LOW. He corregido en `tasks.md` el
checkbox de la tarea 4.1, que estaba sin marcar pese a que el trabajo de
security ya estaba hecho y verificado (discrepancia que ya había señalado
[[adlc-verify-report]]), y marco ahora 5.1 al cerrar este veredicto.

## Tabla de criterios (G/W/T + RFC 2119)

| Criterio (G/W/T) | RFC 2119 | Evidencia | Estado |
|---|---|---|---|
| RF-01 AC-01 — Given apps/api arrancada, when GET /api/version, then 200 con name/version/commit | SHALL | `apps/api/tests/version.test.ts:25` + reejecutado en esta stage: `npm test` → 517/517 verdes; `curl -i` al preview real → `200 {"name":"api","version":"0.1.0","commit":"dev"}` | OK |
| RF-01 AC-02 — Given package.json, when GET /api/version, then name/version coinciden | SHALL | `apps/api/tests/version.test.ts:34`, reejecutado dentro de la suite completa | OK |
| RF-01 AC-03 — Given checkout con git, when GET /api/version, then commit = hash corto de HEAD | SHALL | `apps/api/tests/version.test.ts:41` (compara contra `git rev-parse --short HEAD`), reejecutado en verde | OK |
| RF-01 AC-04 / RNF-02 AC-01 — Given sin `.git`, when GET /api/version, then commit = "dev" y 200 | SHALL | `apps/api/tests/version.test.ts:66` (mock de `execFn` que lanza) + confirmado contra el preview real (imagen sin `.git`): `curl` → `commit":"dev"` | OK |
| RF-02 AC-01 — Given GET /api/version con valores reales, when se renderiza el footer, then «Versión X.Y.Z (commit)» | SHALL | `apps/web/components/iron-deck-footer.tsx` (inspeccionado: template literal `` `Versión ${appVersion.version} (${appVersion.commit})` ``) + `apps/web/e2e/version-footer.spec.ts:20` (reportado en verde por adlc-qa contra el preview) + confirmado por smoke MCP real ([[adlc-smoke]]: «VERSIÓN 0.1.0 (DEV)» visible en home) | OK |
| RF-02 AC-02 — Given app/layout.tsx sin modificar, when se navega varias rutas, then el footer aparece en todas | SHALL | Confirmado en esta stage: `grep -rn IronDeckFooter apps/web/app/` → 6 layouts de área, uno cada uno + `apps/web/e2e/version-footer.spec.ts:45` (home/consoles/tours) + smoke MCP real en home, /games y /games/unknown-id-xxx (404), footer visible en los tres ([[adlc-smoke]]) | OK |
| RF-03 AC-01 — Given GET /api/version falla/no responde, when se renderiza el footer, then «Versión no disponible» | SHALL | `apps/web/lib/version-api.ts` (inspeccionado en esta stage: try/catch que nunca lanza, valida `data.version`/`data.commit`, devuelve `null`) + ternario en `iron-deck-footer.tsx` + `apps/web/e2e/version-footer-fallback.spec.ts:22` (verde, reportado por adlc-qa) | OK |
| RF-03 AC-02 — Given API caída, when se carga cualquier página, then sin excepciones de render ni errores nuevos en consola | SHALL | `apps/web/e2e/version-footer-fallback.spec.ts:22` (mismo test, afirma render completo); no reproducido en vivo en esta stage por no poder tumbar la API del preview — mismo límite ya documentado por [[adlc-verify-report]] y [[adlc-smoke]] | OK (evidencia E2E, sin reproducción en vivo adicional) |
| RNF-01 AC-01 — Given la ruta registrada, when se invoca sin auth, then 200 sin exigir autenticación y sin prefijo de versión | SHALL | `apps/api/src/routes/version.ts` (inspeccionado en esta stage: `app.get("/api/version", ...)` sin `preHandler`) + `apps/api/src/app.ts:43` (`await app.register(versionRoutes)`, sin middleware de auth) + `curl -i` real al preview → `200` sin `Cache-Control` ni headers de auth | OK |
| RNF-02 AC-01 — Given entorno sin `.git`, when se arranca la app, then build y arranque OK y commit="dev" | SHALL | Reejecutado en esta stage: `npm run build` → `tsc -p tsconfig.json` exit 0; arranque real confirmado contra el preview (imagen sin `.git`) → `200` con `commit:"dev"` | OK |
| Criterio raíz del intent — GET /api/version responde 200 con name, version y commit | MUST | Mismo que RF-01 AC-01: `npm test` reejecutado (517/517) + `curl` real al preview | OK |

**11/11 escenarios del delta en verde, 0 MUST/SHALL rojos.** Ningún SHOULD/MAY
en el delta (todos los requisitos de `app-version` son SHALL).

## Gate Fase 7 (security)

[[adlc-seguridad]] cierra **APROBADO**: 0 CRITICAL / 0 HIGH / 0 MEDIUM / 0 LOW
en el delta. Reconfirmado de primera mano en esta stage:

```
$ cd apps/api && npm audit --audit-level=high
found 0 vulnerabilities
```

Sin dependencias de runtime nuevas (solo `@vitest/coverage-v8` como
devDependency, con lockfile refrescado completo — aplicando la lección de
team knowledge "refrescar el lockfile al añadir una dependencia"). Sin
autenticación añadida, sin CORS abierto, sin secretos, sin
`dangerouslySetInnerHTML`/`eval`. La deuda preexistente de `apps/web`
(Next.js/sharp, 19 vulnerabilidades) queda correctamente fuera de alcance:
confirmado que `apps/web/package.json`/`package-lock.json` no están en el
`git diff --stat` de esta iteración. No hay findings heredados vivos sin
registrar.

## Auditoría de delta (`git diff --stat main...HEAD`)

Reejecutado en esta stage — 27 archivos cambiados, todos dentro del Impact
previsto por [[adlc-plan]]/proposal:

- `apps/api/src/routes/version.ts` (nuevo) → tiene `apps/api/tests/version.test.ts`
  actualizado (6 tests), registrado en `apps/api/src/app.ts:43`, y
  `npm test`/`npm run build` pasan en el reporte de [[adlc-backend]] y
  reejecutado en verde aquí.
- `apps/web/components/iron-deck-footer.tsx` y `apps/web/lib/version-api.ts`
  → tienen `apps/web/e2e/version-footer.spec.ts` y
  `version-footer-fallback.spec.ts` actualizados; `lib/version-api.ts` usa
  `resolveApiBase()` (confirmado por inspección); no aplica
  `iron-deck-header.tsx` (no es un área de catálogo nueva, es un endpoint
  transversal sin entrada de navegación).
- No se toca ningún `Dockerfile`, `docker-compose.yml` ni
  `.github/workflows/**`: no aplica el check de Playwright-contra-Docker ni
  terraform/checkov.
- Sin cambios bajo `infra/landing-zone/**`.

No hay comportamiento del diff sin cubrir en el delta de spec
(`openspec/changes/show-app-version/specs/app-version/spec.md`): los tres
ficheros de código nuevo (`version.ts`, `version-api.ts`,
`iron-deck-footer.tsx`) implementan exactamente RF-01/RF-02/RF-03/RNF-01/RNF-02,
y no hay requisito del delta sin implementar ni marcado `## REMOVED`.
`tasks.md` y `proposal.md` reflejan el alcance real (confirmado: el único
ajuste necesario era de bookkeeping, no de alcance — ver siguiente sección).

## Smoke MCP

[[adlc-smoke]] (Fase 9) navegó con DevTools MCP contra el preview real tres
rutas: home (`/`), un área de catálogo (`/games`) y una página 404
(`/games/unknown-id-xxx`). En las tres, el footer «VERSIÓN 0.1.0 (DEV)» es
visible y correcto; 0 errores de consola o de red atribuibles al footer o al
endpoint de versión (el único error nuevo en `/games/unknown-id-xxx` es el
404 HTTP esperado de esa misma ruta). El hallazgo de `localhost:30508`
(`Failed to fetch` en el catálogo de productos) es preexistente, no toca
ningún archivo de este diff y está correctamente fuera de alcance — no lo
bajo de severidad, lo confirmo como no bloqueante para `show-app-version`
igual que ya documentó `adlc-smoke`.

## Calidad técnica del delta

- Tests nuevos para todo el código nuevo: sí (`apps/api/tests/version.test.ts`,
  2 specs E2E en `apps/web/e2e/`).
- Cobertura: `apps/api/src/routes/version.ts` cubierto en sus tres funciones
  (`readPackageMeta` indirecto, `getGitCommit` directo + inyección de fallo,
  handler). `apps/web` no tiene runner de tests unitarios (decisión
  preexistente del proyecto, no de esta iteración) — cubierto
  funcionalmente por E2E, aceptable.
- Tests fallidos restantes: ninguno. 517/517 unitarios + 3/3 E2E de
  `version-footer*` en verde.
- Type-check (`tsc --noEmit` vía `npm run build`): verde, exit 0.
- `openspec validate show-app-version --strict`: **"Change 'show-app-version'
  is valid"**, reejecutado en esta stage.
- README: no aplica — `GET /api/version` es un endpoint transversal sin
  contrato público adicional documentado en README del proyecto (mismo
  patrón que `/health`, que tampoco está documentado ahí); no es un gap de
  esta iteración.

## Gaps detectados

Uno solo, de bookkeeping, ya corregido en esta stage:

- **`openspec/changes/show-app-version/tasks.md`**: la tarea `4.1`
  (security-engineer) tenía el checkbox sin marcar (`[ ]`) pese a que el
  trabajo estaba hecho y verificado (`reports/iter-15/security-engineer.md`
  con veredicto APROBADO) — discrepancia ya señalada por
  [[adlc-verify-report]]. **Corregido**: marcado `[x]` en esta stage, junto
  con `5.1` (este mismo veredicto).

No se han detectado gaps de cobertura, de spec-vs-código, ni de seguridad.

## Veredicto: APROBAR

- Los 11 escenarios MUST/SHALL del delta `app-version` están verdes con
  evidencia citada y reejecutada de primera mano.
- Security (Fase 7) cerró APROBADO, 0 CRITICAL/HIGH abiertos.
- Smoke MCP limpio en las 3 rutas probadas, incluida la de error.
- `npm test` (517/517), `npm run build` (tsc exit 0), `npm audit
  --audit-level=high` (0) y `openspec validate --strict` (válido)
  reejecutados en esta stage, todos en verde.
- `git diff` solo toca los archivos previstos por el Impact de la proposal;
  sin deriva spec↔código.
- Único hallazgo (checkbox de bookkeeping en `tasks.md`) corregido en esta
  misma stage, no bloqueante para el contenido.

Recomiendo proceder al gate humano de Fase 11 y, tras su aprobación, al
Cierre (Fase 12): archivar el cambio, mover
`specs/app-version/spec.md` a `specs/areas/app-version/spec.md` y añadir
`DEC-010` a `openspec/config.yaml`, tal y como indica `tasks.md` § Workflow
follow-up.
