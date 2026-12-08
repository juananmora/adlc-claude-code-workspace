# Test plan iter-15 — show-deployed-version

Slug: show-deployed-version

Delta: [[openspec/changes/show-deployed-version/specs/version-info/spec.md]]
(capability `version-info`). Deriva de `adlc-criterios` y de `adlc-backend`
(backend ya construido, `apps/api/tests/version.test.ts`).

## Mapping criterio → test

| Criterio (G/W/T) | Tipo | Archivo:línea | Estado |
|---|---|---|---|
| RF-01/AC-01 GIVEN api arrancado, WHEN GET /api/version, THEN 200 name+version de package.json | MUST | apps/api/tests/version.test.ts:39 | verde |
| RF-01/AC-02 GIVEN GIT_COMMIT fijado, WHEN GET /api/version, THEN commit = GIT_COMMIT | MUST | apps/api/tests/version.test.ts:48 | verde |
| RF-01/AC-03 GIVEN sin fuente de commit, WHEN GET /api/version, THEN commit = "dev" | MUST | apps/api/tests/version.test.ts:55 | verde |
| RNF-02 GIVEN /api/version añadido, WHEN se ejecuta la suite, THEN /health sin cambios | MUST | apps/api/tests/products.test.ts (describe "health") | verde |
| RF-04 Tests del endpoint en verde | MUST | apps/api/tests/version.test.ts + `npm test` | verde |
| RF-02/AC-01 GIVEN API 200, WHEN se carga una página, THEN footer muestra «Versión X.Y.Z (commit)» | MUST | apps/web/e2e/footer-version.spec.ts:37 | **rojo** (footer estático, ver Riesgos) |
| RF-02/AC-02 el texto aparece en los 6 layouts | MUST | apps/web/e2e/footer-version.spec.ts:35-56 (bucle sobre 6 rutas) | **rojo** |
| RF-03/AC-01 GIVEN API caída, WHEN se carga la página, THEN «Versión no disponible» | MUST | apps/web/e2e/footer-version.spec.ts:59 | **rojo** |
| RF-03/AC-02 el resto de la página sigue operativa | MUST | apps/web/e2e/footer-version.spec.ts:74-78 (misma prueba) | **rojo** |
| RF-05 test del footer cubriendo ambos casos | MUST | apps/web/e2e/footer-version.spec.ts (7 tests) | **rojo** (ver Riesgos) |
| RNF-01 sin dependencias nuevas en apps/api | MUST | `git status --porcelain` + `package-lock.json` sin tocar | verde |
| RNF-01 sin dependencias nuevas en apps/web | MUST | pendiente: footer aún no implementado, nada que verificar todavía | n/a |
| RNF-03 npm audit --audit-level=high = 0 en apps/api | MUST | `npm audit --audit-level=high` en apps/api | verde (0 hallazgos) |
| RNF-03 npm audit --audit-level=high = 0 en apps/web | MUST | `npm audit --audit-level=high` en apps/web | **rojo preexistente** (19 vulns: 4 high, 2 critical en `next`/`sharp`, no introducidas por este cambio — ver Riesgos) |

## Capas

- Unit/Integración API: `cd apps/api; npm test` → 514/514 passing.
- Type check API: `cd apps/api; npx tsc --noEmit` → exit 0.
- E2E Web: `cd apps/web; PLAYWRIGHT_BROWSERS_PATH=/opt/playwright-browsers npx playwright test --workers=1` (navegador global preinstalado necesario en este entorno arm64; ver nota de entorno).
- Type check Web: `cd apps/web; npx tsc --noEmit -p tsconfig.json` → exit 0.
- Lint Web: `cd apps/web; npm run lint` → sin warnings/errores.
- Smoke MCP: rutas listadas abajo, contra el preview.
- `npm audit --audit-level=high` en `apps/api` y `apps/web`.

### Nota de entorno — Playwright en arm64

El `@playwright/test` fijado en `apps/web/package.json` (`^1.60.0`, instalado
`1.60.0`) no reconoce la convención de nombres de Chromium para `linux-arm64`
(el host de este agente es `aarch64`) y nunca encuentra el binario, sea cual
sea la revisión descargada. El binario global preinstalado en
`/opt/playwright/node_modules` (Playwright `1.64.1`) sí soporta `arm64` y
coincide exactamente con la revisión de Chromium ya presente en
`/opt/playwright-browsers` (`1248`). Para ejecutar la suite en este entorno
sin añadir dependencias (RNF-01 no afectado: no se tocó `package.json` ni
`package-lock.json` de `apps/web`) se enlazó `@playwright/test`,
`playwright-core` y `playwright` dentro de `apps/web/node_modules` al paquete
global equivalente (symlinks dentro de un `node_modules` creado por `npm
install` en esta sesión, no el árbol versionado) y se invocó el binario
`playwright` del PATH global con `PLAYWRIGHT_BROWSERS_PATH=/opt/playwright-browsers`.
Esto es un ajuste de ejecución local del agente QA, no un cambio de
dependencias del repositorio.

También se creó `apps/web/.env.local` (`NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`,
ignorado por `.gitignore`) porque no existía y sin él todo el catálogo
(no solo version-info) devuelve 404 al llamar a rutas relativas.

## Smoke MCP — rutas cubiertas (preview)

- `/`        → sin texto de versión en el footer (esperado, footer aún estático), 0 errores reales.
- `/about`   → 0 errores de consola.
- `/albums`  → 1 error `ERR_CONNECTION_REFUSED` a `localhost:32207` (fetch de cliente al puerto publicado del host, no accesible desde la red interna donde corre el navegador MCP — limitación del entorno, no bug de version-info).
- `/consoles`→ mismo error de entorno que `/albums`.
- `/games`   → mismo error de entorno.
- `/tours`   → mismo error de entorno.
- `curl` directo a la API del preview: `GET /api/version` → `200 {"name":"api","version":"0.1.0","commit":"dev"}` (RF-01 verificado en preview); `GET /health` → `200 {"status":"ok",...}` sin cambios (RNF-02 verificado en preview).

## Riesgos / gaps

1. **Frontend (tareas 2.1–2.3) no implementado todavía.** El footer
   (`apps/web/components/iron-deck-footer.tsx`) sigue siendo estático: no
   consulta `GET /api/version` ni muestra «Versión X.Y.Z (commit)» ni
   «Versión no disponible». Los 7 tests de `apps/web/e2e/footer-version.spec.ts`
   se escriben contra el contrato de RF-02/RF-03/RF-05 (no se suaviza ni se
   elimina ninguna aserción) y están en **rojo** por diseño: documentan el
   gap, no lo maquillan. Bloquea RF-02, RF-03, RF-05 y la verificación RNF-01
   de `apps/web` (no hay fetch nuevo que auditar todavía).
2. **`npm audit --audit-level=high` en `apps/web` tiene 19 hallazgos (4 high,
   2 critical) en `next` y `sharp`.** Confirmado con `git diff --stat
   HEAD~5 -- apps/web/package.json` que no hay cambios de dependencias
   recientes relacionados con este cambio: es deuda preexistente del
   proyecto, no introducida por `show-deployed-version`. RNF-03 tal y como
   está escrito en el delta exige 0 hallazgos en ambas apps sin distinguir
   "preexistente" de "nuevo"; se señala explícitamente para que
   security-engineer (tarea 4.1) decida si bloquea el gate o se registra como
   excepción conocida — no es responsabilidad de esta iteración arreglarlo
   (fuera del alcance de `show-deployed-version`).
3. Smoke MCP no pudo usar la URL pública del preview (`localhost:32464`)
   porque el navegador MCP corre en una red distinta a la de este agente;
   se usó el host interno (`preview...svc.cluster.local:3000`), tal y como
   indica la sección "Preview environment" del prompt de esta stage.
