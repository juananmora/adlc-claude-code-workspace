## Skills ejecutadas
- Skill(skill: "generate-product-api") → aplicada

# Backend Engineer — show-deployed-version (iter-15)

Delta aplicado: [[openspec/changes/show-deployed-version/specs/version-info/spec.md]]
(capability `version-info`), tareas 1.1–1.4 de `tasks.md`. Sin cambios de
alcance sobre el delta: implementación exactamente como la fija RF-01 y el
orden de fuentes de `design.md`.

## Áreas creadas/modificadas

- `apps/api/src/routes/version.ts` (nuevo): plugin Fastify con
  `GET /api/version`. Lee `name`/`version` de `apps/api/package.json` en
  tiempo de ejecución (`fs.readFileSync` + `fileURLToPath(import.meta.url)`,
  sin import JSON para no romper `rootDir: "src"` de `tsconfig.json`).
  Resuelve `commit` con el orden de `design.md`: `process.env.GIT_COMMIT` →
  `git rev-parse --short HEAD` (`child_process.execSync`, envuelto en
  `try/catch`) → `"dev"`. Responde siempre `200`.
- `apps/api/src/app.ts`: registra `versionRoutes` junto a las rutas
  existentes (`products`, `albums`, `games`, `consoles`, `tours`). No se
  toca el handler `/health` ni el error/not-found handler.
- `apps/api/tests/version.test.ts` (nuevo): 3 tests con
  `buildApp()` + `app.inject()`, patrón de `apps/api/tests/products.test.ts`:
  - shape 200 con `name`/`version` iguales a `apps/api/package.json` y
    `commit` no vacío (AC-01 de RF-01).
  - `commit` igual a `GIT_COMMIT` cuando la variable está fijada (AC-02).
  - `commit: "dev"` cuando no hay `GIT_COMMIT` ni `git` resoluble (`PATH`
    vaciado en el test) (AC-03).

## Resultado de verificación

- `npm test` en `apps/api`: **514/514 passing** (511 previos + 3 nuevos de
  `version.test.ts`). El `describe("health")` de
  `apps/api/tests/products.test.ts` pasa sin modificaciones (RNF-02,
  tarea 1.3 verificada).
- `npx tsc --noEmit` en `apps/api`: exit 0, sin warnings.
- `git status --porcelain apps/api`: solo `src/app.ts` modificado y los dos
  ficheros nuevos (`src/routes/version.ts`, `tests/version.test.ts`).
  `apps/api/package.json` y `apps/api/package-lock.json` sin cambios
  (RNF-01, tarea 1.4 verificada): la implementación usa solo
  `node:child_process`, `node:fs`, `node:url`, `node:path` del runtime y
  `fastify` ya instalado.
- `openspec validate show-deployed-version --strict`: válido.

## Endpoint expuesto

```
GET /api/version
→ 200 { "name": "api", "version": "0.1.0", "commit": "<hash-corto>" | "dev" }
```

Ejemplo (`git rev-parse` accesible en dev):
```bash
curl -s http://localhost:4000/api/version
# {"name":"api","version":"0.1.0","commit":"6879754"}
```

Con `GIT_COMMIT` inyectado (p. ej. en build/CI):
```bash
GIT_COMMIT=abcdef1 node dist/server.js
curl -s http://localhost:4000/api/version
# {"name":"api","version":"0.1.0","commit":"abcdef1"}
```

Sin fuente de commit (contenedor sin `.git` y sin `GIT_COMMIT`):
```bash
curl -s http://localhost:4000/api/version
# {"name":"api","version":"0.1.0","commit":"dev"}
```

`GET /health` sin cambios: `{"status":"ok","uptimeHuman":"9m"}`.

## Cambios en apps/api/src/app.ts

Import y registro de `versionRoutes` (dos líneas añadidas), sin tocar nada
más: ni `/health`, ni el `setErrorHandler`/`setNotFoundHandler`, ni el orden
de registro de las rutas existentes.

## Pendientes / handoffs

- **frontend-engineer** (tareas 2.x): el footer de `apps/web` debe consumir
  `GET /api/version` vía `resolveApiBase()` y mostrar «Versión X.Y.Z
  (commit)», con degradación a «Versión no disponible». Contrato de
  respuesta estable: `{ name, version, commit }`, siempre `200`.
- El preview aún sirve la rama previa a este cambio (`GET /api/version`
  devuelve 404 en este momento); se espera que el motor reconstruya tras el
  push de esta stage. La verificación 6.1 en preview es de una stage
  posterior.
- No se ha tocado `apps/api/Dockerfile` ni CI (Non-Goal explícito de
  `design.md`): sin variable `GIT_COMMIT` inyectada en build, el endpoint en
  contenedor degradará a `"dev"`, tal como exige el contrato.
