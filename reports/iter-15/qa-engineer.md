## Skills ejecutadas
- Skill(skill: "generate-tests") → aplicada

# qa-engineer — show-app-version (iter-15)

Slug: show-app-version

Fase 6 (qa-engineer, obligatoria), tareas 3.1 y 3.2 de `openspec/changes/show-app-version/tasks.md`. Delta de spec consumido: `openspec/changes/show-app-version/specs/app-version/spec.md` (capability `app-version`, requisitos RF-01/RF-02/RF-03/RNF-01/RNF-02), derivado de [[adlc-criterios]], [[adlc-backend]] y [[adlc-frontend]] (plan en [[adlc-plan]]). No ha hecho falta tocar el alcance de la spec: todo lo pedido en RF-01/RF-02/RF-03/RNF-01/RNF-02 tenía ya tests verdes o se cubre con los nuevos de esta fase.

Test plan completo: `reports/iter-15/qa-test-plan.md`.

## AVISO

- Este workload no tiene `docker`/`docker compose` instalados: no se puede ejecutar literalmente `docker compose stop api` (tarea 3.2 del plan). En su lugar se usó el entorno de preview ya en marcha (construido por la factoría sobre Docker/K8s, API real sin `.git`) para el camino feliz, y una instancia local de `apps/web` apuntando a un puerto sin nada escuchando para simular la API caída (ver «Notas de proceso» del test plan). El resultado observable (fallback «Versión no disponible», `commit: "dev"` sin `.git`) es el mismo que pedía la tarea.

## Tabla de criterios

| Criterio (G/W/T) | Archivo:línea | Estado |
|---|---|---|
| RF-01 AC-01: GET /api/version → 200 con name, version, commit | apps/api/tests/version.test.ts:25 | verde |
| RF-01 AC-02: name/version == package.json | apps/api/tests/version.test.ts:34 | verde |
| RF-01 AC-03: commit = git rev-parse --short HEAD | apps/api/tests/version.test.ts:41 | verde |
| RF-01 AC-04 / RNF-02 AC-01: commit degrada a "dev" sin .git | apps/api/tests/version.test.ts:66 (mock) + preview real (ver abajo) | verde |
| RNF-01 AC-01: sin auth, sin prefijo de versión | apps/api/tests/version.test.ts:48 | verde |
| RF-02 AC-01: footer «Versión X.Y.Z (commit)» con valores reales | apps/web/e2e/version-footer.spec.ts:20 | verde |
| RF-02 AC-02: footer en varias rutas (home, consoles, tours) | apps/web/e2e/version-footer.spec.ts:45 | verde |
| RF-03 AC-01/AC-02: fallback «Versión no disponible», resto de la página OK, 0 errores consola | apps/web/e2e/version-footer-fallback.spec.ts:22 | verde |
| Regresión: 511 tests preexistentes de apps/api (products, albums, games, consoles, tours, albums-review) | apps/api/tests/*.test.ts | verde (0 regresiones) |

## 1. `npm test` completo en apps/api (tarea 3.1)

```
$ cd apps/api && npm test

> api@0.1.0 test
> vitest run

 RUN  v4.1.12 /data/tmp/aidlc-mock-workspaces/72acaafe-048a-4b0c-8878-49972a0f4fef/apps/api

 ✓ tests/albums-review.test.ts (99 tests) 45ms
 ✓ tests/games.test.ts (190 tests) 46ms
 ✓ tests/consoles.test.ts (127 tests) 42ms
 ✓ tests/albums.test.ts (11 tests) 49ms
 ✓ tests/tours.test.ts (75 tests) 39ms
 ✓ tests/version.test.ts (6 tests) 41ms
 ✓ tests/products.test.ts (9 tests) 38ms

 Test Files  7 passed (7)
      Tests  517 passed (517)
   Duration  907ms
```

## 2. `npm run build` (type-check) completo en apps/api (tarea 3.1)

```
$ cd apps/api && npm run build

> api@0.1.0 build
> tsc -p tsconfig.json

(exit 0, sin warnings ni errores)
```

## 3. Cobertura + JUnit (apps/api)

Se añadió `@vitest/coverage-v8@^4.1.12` como devDependency (no existía ninguna en el proyecto) para poder generar LCOV; se refrescó el lockfile completo con `npm install` (lección de team knowledge sobre refrescar transitivas, no solo la dependencia nueva) y se confirmó `npm audit --audit-level=high` → **0 hallazgos** tras el cambio.

```
$ npx vitest run --reporter=default --reporter=junit \
    --outputFile.junit=../../reports/iter-15/junit/unit.xml \
    --coverage.enabled --coverage.reporter=lcov \
    --coverage.reportsDirectory=../../reports/iter-15/coverage

 ✓ tests/albums.test.ts (11 tests) 43ms
 ✓ tests/games.test.ts (190 tests) 52ms
 ✓ tests/albums-review.test.ts (99 tests) 47ms
 ✓ tests/consoles.test.ts (127 tests) 56ms
 ✓ tests/version.test.ts (6 tests) 55ms
 ✓ tests/tours.test.ts (75 tests) 43ms
 ✓ tests/products.test.ts (9 tests) 44ms

 Test Files  7 passed (7)
      Tests  517 passed (517)

JUNIT report written to reports/iter-15/junit/unit.xml
```

- JUnit: `reports/iter-15/junit/unit.xml` (517 tests, 0 failures).
- Cobertura LCOV: `reports/iter-15/coverage/lcov.info` (incluye `src/routes/version.ts` con sus 3 funciones exportadas/instanciadas).

## 4. E2E Playwright — footer con versión (tareas 3.2)

Entorno: `apps/web` corriendo en el preview `http://preview.aof-preview-72acaafe-048a-4b0c-8878-49972a0f4fef.svc.cluster.local:3000`, `apps/api` en `…:4000` (ya en marcha, no se ha levantado nada para esta parte). `playwright` ejecutado con `--workers=1` (binario global 1.64.1 de `/opt/playwright`, symlinkeado dentro de `apps/web/node_modules` sin tocar `package.json`/`package-lock.json` — lección de team knowledge para hosts arm64).

```
$ curl -s http://preview...:4000/api/version
{"name":"api","version":"0.1.0","commit":"dev"}
```

(`commit: "dev"` confirma RNF-02 contra una imagen real sin `.git`, no solo el mock del unit test.)

```
$ PLAYWRIGHT_BASE_URL=http://preview...:3000 PLAYWRIGHT_API_BASE_URL=http://preview...:4000 \
  playwright test --workers=1 --reporter=list,junit e2e/version-footer.spec.ts

Running 2 tests using 1 worker

  ✓  1 … AC-01 el footer muestra «Versión X.Y.Z (commit)» en home, con los valores de GET /api/version (182ms)
  ✓  2 … AC-02 el footer con versión aparece en varias rutas distintas (consoles, tours) (437ms)

  2 passed (807ms)
```

Para RF-03 (API caída) se instanció localmente `apps/web` (`next dev -p 3099`) con `NEXT_PUBLIC_API_BASE_URL`/`API_BASE_URL_INTERNAL` apuntando a un puerto sin nada escuchando (equivalente a parar el contenedor `api` — ver AVISO):

```
$ PLAYWRIGHT_BASE_URL=http://127.0.0.1:3099 \
  playwright test --workers=1 --reporter=list,junit e2e/version-footer-fallback.spec.ts

Running 1 test using 1 worker

  ✓  1 … AC-01/AC-02 el footer muestra «Versión no disponible» si la API no responde, sin romper el resto de la página (884ms)

  1 passed (1.1s)
```

JUnit E2E combinado (ambas suites): `reports/iter-15/junit/e2e.xml` (3 tests, 0 failures).

### Capturas

![AC-01 · footer con «Versión 0.1.0 (dev)» en home, contra el preview](reports/iter-15/e2e/ac-01.png)

![AC-02 · footer con versión visible en consoles y tours](reports/iter-15/e2e/ac-02.png)

![AC-03 · footer con «Versión no disponible» y el resto de la página (header, hero) renderizando con normalidad](reports/iter-15/e2e/ac-03.png)

## 5. Regresión E2E del resto del catálogo

Se ejecutó la suite completa de `apps/web/e2e` (65 specs) contra el preview para buscar regresiones. 21 fallaron, todas en áreas con búsqueda/filtro client-side (`catalog`, `consoles` [buscador/chips], `games`, `albums`, `tours`, `home`) con `ERR_CONNECTION_REFUSED`/CORS hacia `localhost:4000`. Se diagnosticó como **desajuste preexistente de entorno, no una regresión de este cambio**: el bundle del preview trae horneado `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000` (inalcanzable desde el navegador de este Pod) y el `CORS_ORIGIN` por defecto de `apps/api` solo admite `:3000`/`:3001`. Se confirmó levantando `apps/api` + `apps/web` en local alineados (puerto `3001`, `CORS_ORIGIN` por defecto, API en `127.0.0.1:4000`): las mismas specs de `home`, `catalog` y `consoles` (13) más las 2 nuevas de `version-footer` pasan **15/15**. El footer es un server component (no depende de fetch client-side), por eso sus tests sí pasan tal cual contra el preview. Procesos locales detenidos y `.env.local` de prueba eliminado al terminar; no queda ningún proceso `next`/`tsx` en background.

Este gap de infraestructura del preview (no de `show-app-version`) queda documentado como riesgo en `qa-test-plan.md`.

## Cobertura y gaps

- `apps/api/src/routes/version.ts` cubierto: `readPackageMeta` (indirectamente vía la ruta), `getGitCommit` (directo + inyección de fallo) y el handler `GET /api/version`.
- `apps/web/lib/version-api.ts` y `apps/web/components/iron-deck-footer.tsx` cubiertos funcionalmente por los dos specs E2E (camino feliz contra API real del preview, degradación contra API inalcanzable). No hay runner de tests unitarios en `apps/web` (decisión preexistente del proyecto, no de esta iteración).
- Gap documentado: no se ha podido reproducir el camino feliz de RF-02/RF-03 ni la regresión de búsqueda/filtro contra `docker compose` real (no hay `docker` en este workload) — ver AVISO.

## Tareas

Actualizado `openspec/changes/show-app-version/tasks.md`: 3.1 y 3.2 marcadas `[x]` con la evidencia de este reporte.
