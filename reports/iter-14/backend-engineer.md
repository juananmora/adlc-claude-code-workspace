# backend-engineer — add-health-uptime-human (iter-14)

## Skills ejecutadas
- Skill(skill: "generate-product-api") → aplicada (patrón de tipado estricto, sin `any`, JSON Schema nativo revisado; en este cambio no se crea un área nueva de catálogo, se amplía el handler existente `GET /health` con el mismo rigor de tipos y tests).

## Alcance (spec-anchored)

Trabajo limitado a mis tareas en `openspec/changes/add-health-uptime-human/tasks.md` §1
(backend-engineer), sobre el delta `specs/api-health/spec.md` (capability nueva
`api-health`, RF-01, RF-02, RF-03, RNF-01, RNF-03). No he necesitado cambiar el
delta de spec: el alcance implementado coincide exactamente con lo descrito
(campo `uptimeHuman` añadido, `status` intacto, `apps/web` no tocado).

Nota sobre alcance técnico no cubierto en el delta: `tsc --noEmit` (estricto,
sin `any`) exigía declaraciones de tipos para `ms` — el paquete no trae
`.d.ts`. He añadido `@types/ms` como **devDependency** (no de producción) para
que el type-check pase sin `any` ni `@ts-ignore`, cumpliendo la regla dura del
agente. No afecta a RF-01 (que exige versión exacta solo para la dependencia
de producción `ms`, ya cumplida) ni al bundle de runtime.

## Áreas / archivos modificados

- `apps/api/package.json` — añadida dependencia de producción `"ms": "2.1.3"`
  (sin `^`/`~`) y devDependency `"@types/ms": "^2.1.0"`.
- `apps/api/package-lock.json` — actualizado por `npm install ms@2.1.3 --save-exact`
  y `npm install -D @types/ms`. Diff mínimo: solo añade las entradas de `ms` y
  `@types/ms` (verificado con `git diff -- apps/api/package-lock.json`).
- `apps/api/src/app.ts` — handler `GET /health`:
  ```ts
  app.get("/health", async () => ({
    status: "ok",
    uptimeHuman: ms(Math.round(process.uptime() * 1000)),
  }));
  ```
  `status: "ok"` se mantiene sin renombrar (RNF-03).
- `apps/api/tests/products.test.ts` — `describe("health")` ya no usa
  `toEqual({ status: "ok" })`; ahora valida `status === "ok"` y que
  `uptimeHuman` es un string no vacío con forma de `ms` (regex
  `/^\d+(\.\d+)?\s?(ms|s|m|h|d)$/`).

## Resultado de comandos (evidencia real, no inferida)

- `npm test` (vitest run) en `apps/api`: **6 test files, 511/511 passing**
  (incluye `describe("health")` actualizado). Sin fallos.
- `npx tsc --noEmit` en `apps/api`: **exit 0**, sin warnings.
- `git diff --name-only`:
  ```
  apps/api/package-lock.json
  apps/api/package.json
  apps/api/src/app.ts
  apps/api/tests/products.test.ts
  ```
  Ningún archivo bajo `apps/web/` (RNF-01 verificado).
- Smoke manual: `npx tsx src/server.ts` + `curl http://127.0.0.1:4000/health`
  → `{"status":"ok","uptimeHuman":"2s"}`.

## Endpoints

`GET /health` (sin cambio de ruta/método; solo gana un campo):

```bash
curl http://127.0.0.1:4000/health
# {"status":"ok","uptimeHuman":"2s"}
```

## Cambios en `apps/api/src/app.ts`

Import nuevo (`import ms from "ms";`) y el literal de respuesta del handler
`/health` descrito arriba. Nada más se ha tocado en ese archivo.

## Seguridad / dependencias (contexto para security-engineer)

`npm audit --audit-level=high` tras instalar `ms` reporta 10 vulnerabilidades
(1 low, 2 moderate, 7 high) en **dependencias preexistentes no relacionadas**
(`fastify`, `find-my-way`, `nanoid`, `postcss`, `source-map-js`, `vite`,
`fast-uri`) — ya presentes en `package-lock.json` antes de este cambio, no
introducidas por `ms` ni `@types/ms` (el diff del lockfile solo añade esas dos
entradas, ambas sin dependencias transitivas). Dejo a `security-engineer`
(tareas 3.1/3.2) el veredicto formal sobre RNF-02 y si procede abrir un
hallazgo aparte sobre esas vulnerabilidades preexistentes — fuera del alcance
de RF-01/RF-02/RF-03.

## Tareas marcadas en tasks.md

- [x] 1.1, 1.2, 1.3, 1.4 (backend-engineer) — verificadas con los comandos de
  arriba.

## Pendientes / handoffs

- `qa-engineer` (2.1, 2.2): suite ya en verde y smoke ya ejecutado aquí; puede
  reutilizar esta evidencia o repetirla de forma independiente.
- `security-engineer` (3.1, 3.2): revisar `npm audit` (ver nota arriba) y la
  cadena de suministro de `ms`.
- `reviewer` (4.1): diff acotado a los 4 archivos listados.
