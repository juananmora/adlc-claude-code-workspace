## Skills ejecutadas
- Skill(skill: "generate-tests") → aplicada

# QA Engineer — show-deployed-version (iter-15)

Delta: [[openspec/changes/show-deployed-version/specs/version-info/spec.md]]
(capability `version-info`), [[openspec/changes/show-deployed-version/design.md]].
Trabajo contra el contrato fijado por `adlc-criterios` (RF-01 a RF-05,
RNF-01 a RNF-03) y sobre lo ya construido en `adlc-backend` (grupo 3 de
`tasks.md`: 3.1 footer-version.spec.ts, 3.2 smoke de consola/red en preview,
3.3 `npm audit` en ambas apps).

Test plan completo: `reports/iter-15/qa-test-plan.md`.

## Hallazgo principal: el frontend (grupo 2 de tasks.md) no está implementado todavía

Al empezar esta stage, `apps/web/components/iron-deck-footer.tsx` sigue
siendo un componente estático (sin fetch a `GET /api/version`); las tareas
2.1–2.3 siguen abiertas (sin artefacto `adlc-frontend` en el grafo del
intent). Esto bloquea completar en verde RF-02, RF-03 y RF-05. Se ha escrito
el test E2E contra el contrato exacto del delta (no se suaviza ninguna
aserción) y se deja en **rojo** como evidencia reproducible del gap, tal y
como exige la regla de no maquillar pipelines.

## Tabla de criterios G/W/T

| Criterio | Archivo:línea | Estado |
|---|---|---|
| RF-01/AC-01 200 con name+version de package.json | apps/api/tests/version.test.ts:39 | verde |
| RF-01/AC-02 commit = GIT_COMMIT cuando está fijado | apps/api/tests/version.test.ts:48 | verde |
| RF-01/AC-03 commit = "dev" sin fuente disponible | apps/api/tests/version.test.ts:55 | verde |
| RF-04 tests del endpoint en verde | `npm test` en apps/api | verde (514/514) |
| RNF-02 GET /health sin cambios de contrato | apps/api/tests/products.test.ts (describe "health") | verde |
| RF-02/AC-01 texto «Versión X.Y.Z (commit)» con API 200 | apps/web/e2e/footer-version.spec.ts:37 | **rojo** (footer sin implementar) |
| RF-02/AC-02 texto en los 6 layouts | apps/web/e2e/footer-version.spec.ts:35-56 | **rojo** |
| RF-03/AC-01 «Versión no disponible» con API caída | apps/web/e2e/footer-version.spec.ts:59 | **rojo** |
| RF-03/AC-02 resto de la página operativo | apps/web/e2e/footer-version.spec.ts:74-78 | **rojo** |
| RF-05 test del footer cubriendo ambos casos | apps/web/e2e/footer-version.spec.ts (7 tests) | **rojo** |
| RNF-01 sin deps nuevas en apps/api | `git status --porcelain apps/api` | verde |
| RNF-01 sin deps nuevas en apps/web | n/a (footer no implementado aún) | pendiente de 2.1 |
| RNF-03 audit=0 en apps/api | `npm audit --audit-level=high` | verde (0 hallazgos) |
| RNF-03 audit=0 en apps/web | `npm audit --audit-level=high` | **rojo preexistente** (ver Riesgos) |

## Output literal — `npm test` en apps/api

```
 ✓ tests/products.test.ts (9 tests) 55ms
 ✓ tests/games.test.ts (190 tests) 56ms
 ✓ tests/consoles.test.ts (127 tests) 50ms
 ✓ tests/version.test.ts (3 tests) 50ms
 ✓ tests/albums-review.test.ts (99 tests) 60ms
 ✓ tests/albums.test.ts (11 tests) 49ms
 ✓ tests/tours.test.ts (75 tests) 48ms

 Test Files  7 passed (7)
      Tests  514 passed (514)
```

`npx tsc --noEmit` en apps/api: exit 0.

## Output literal — `npx playwright test --workers=1` en apps/web

Suite completa (69 specs preexistentes + `footer-version.spec.ts` nuevo),
contra `npm run dev` local (API :4000, Web :3000, `.env.local` creado con
`NEXT_PUBLIC_API_BASE_URL=http://localhost:4000` — no existía y sin él todo
el catálogo fallaba, no solo version-info):

```
63 passed (2.5m)
7 failed
  [chromium] › footer-version.spec.ts › / (app/(main)) ... Versión X.Y.Z (commit)
  [chromium] › footer-version.spec.ts › /about (app/about) ... Versión X.Y.Z (commit)
  [chromium] › footer-version.spec.ts › /albums (app/albums) ... Versión X.Y.Z (commit)
  [chromium] › footer-version.spec.ts › /consoles (app/consoles) ... Versión X.Y.Z (commit)
  [chromium] › footer-version.spec.ts › /games (app/games) ... Versión X.Y.Z (commit)
  [chromium] › footer-version.spec.ts › /tours (app/tours) ... Versión X.Y.Z (commit)
  [chromium] › footer-version.spec.ts › API caída › Versión no disponible
```

Error en todos: `Received string: "IRON DECKDemo · 2026© 2026 IRON DECK — No
es una tienda real."` (el footer estático de hoy) en vez del texto de
versión esperado. **Los 63 tests preexistentes siguen en verde**: no se ha
roto nada del catálogo existente. `npx tsc --noEmit -p tsconfig.json` y `npm
run lint` en apps/web: ambos exit 0 / sin warnings.

Nota de entorno (detallada en `qa-test-plan.md`): el `@playwright/test`
fijado en `package.json` (`1.60.0`) no soporta la convención de nombres
`linux-arm64` de este host y nunca encuentra el Chromium instalado, sea cual
sea la revisión; se usó el binario Playwright 1.64.1 ya preinstalado en el
entorno (`/opt/playwright`, compatible con `PLAYWRIGHT_BROWSERS_PATH=/opt/
playwright-browsers`) enlazando (symlink, sin tocar `package.json` ni
`package-lock.json`) los tres paquetes de Playwright dentro del
`node_modules` de `apps/web` que esta stage tuvo que `npm install` (no
existía al empezar). Ningún cambio de dependencias versionado.

## `npm audit --audit-level=high`

- `apps/api`: **0 vulnerabilidades**. RNF-03 cumplido.
- `apps/web`: **19 vulnerabilidades (13 moderate, 4 high, 2 critical)** en
  `next` (varias CVE de Next.js 15.1.6) y `sharp`/`postcss-selector-parser`
  transitivas. Confirmado con `git diff --stat HEAD~5 -- apps/web/package.json
  apps/web/package-lock.json` que **no hay cambios de dependencias recientes**
  relacionados con este intent: es deuda preexistente del proyecto, no
  introducida por `show-deployed-version`. Se traslada explícitamente a
  security-engineer (tarea 4.1) para que decida si bloquea el gate RNF-03 o
  se registra como excepción — arreglarlo (actualizar Next.js/sharp) está
  fuera del alcance de este cambio.

## Smoke MCP — rutas cubiertas (preview)

Preview interno: `http://preview.aof-preview-74028f82-224d-4c00-b343-0ae052f097e6.svc.cluster.local:3000`
(el navegador MCP no alcanza la URL pública `localhost:32464`, corre en otra
red; se usó el host interno tal y como indica el prompt de esta stage).

- `/` → footer sin texto de versión (esperado, estático todavía), 0 errores
  reales de consola.
  ![Footer sin versión en el preview](reports/iter-15/e2e/preview-footer-sin-version.png)
- `/about` → 0 errores de consola.
- `/albums`, `/consoles`, `/games`, `/tours` → 1 `ERR_CONNECTION_REFUSED` a
  `localhost:32207` en cada una: fetch de cliente al puerto publicado del
  host, no accesible desde la red interna donde corre el navegador MCP —
  limitación de este entorno de smoke, no un bug de version-info (no guarda
  relación con `/api/version`, que se consulta siempre por el host interno
  en SSR).
- `curl` directo a la API del preview:
  - `GET /api/version` → `200 {"name":"api","version":"0.1.0","commit":"dev"}`
    (RF-01 confirmado en preview; el contenedor no tiene `.git`, degrada a
    `"dev"` tal como exige el contrato).
  - `GET /health` → `200 {"status":"ok","uptimeHuman":"1m"}` sin cambios
    (RNF-02 confirmado en preview).

Capturas del caso rojo de Playwright (evidencia del footer sin implementar):

![Footer home sin texto de versión (test rojo)](reports/iter-15/e2e/footer-version-home-rojo.png)
![Footer con API caída sin «Versión no disponible» (test rojo)](reports/iter-15/e2e/footer-version-caida-rojo.png)

## Lo que no se ha podido probar y por qué

- RF-02, RF-03 y RF-05 no se pueden marcar en verde: el footer no consulta
  todavía `GET /api/version` (tareas 2.1/2.2 de `tasks.md`, pendientes de
  frontend-engineer). El test `apps/web/e2e/footer-version.spec.ts` queda
  escrito y listo; re-ejecutar `npm run test:e2e` en `apps/web` en cuanto el
  footer esté implementado debería ponerlo en verde sin tocar el spec.
- RNF-01 de `apps/web` no se puede verificar todavía (no hay fetch nuevo
  cuyo diff de dependencias comprobar).
- RNF-03 de `apps/web` está en rojo por deuda preexistente (Next.js/sharp),
  no por este cambio; no se ha intentado arreglar (fuera de alcance).
- El smoke MCP del catálogo (no version-info) muestra un error de red
  esperado por la topología de este entorno (puerto publicado no accesible
  desde la red del navegador MCP); no bloquea esta iteración.

## Cobertura y gaps

- Backend (`GET /api/version`): cobertura completa, verde, sin gaps.
- Frontend/E2E (footer): test escrito con cobertura completa del contrato
  (6 layouts × caso ok + 1 caso de caída con verificación de resto de página
  operativa), en rojo a la espera de la implementación. No se ha reducido
  el alcance del test para maquillar el resultado.
- Seguridad: bloqueante nuevo = ninguno; bloqueante preexistente señalado a
  security-engineer.
