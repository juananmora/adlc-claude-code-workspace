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

---

## Segunda vuelta — tarea 1.5 (refresco de lockfile tras veredicto RECHAZAR)

### Skills ejecutadas
- Skill(skill: "generate-product-api") → aplicada (no se toca el patrón de área del catálogo; esta vuelta es exclusivamente mantenimiento de dependencias sobre el mismo handler `GET /health`).

### Alcance (spec-anchored)

Solo la tarea `1.5` de `openspec/changes/add-health-uptime-human/tasks.md` §1
(backend-engineer), motivada por el veredicto **RECHAZAR** del `reviewer` en
la primera vuelta (ver [[adlc-review]]): `npm audit --audit-level=high` daba
7 HIGH en dependencias **transitivas** de `fastify`/`vitest`
(`find-my-way`, `nanoid`, `vite`, `source-map-js`, `postcss`, `fast-uri`,
`esbuild`) ya permitidas por los rangos `^5.1.0`/`^4.1.6` existentes en
`apps/api/package.json`. El delta [[api-health]] no cambia (RNF-02 ya exigía
0 hallazgos high/critical); solo se refresca el lockfile.

### Qué hice

`npm install` simple no movía nada (el lockfile ya resolvía dentro del rango
y los `node_modules` existentes se reutilizaban). `npm update` falló con un
bug conocido de `npm@10.9.9`/arborist al resolver los peerDependencies
opcionales de `vitest` (`Cannot read properties of null (reading 'edgesOut')`).
Rodeé el bug instalando explícitamente, con `--legacy-peer-deps`, las
versiones más recientes dentro de los rangos ya declarados:
`fastify@5.12.8`, `vitest@4.1.12` y, para las transitivas optional-peer que
quedaban ancladas a versiones antiguas (`vite`, `postcss`, `nanoid`,
`source-map-js`, `fast-uri`, `esbuild`), sus últimas versiones compatibles
(`vite@8.4.2` dentro del rango `^6||^7||^8` que exige `vitest@4.1.12`,
`fast-uri@3.1.9` dentro de `^3.0.1` que exige `ajv`, etc.). Esos comandos de
`npm install <pkg>@<versión>` añaden temporalmente el paquete como
dependencia directa en `package.json` (efecto colateral del propio npm), así
que, una vez resuelto el árbol, **restauré `package.json` a su contenido
original byte a byte** y validé con `npm ci` que el lockfile seguía siendo
consistente con los rangos ya declarados (sin pins nuevos en `package.json`).

### Resultado de comandos (evidencia real)

- `npm audit --audit-level=high` **antes**: 10 vulnerabilidades (1 low, 2
  moderate, **7 high**) — el mismo hallazgo que motivó el RECHAZAR.
- `npm audit --audit-level=high` **después** del refresco: `found 0
  vulnerabilities`.
- `git diff -- apps/api/package.json`: **sin cambios** (verificado con
  `diff` byte a byte contra el `package.json` previo a esta vuelta).
- `npm ci` en `apps/api` tras restaurar `package.json`: éxito, `found 0
  vulnerabilities` — confirma que el lockfile es consistente con los rangos
  declarados (`^5.1.0` para fastify, satisfecho por 5.12.8; `^4.1.6` para
  vitest, satisfecho por 4.1.12) sin necesidad de ampliar ningún rango.
- `npm test` (vitest run) en `apps/api`: **6 test files, 511/511 passing**
  (sin regresión).
- `npx tsc --noEmit`: exit 0, sin warnings.
- `git status --porcelain`: único archivo modificado,
  `apps/api/package-lock.json`. `apps/api/package.json` y todo `apps/web/`
  sin cambios.

### Archivos modificados en esta vuelta

- `apps/api/package-lock.json` — refrescado (416 inserciones / 476
  eliminaciones): `fastify` 5.8.5→5.12.8, `vitest` 4.1.6→4.1.12, y las
  transitivas optional-peer `vite`, `postcss`, `nanoid`, `source-map-js`,
  `fast-uri`, `esbuild` a sus últimas versiones parcheadas dentro de los
  rangos ya permitidos. **Cero cambios en `apps/api/package.json`.**
- `openspec/changes/add-health-uptime-human/tasks.md` — marcada `[x]` la
  tarea 1.5.

### Tareas marcadas en tasks.md

- [x] 1.5 (backend-engineer) — verificada: `git diff -- apps/api/package.json`
  sin cambios; `npm test` 511/511 en verde; `npm audit --audit-level=high`
  en 0 hallazgos.

### Pendientes / handoffs

- `security-engineer` (3.3): re-emitir el veredicto del gate con `npm audit`
  ahora en 0 vulnerabilidades (antes 7 HIGH).
- `reviewer` (4.2): re-auditoría definitiva sobre el diff final
  (`package-lock.json` refrescado, `package.json` intacto).
- `integración` (5.1): cerrar `verify-report.md` con RNF-02 en verde.
