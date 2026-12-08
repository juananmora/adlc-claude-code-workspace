# qa-engineer — add-health-uptime-human (iter-14)

## Skills ejecutadas
- Skill(skill: "generate-tests") → aplicada (verificación de la suite Vitest existente + smoke manual del contrato `GET /health`; no se añaden tests nuevos porque RF-03/AC-01 del delta [[adlc-qa]] ya quedó cubierto por `backend-engineer` en `apps/api/tests/products.test.ts`, que es donde vive el único test afectado por este cambio).

## Alcance (spec-anchored)

Tareas `2.1` y `2.2` de `openspec/changes/add-health-uptime-human/tasks.md`
(qa-engineer), sobre el delta `specs/api-health/spec.md` (capability
`api-health`, RF-02, RF-03). No he necesitado modificar el delta de spec: el
comportamiento observado coincide exactamente con lo descrito (RF-02 AC-01,
RF-03 AC-01, RNF-03 AC-01). No se toca `apps/web` (RNF-01).

El stack real de este repo es el monorepo `apps/api` (Fastify + Vitest) /
`apps/web` (Next.js + Playwright) — no `claude-catalog-viewer/`; sigo el
alcance de `openspec/changes/add-health-uptime-human/` tal como lo fijó el
plan (slug `add-health-uptime-human`, iteración `iter-14`).

## 2.1 — Suite completa de `apps/api` en verde

Comando ejecutado de forma independiente (no reutilizo solo el output del
backend-engineer):

```
$ cd apps/api && npm test

> api@0.1.0 test
> vitest run

 ✓ tests/tours.test.ts (75 tests) 41ms
 ✓ tests/games.test.ts (190 tests) 43ms
 ✓ tests/consoles.test.ts (127 tests) 42ms
 ✓ tests/albums-review.test.ts (99 tests) 42ms
 ✓ tests/albums.test.ts (11 tests) 39ms
 ✓ tests/products.test.ts (9 tests) 37ms

 Test Files  6 passed (6)
      Tests  511 passed (511)
   Duration  737ms
```

`describe("health")` dentro de `tests/products.test.ts` (línea 25) pasa:
verifica `status === "ok"`, `uptimeHuman` como string no vacío y su forma
`/^\d+(\.\d+)?\s?(ms|s|m|h|d)$/` (formato producido por `ms`). Cubre RF-02
AC-01, RF-03 AC-01 y RNF-03 AC-01.

Type-check adicional (no exigido por el delta pero relevante para RF-03):

```
$ npx tsc --noEmit
TSC_OK (exit 0)
```

## 2.2 — Smoke manual de `GET /health`

Arranque del servidor real (`tsx src/server.ts`, no `app.inject`) y dos
capturas de la respuesta HTTP separadas ~65s para comprobar que
`uptimeHuman` crece de forma coherente con `ms`:

```
$ curl -i http://127.0.0.1:4000/health   # t ≈ 2s de uptime
HTTP/1.1 200 OK
content-type: application/json; charset=utf-8
{"status":"ok","uptimeHuman":"2s"}

$ curl -i http://127.0.0.1:4000/health   # t ≈ 65s de uptime
HTTP/1.1 200 OK
content-type: application/json; charset=utf-8
{"status":"ok","uptimeHuman":"1m"}
```

Confirma RF-02 AC-01 (status + uptimeHuman presentes), RF-02 AC-02 /
RNF-03 AC-01 (status no cambia de nombre ni de valor) y la forma `ms`
("2s" → "1m" según crece `process.uptime()`).

## Verificación RNF-01 (apps/web intacto)

```
$ git show HEAD --stat   # commit aidlc(adlc-backend)
 apps/api/package-lock.json                        | 17 +-
 apps/api/package.json                             |  4 +-
 apps/api/src/app.ts                               |  6 +-
 apps/api/tests/products.test.ts                   |  8 +-
 openspec/changes/add-health-uptime-human/tasks.md |  8 +-
 reports/iter-14/backend-engineer.md               | 94 ++
```

Ningún archivo bajo `apps/web/` aparece en el diff. `git diff -- apps/api/package-lock.json`
confirma la entrada `"ms": "2.1.3"` añadida sin rango semver.

## Mapping criterio → test

| Criterio (G/W/T) | Tipo | Archivo:línea | Estado |
|---|---|---|---|
| RF-02 AC-01: GET /health responde status+uptimeHuman | MUST | apps/api/tests/products.test.ts:26-33 | verde |
| RF-02 AC-02 / RNF-03 AC-01: status no se renombra/elimina | MUST | apps/api/tests/products.test.ts:30 + smoke manual (2.2) | verde |
| RF-03 AC-01: suite completa en verde | MUST | `npm test` (apps/api) — 511/511 | verde |
| RNF-01 AC-01: apps/web sin cambios | MUST | `git show HEAD --stat` (2.1/2.2 contexto) | verde |

## No probado / fuera de alcance de esta stage

- `npm audit --audit-level=high` y revisión supply-chain de `ms`: tareas 3.1/3.2
  de `security-engineer`, no de esta stage.
- E2E Playwright / smoke MCP en `apps/web`: el delta prohíbe tocar `apps/web`
  (RNF-01) y no hay UI nueva que exponer; no aplica Playwright ni Chrome
  DevTools MCP en esta iteración (cambio puramente de `apps/api`, sin rutas
  de navegador afectadas).
- Validación contra Docker: el cambio no toca infra, `docker-compose.yml` ni
  `resolveApiBase()`; no aplica según la skill `generate-tests`.

## Tareas marcadas en tasks.md

- [x] 2.1 (qa-engineer) — `npm test` en `apps/api`: 6 archivos, 511/511 en verde.
- [x] 2.2 (qa-engineer) — smoke manual de `GET /health` con dos capturas HTTP
  mostrando `status: "ok"` y `uptimeHuman` creciendo ("2s" → "1m").
