## Skills ejecutadas
- Skill(skill: "generate-product-api") → aplicada

# backend-engineer — show-app-version (iter-15)

Slug: show-app-version

## Alcance

Fase 6, solo tareas de `backend-engineer` en `openspec/changes/show-app-version/tasks.md`:
1.1, 1.2 y 1.3 (`GET /api/version`). No toco las tareas de `frontend-engineer`
(2.1/2.2), `qa-engineer` (3.1/3.2), `security-engineer` (4.1) ni `reviewer` (5.1).

Requisitos cubiertos del delta [[adlc-criterios]] / spec `app-version`
(`openspec/changes/show-app-version/specs/app-version/spec.md`): **RF-01**
(`GET /api/version` responde `name`/`version`/`commit`), **RNF-01** (sin auth,
sin caché, sin prefijo de versión) y **RNF-02** (la obtención del commit
degrada a `"dev"` sin romper build/arranque). No cambio el alcance de la spec:
implementación 1:1 con lo acordado en el plan ([[adlc-plan]]) y la arquitectura
([[adlc-arquitectura]]); no hizo falta tocar nada de `openspec/changes/show-app-version/specs/`.

## Áreas creadas/modificadas

- `apps/api/src/routes/version.ts` (nuevo): plugin Fastify que registra
  `GET /api/version`. Lee `name`/`version` de `apps/api/package.json` vía
  `fs.readFileSync` (resuelto con `import.meta.url`, válido tanto en
  `src/routes/version.ts` como en `dist/routes/version.js` — ambos quedan dos
  niveles por debajo de la raíz de `apps/api`, coincide con el `Dockerfile`
  existente que copia `package.json` a `/app/package.json`). Exporta también
  `getGitCommit(execFn = execSync)`, que ejecuta `git rev-parse --short HEAD`
  en un `try/catch` y degrada a `"dev"` ante cualquier error (sin `.git`, git
  no disponible, etc.) — `execFn` es inyectable para tests sin necesitar
  `vi.mock`.
- `apps/api/src/app.ts` (modificado): import y `await app.register(versionRoutes)`
  junto al resto de rutas (`productsRoutes`, `albumsRoutes`, `gamesRoutes`,
  `consolesRoutes`, `toursRoutes`). Sin cambios en CORS, error handler ni
  `setNotFoundHandler`.
- `apps/api/tests/version.test.ts` (nuevo): 6 tests —
  - `GET /api/version` → 200 con `name`, `version`, `commit`.
  - `name`/`version` coinciden exactamente con `apps/api/package.json`.
  - `commit` coincide con `git rev-parse --short HEAD` ejecutado en el propio
    test (repo con `.git` disponible) y matchea `^[0-9a-f]{7,}$`.
  - Sin cabeceras de autenticación exigidas (200 sin credenciales).
  - `getGitCommit()` real devuelve un hash corto válido.
  - `getGitCommit(execFnQueThrowsSimulandoSinGit)` → `"dev"` (cubre RNF-02 sin
    `.git`/con git fallando).

No se añadió ninguna dependencia npm nueva (usa `node:child_process` y
`node:fs`, ambos builtin).

## Resultado de validación

```
$ npm test
 Test Files  7 passed (7)
      Tests  517 passed (517)   # incluye los 6 nuevos de version.test.ts, 0 regresiones

$ npx tsc --noEmit
(exit 0, sin warnings)

$ npm run build
(exit 0 — tsc -p tsconfig.json)
```

Smoke manual tras `npm run build`: `node dist/server.js` (PORT=4123) +
`curl -i http://127.0.0.1:4123/api/version` →

```
HTTP/1.1 200 OK
content-type: application/json; charset=utf-8
{"name":"api","version":"0.1.0","commit":"95d24a1"}
```

Sin cabecera `Cache-Control` ni de autenticación; el `commit` coincide con
`git rev-parse --short HEAD` del checkout (confirma RNF-01 y RF-01 también
desde el build compilado, no solo en tests contra `src/`).

## Endpoints expuestos

```
GET /api/version
→ 200 { "name": "api", "version": "0.1.0", "commit": "95d24a1" }  (o "dev" sin .git)
```

Ejemplo:
```bash
curl -s http://localhost:4000/api/version
```

## Cambios en apps/api/src/app.ts

Añadidos: `import { versionRoutes } from "./routes/version.js";` y
`await app.register(versionRoutes);`. Ningún otro cambio.

## Pendientes / handoffs

- **frontend-engineer** (tareas 2.1/2.2): el contrato real ya está disponible
  — `GET /api/version` devuelve `{ name, version, commit }`, 200 siempre que
  `apps/api` esté arriba, sin envoltorio adicional. Puede construir
  `fetchVersion()` y el footer contra este shape.
- **qa-engineer** (3.1/3.2): `npm test` y `npm run build` en verde (evidencia
  arriba); falta el smoke manual contra Docker (imagen runtime sin `.git` →
  debe ver `commit: "dev"`).
- **security-engineer** (4.1): no hay dependencia npm nueva ni autenticación
  añadida; pendiente su `npm audit --audit-level=high` formal.

No quedan tareas de `backend-engineer` abiertas en este delta.
