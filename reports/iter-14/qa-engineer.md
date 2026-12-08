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

---

## Segunda vuelta — re-verificación tras tarea 1.5 (refresco de lockfile)

### Skills ejecutadas
- Skill(skill: "generate-tests") → aplicada (re-ejecución independiente de la suite Vitest y smoke manual del contrato `GET /health` contra el `package-lock.json` refrescado por `backend-engineer`; no se añaden tests nuevos, el refresco de lockfile no cambia el delta [[api-health]] ni sus criterios RF-02/RF-03/RNF-03).

### Alcance (spec-anchored)

Esta vuelta no es una tarea numerada de `qa-engineer` en `tasks.md` (mis tareas
2.1/2.2 ya quedaron en verde en la primera vuelta); es la re-verificación
funcional obligatoria que exige la skill `generate-tests` cuando una
dependencia cambia (aquí, `apps/api/package-lock.json` tras la tarea 1.5:
`fastify` 5.8.5→5.12.8, `vitest` 4.1.6→4.1.12 y transitivas), antes de que
`security-engineer` (3.3) y `reviewer` (4.2) cierren sus re-auditorías. No se
ha tocado `openspec/changes/add-health-uptime-human/specs/api-health/spec.md`:
el comportamiento observable sigue siendo exactamente el descrito (RF-02,
RF-03, RNF-03), el cambio es puramente de versiones de dependencias de
desarrollo/transitivas.

### Resultado de comandos (evidencia real, ejecutada en esta vuelta)

```
$ cd apps/api && npm ci
added 123 packages, and audited 124 packages in 2s
found 0 vulnerabilities
```

```
$ npm test
 ✓ tests/consoles.test.ts (127 tests) 47ms
 ✓ tests/games.test.ts (190 tests) 52ms
 ✓ tests/albums-review.test.ts (99 tests) 54ms
 ✓ tests/tours.test.ts (75 tests) 43ms
 ✓ tests/albums.test.ts (11 tests) 45ms
 ✓ tests/products.test.ts (9 tests) 41ms

 Test Files  6 passed (6)
      Tests  511 passed (511)
   Duration  828ms
```

`describe("health")` en `tests/products.test.ts` sigue en verde: `status`,
`uptimeHuman` string no vacío con forma `/^\d+(\.\d+)?\s?(ms|s|m|h|d)$/`. Sin
regresión tras el bump de `fastify`/`vitest`.

```
$ npx tsc --noEmit
TSC_OK exit=0
```

```
$ npm audit --audit-level=high
found 0 vulnerabilities
```
(antes del refresco de lockfile: 10 vulnerabilidades, 7 HIGH — motivo del
RECHAZAR del reviewer en la primera vuelta; confirmado aquí en 0.)

### Smoke manual de `GET /health` (independiente, contra el lockfile refrescado)

```
$ npx tsx src/server.ts &
$ curl -i http://127.0.0.1:4000/health   # t ≈ 2s
HTTP/1.1 200 OK
{"status":"ok","uptimeHuman":"2s"}

$ curl -i http://127.0.0.1:4000/health   # t ≈ 5s
HTTP/1.1 200 OK
{"status":"ok","uptimeHuman":"5s"}
```

Confirma RF-02 AC-01/AC-02 y RNF-03 AC-01 también sobre `fastify@5.12.8` /
`vitest@4.1.12` (no solo sobre las versiones previas).

### Verificación RNF-01 (apps/web intacto, también en esta vuelta)

```
$ git diff --stat -- apps/web
(sin salida — cero archivos modificados)
```

### Mapping criterio → test (actualizado)

| Criterio (G/W/T) | Tipo | Archivo:línea | Estado |
|---|---|---|---|
| RF-02 AC-01: GET /health responde status+uptimeHuman | MUST | apps/api/tests/products.test.ts:26-33 | verde (re-verificado post-refresco) |
| RF-02 AC-02 / RNF-03 AC-01: status no se renombra/elimina | MUST | apps/api/tests/products.test.ts:30 + smoke manual | verde (re-verificado) |
| RF-03 AC-01: suite completa en verde | MUST | `npm test` (apps/api) — 511/511 | verde (re-verificado, fastify 5.12.8/vitest 4.1.12) |
| RNF-01 AC-01: apps/web sin cambios | MUST | `git diff --stat -- apps/web` vacío | verde |
| RNF-02 (contexto, no propio de QA): `npm audit --audit-level=high` en 0 | — | `npm audit` tras refresco | 0 vulnerabilidades (evidencia para security-engineer 3.3) |

### No probado / fuera de alcance de esta stage

- Veredicto formal de seguridad (3.3) y re-auditoría del reviewer (4.2): no
  son tareas de QA; aporto aquí la evidencia funcional (suite verde + audit 0)
  que esas stages necesitan para cerrar.
- E2E Playwright / smoke MCP en `apps/web`: sigue sin aplicar (RNF-01, sin UI
  nueva, cambio puramente de `apps/api`).
- Validación contra Docker: el refresco de lockfile no toca infra ni
  `docker-compose.yml`; no aplica según la skill `generate-tests`.

### Tareas marcadas en tasks.md

- No se marca ninguna tarea nueva: 2.1 y 2.2 ya estaban `[x]` desde la primera
  vuelta y no han cambiado de alcance. Esta sección es evidencia de
  regresión para que `security-engineer` (3.3) y `reviewer` (4.2) cierren sus
  tareas abiertas.
