# Test plan iter-15 — show-app-version

Slug: show-app-version

Delta de spec: [[openspec/changes/show-app-version/specs/app-version/spec.md]]
(capability `app-version`, requisitos RF-01, RF-02, RF-03, RNF-01, RNF-02).

## Mapping criterio → test

| Criterio (G/W/T) | Tipo | Archivo:línea | Estado |
|---|---|---|---|
| RF-01 AC-01: GET /api/version responde 200 con name, version, commit | MUST | apps/api/tests/version.test.ts:25 | verde |
| RF-01 AC-02: name/version coinciden con package.json | MUST | apps/api/tests/version.test.ts:34 | verde |
| RF-01 AC-03: commit es el hash corto de git cuando hay metadatos | MUST | apps/api/tests/version.test.ts:41 + getGitCommit:55 | verde |
| RF-01 AC-04 / RNF-02 AC-01: commit degrada a "dev" sin metadatos de git | MUST | apps/api/tests/version.test.ts:66 | verde |
| RNF-01 AC-01: sin autenticación ni prefijo de versión | MUST | apps/api/tests/version.test.ts:48 | verde |
| RF-02 AC-01: footer muestra «Versión X.Y.Z (commit)» con los valores reales de GET /api/version | MUST | apps/web/e2e/version-footer.spec.ts:20 | verde |
| RF-02 AC-02: el footer con versión aparece en varias rutas (home, consoles, tours) | MUST | apps/web/e2e/version-footer.spec.ts:45 | verde |
| RF-03 AC-01/AC-02: footer degrada a «Versión no disponible» sin API, resto de la página funcional, sin errores de consola | MUST | apps/web/e2e/version-footer-fallback.spec.ts:22 | verde |

## Capas

- Unit + integración API: `cd apps/api && npm test`
- Type check / build API: `cd apps/api && npm run build`
- Cobertura + JUnit API: `cd apps/api && npx vitest run --reporter=default --reporter=junit --outputFile.junit=../../reports/iter-15/junit/unit.xml --coverage.enabled --coverage.reporter=lcov --coverage.reportsDirectory=../../reports/iter-15/coverage`
- E2E (happy path, RF-02): `cd apps/web && PLAYWRIGHT_BASE_URL=<web> PLAYWRIGHT_API_BASE_URL=<api> playwright test --workers=1 e2e/version-footer.spec.ts`
- E2E (fallback, RF-03): requiere una instancia de `apps/web` con la API inalcanzable (ver Notas de proceso); `playwright test --workers=1 e2e/version-footer-fallback.spec.ts`
- npm audit API: `cd apps/api && npm audit --audit-level=high`

## Datos de prueba

- `apps/api/package.json` real (`name: "api"`, `version: "0.1.0"`) como fuente de verdad para RF-01 AC-02.
- Commit real del checkout (`git rev-parse --short HEAD`) para el caso con `.git` disponible.
- Imagen/entorno sin `.git` → el preview corre contra Docker sin carpeta `.git` (confirmado: `GET /api/version` del preview devuelve `commit: "dev"`), cubriendo RNF-02 en un entorno real, no solo mockeado.

## Notas de proceso

- El entorno de preview (`preview....svc.cluster.local`) ya corre la app construida por la factoría; no se ha levantado la app para los tests de happy path, solo se apunta Playwright a sus direcciones internas (API `:4000`, Web `:3000`).
- Para el escenario RF-03 (API caída) no hay acceso a `docker compose stop api` sobre el preview (ni `docker` disponible en este workload — ver AVISO del reporte): se instanció una copia local de `apps/web` (`next dev -p 3099`) con `NEXT_PUBLIC_API_BASE_URL`/`API_BASE_URL_INTERNAL` apuntando a un puerto sin nada escuchando, equivalente a la API detenida (el fetch del server component falla con `ECONNREFUSED`, igual que si el contenedor `api` estuviera parado). El proceso se detuvo al terminar.
- La regresión de la suite E2E completa contra el preview (`catalog`, `consoles`, `games`, `albums`, `tours`, `home` — filtros y búsqueda con fetch client-side) falla por un desajuste de entorno preexistente y no relacionado con este cambio: el bundle del preview trae `NEXT_PUBLIC_API_BASE_URL=localhost:4000` horneado en build, inalcanzable desde el navegador de este Pod y fuera de la lista `CORS_ORIGIN` por defecto de `apps/api` (`:3000`/`:3001`). Se confirmó levantando `apps/api` + `apps/web` en local, alineados (puerto `3001`, API `127.0.0.1:4000`): las mismas 13 specs (`home`, `catalog`, `consoles`) + las 2 nuevas de `version-footer` pasan 15/15. El footer (server component) no depende de fetch client-side, por eso sus tests sí pasan contra el preview tal cual.

## Riesgos identificados

- La suite E2E de áreas con búsqueda/filtro (`catalog`, `consoles`, `games`, `albums`, `tours`) no se puede validar de extremo a extremo contra el preview actual por el desajuste de `NEXT_PUBLIC_API_BASE_URL`/CORS descrito arriba; es un gap de la infraestructura de preview, no de este cambio, pero conviene que `cicd-engineer`/`cloud-architect` lo revisen en una iteración futura (riesgo documentado, no bloqueante para `show-app-version`).
- No se ejecuta el escenario literal de `docker compose stop api` (no hay `docker` en este workload): la degradación RF-03 se prueba con un `apps/web` local apuntando a un puerto sin nada escuchando, que reproduce el mismo fallo de conexión que tendría la API parada, pero no es exactamente el mismo mecanismo que parar el contenedor.
