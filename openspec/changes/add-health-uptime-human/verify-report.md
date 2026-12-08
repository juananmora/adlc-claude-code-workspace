# Verify Report — `add-health-uptime-human`

Slug: add-health-uptime-human
Iteración: iter-14

Fase 8 del flujo ADLC. Auditoría propia (no me fío del verde de un agente sin
su output) sobre el delta `openspec/changes/add-health-uptime-human/specs/api-health/spec.md`
(fijado en [[adlc-criterios]]), las tareas de `tasks.md` (fijadas en
[[adlc-plan]]) y la evidencia de [[adlc-backend]], [[adlc-qa]] y
[[adlc-seguridad]]. Todos los comandos de esta tabla se han re-ejecutado por
mí mismo en el repositorio (no reutilizo el texto de los reportes sin
comprobarlo).

## Tabla de criterios

| Criterio | Evidencia | Estado |
|---|---|---|
| RF-01 AC-01 — `package.json` sin rango semver | `grep -n '"ms"' apps/api/package.json` → `"ms": "2.1.3"` (sin `^`/`~`), línea 18. Comprobado en el working tree. | 🟢 Verde |
| RF-01 AC-02 — `package-lock.json` actualizado | `grep -n -A3 '"ms"' apps/api/package-lock.json` → entrada `"ms": "2.1.3"` resuelta en la misma versión exacta. Diff del commit `a81de84` (`aidlc(adlc-backend)`) toca solo `apps/api/package-lock.json`, `package.json`, `src/app.ts`, `tests/products.test.ts`. | 🟢 Verde |
| RF-02 AC-01 — `GET /health` responde `status` + `uptimeHuman` | `apps/api/tests/products.test.ts:25-34` (`describe("health")`); re-ejecutado `npm test` en `apps/api`: **6 test files, 511/511 passed**, incluido ese test. | 🟢 Verde |
| RF-02 AC-02 — `status` no se renombra/elimina | Inspección de `apps/api/src/app.ts` (handler `/health`, líneas 32-35): `status: "ok"` se mantiene junto al campo nuevo `uptimeHuman`. | 🟢 Verde |
| RF-03 AC-01 — Suite completa en verde | `npm test` (vitest run) en `apps/api`, ejecutado por mí: `Test Files 6 passed (6)`, `Tests 511 passed (511)`. | 🟢 Verde |
| RNF-01 AC-01 — `apps/web` sin cambios | `git diff --name-only d35e042 HEAD` (desde antes del cambio hasta el HEAD de `adlc-seguridad`): 8 archivos, ninguno bajo `apps/web/`. | 🟢 Verde |
| RNF-02 AC-01 — `npm audit --audit-level=high` en 0 | Re-ejecutado por mí: `npm audit --audit-level=high` en `apps/api` → **10 vulnerabilities (1 low, 2 moderate, 7 high)** en `fastify`, `vite`/`vitest`→`postcss`/`source-map-js`, `find-my-way`, `nanoid`. No es 0. Confirma el veredicto **BLOQUEADO** de [[adlc-seguridad]] (security-engineer, tarea 3.1). Motivo: el lockfile de `apps/api` tenía resueltas versiones de `fastify`/`vitest` con CVEs `high` ya publicados, dentro de los mismos rangos `^` declarados (`fastify: ^5.1.0`, `vitest: ^4.1.6`); no las introduce `ms` (0 dependencias propias, confirmado en supply-chain 3.2), pero el criterio de aceptación exige 0 hallazgos tras este cambio y hoy no lo está. Remediación propuesta por security-engineer: `npm install` en `apps/api` sin tocar `package.json` (los rangos ya permiten las versiones parcheadas) y re-auditar. | 🔴 Rojo |
| RNF-03 AC-01 — `status` se mantiene tras el cambio | Mismo test `apps/api/tests/products.test.ts:30` + inspección del handler (igual que RF-02 AC-02). | 🟢 Verde |

**Conteo: 7 verde / 1 rojo.**

## Tareas de `tasks.md` — estado real en el repositorio

El `tasks.md` del repo (`openspec/changes/add-health-uptime-human/tasks.md`)
marca `[x]` solo 1.1–1.4 (backend-engineer). Las tareas 2.1, 2.2, 3.1, 3.2,
4.1 y 5.1 siguen `[ ]` sin marcar en el fichero, aunque sus reportes de
`reports/iter-14/` ya existen con evidencia (`qa-engineer.md`,
`security-engineer.md`) y la issue de GitHub las lista como «hecha» para
2.1/2.2/3.1/3.2. Trato esto como una **discrepancia de bookkeeping, no como
un rojo de criterio**: la evidencia de 2.1 y 2.2 es sólida y coincide con mi
re-ejecución de `npm test`; la evidencia de 3.1/3.2 también es sólida pero su
propio contenido concluye **BLOQUEADO** (no un veredicto verde) — ver fila
RNF-02 arriba. No marco yo las casillas `[x]` de agentes ejecutores ajenos a
mi fase; dejo la corrección de `tasks.md` a quien re-ejecute 3.1 tras el fix.

- **1.1, 1.2, 1.3, 1.4** (backend-engineer): `[x]` en el repo, evidencia
  verificada arriba (RF-01, RF-02, RF-03, RNF-01) — pendiente solo el ajuste
  de lockfile de seguridad (no cambia el código de estas tareas).
- **2.1, 2.2** (qa-engineer): evidencia en `reports/iter-14/qa-engineer.md`,
  re-verificada por mí (`npm test` 511/511; smoke manual documentado con dos
  capturas HTTP). Sin marcar `[x]` en `tasks.md` — pendiente de bookkeeping.
- **3.1, 3.2** (security-engineer): evidencia en
  `reports/iter-14/security-engineer.md`. 3.2 (supply-chain de `ms`) concluye
  sin hallazgos — verde. 3.1 (`npm audit --audit-level=high`) concluye con 7
  HIGH abiertos — **no cumple su propia verificación** ("confirmar 0
  hallazgos high/critical"); por tanto 3.1 queda **bloqueada**, no hecha.
- **4.1** (reviewer): sin report en `reports/iter-14/` ni artefacto
  `adlc-reviewer` en el grafo — tarea **pendiente**, no iniciada. Coherente
  con la sub-issue #82 aún abierta.
- **5.1** (esta fase, verificación de integración): este mismo
  `verify-report.md` la cubre; queda **bloqueada** en el resultado (no se
  puede cerrar la iteración con RNF-02 en rojo y 4.1 sin ejecutar) — ver
  conclusión.

## Deriva spec-código (observación, no bloqueante)

El backend-engineer añadió `@types/ms` como **devDependency** de
`apps/api/package.json` (`"@types/ms": "^2.1.0"`) para que `tsc --noEmit`
pasara sin `any`. Este paquete no aparece mencionado en el delta
`specs/api-health/spec.md` ni en `design.md`. No es una violación de RF-01
(que exige versión exacta solo para la dependencia de **producción** `ms`,
cumplida) ni cambia el contrato de `GET /health`, pero es un comportamiento
del repositorio (una dependencia nueva) que el delta no documenta
explícitamente. Lo registro como nota para que Fase 12 (Cierre) decida si
actualizar el delta o dejarlo como detalle de implementación menor.

## Conclusión

**No se puede cerrar esta iteración todavía.**

1. **RNF-02 en rojo** (security gate BLOQUEADO): `npm audit --audit-level=high`
   en `apps/api` no está en 0. Acción: `backend-engineer` ejecuta `npm install`
   en `apps/api` (sin tocar `package.json`) para refrescar `package-lock.json`
   a versiones parcheadas de `fastify`/`vitest` dentro de los rangos `^` ya
   declarados; re-ejecutar `npm test` y `npm audit --audit-level=high`;
   `security-engineer` re-valida (3.1) y solo entonces se marca `[x]`.
2. **Tarea 4.1 (reviewer) sin ejecutar**: no hay `reports/iter-14/reviewer.md`.
   Regla dura del orquestador: sin reviewer independiente la iteración no se
   cierra. Debe ejecutarse después del fix de seguridad, sobre el diff final.
3. Los demás 7 criterios (RF-01, RF-02 completo, RF-03, RNF-01, RNF-03) están
   en verde con evidencia propia re-ejecutada.

La Fase 11 (aprobación humana) debe ver este rojo y la tarea de reviewer
pendiente antes de decidir si re-abre el ciclo de corrección (security-engineer
→ reviewer) o acepta el riesgo documentado como deuda explícita.
