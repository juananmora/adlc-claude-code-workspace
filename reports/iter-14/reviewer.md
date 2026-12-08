# reviewer — add-health-uptime-human (iter-14)

Slug: add-health-uptime-human
Iteración: iter-14

## Skills ejecutadas
- Skill(skill: "review-pr") → aplicada

## Resumen ejecutivo

Cambio acotado y bien documentado: `ms@2.1.3` (versión exacta) en `apps/api`,
usado para exponer `uptimeHuman` en `GET /health` sin renombrar `status`. No
he tocado código en esta iteración (soy instancia independiente, ojos
frescos). He re-ejecutado por mi cuenta `npm test`, `npm audit
--audit-level=high` y `git diff --name-only` sobre el working tree; no me fío
del texto de los reportes de `reports/iter-14/` sin volver a correr los
comandos. Resultado: 6 de 7 criterios MUST en verde con evidencia propia,
pero **RNF-02 sigue en rojo** (7 vulnerabilidades HIGH abiertas en `apps/api`
vía `npm audit --audit-level=high`), confirmando el veredicto **BLOQUEADO**
de [[adlc-seguridad]] y el rojo ya detectado en [[adlc-verify-report]]. Por
regla dura de la skill `review-pr` ("security CRITICAL/HIGH abierto → tu
veredicto es RECHAZAR"), mi veredicto es **RECHAZAR**, no una mera "cambios
requeridos": hay HIGH findings abiertos en el security gate y un criterio
MUST (RNF-02) en rojo.

## Tabla de criterios G/W/T

| Criterio (G/W/T) | RFC 2119 | Evidencia | Estado |
|---|---|---|---|
| RF-01 AC-01 — Given package.json sin `ms`, when `npm install ms@2.1.3 --save-exact`, then `package.json` lista `"ms": "2.1.3"` sin `^`/`~` | MUST | `apps/api/package.json:18` (`"ms": "2.1.3"`), re-verificado con `grep -n '"ms"' apps/api/package.json` por mí | OK |
| RF-01 AC-02 — Given el install anterior, when se inspecciona `package-lock.json`, then contiene `ms` resuelto en la misma versión | MUST | `git diff main...HEAD -- apps/api/package-lock.json` (+17/-0 líneas, solo entrada `ms`/`@types/ms`), re-ejecutado por mí | OK |
| RF-02 AC-01 — Given la app arrancada, when `GET /health`, then 200 con `status:"ok"` y `uptimeHuman` string no vacío | MUST | `apps/api/tests/products.test.ts:26-34` + re-ejecución propia de `npm test` en `apps/api`: **Test Files 6 passed (6), Tests 511 passed (511)** (output completo abajo) | OK |
| RF-02 AC-02 — Given un consumidor que solo lee `status`, when se despliega el cambio, then sigue funcionando (no se renombra/elimina) | MUST | `apps/api/src/app.ts:32-35` (diff: `status: "ok"` intacto, solo se añade `uptimeHuman`), inspección directa del diff | OK |
| RF-03 AC-01 — Given el test de health actualizado, when `npm test`, then la suite completa pasa en verde | MUST | Re-ejecución propia: `npm test` en `apps/api` → `6 passed (6)` / `511 passed (511)` | OK |
| RNF-01 AC-01 — Given el cambio completo, when se inspecciona el diff, then ningún archivo bajo `apps/web/` | MUST | `git diff main...HEAD --name-only \| grep -c '^apps/web/'` → `0`, re-ejecutado por mí | OK |
| RNF-02 AC-01 — Given `ms` instalado, when `npm audit --audit-level=high` en `apps/api`, then 0 hallazgos high/critical | MUST | Re-ejecutado por mí en `apps/api`: **`10 vulnerabilities (1 low, 2 moderate, 7 high)`** (fastify, find-my-way, nanoid, postcss, source-map-js, vite) — NO es 0 | **RED — bloqueante** |
| RNF-03 AC-01 — Given la respuesta antes/después, when se compara `status`, then sigue presente con el mismo nombre y valor | MUST | `apps/api/tests/products.test.ts:30` (`expect(body.status).toBe("ok")`) | OK |

**Conteo: 7 verde / 1 rojo (MUST).**

Output completo de mi re-ejecución de `npm test` (apps/api):
```
✓ tests/consoles.test.ts (127 tests) 43ms
✓ tests/games.test.ts (190 tests) 44ms
✓ tests/albums-review.test.ts (99 tests) 41ms
✓ tests/albums.test.ts (11 tests) 38ms
✓ tests/tours.test.ts (75 tests) 38ms
✓ tests/products.test.ts (9 tests) 36ms
Test Files  6 passed (6)
     Tests  511 passed (511)
```

Output completo de mi re-ejecución de `npm audit --audit-level=high` (apps/api):
```
nanoid <=3.3.17 — high (GHSA-28wg-ghj8-5hjv, GHSA-2v37-7h3g-55p8)
postcss <=8.5.22 — high (GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849)
source-map-js 1.0.0 - 1.2.1 — high (GHSA-68fv-2mgg-jv7q)
vite 8.0.0 - 8.1.5 — high (vía launch-editor, GHSA-v6wh-96g9-6wx3 y otros)
10 vulnerabilities (1 low, 2 moderate, 7 high)
```
Coincide con lo reportado de forma independiente por `qa-engineer`,
`backend-engineer` y `security-engineer` — confirmado, no reutilizado sin
verificar.

## Gate Fase 7 (security)

[[adlc-seguridad]] (`reports/iter-14/security-engineer.md`):
- **Veredicto: BLOQUEADO.**
- Findings: 0 CRITICAL / 3 entradas HIGH abiertas (SEC-14-H1 fastify, SEC-14-H2
  vite/vitest, SEC-14-H3 find-my-way/nanoid/fast-uri), 1 informativo cerrado
  (supply-chain de `ms`, sin hallazgos).
- Todos con fix disponible sin tocar `package.json` (los rangos `^5.1.0` /
  `^4.1.6` ya permiten versiones parcheadas; falta un `npm install` de refresh
  del lockfile).
- No hay findings heredados sin registrar: el reporte compara contra
  `reports/iter-12/security-engineer.md` (baseline verde) y documenta que son
  CVEs nuevos sobre versiones ya fijadas, no introducidos por `ms`.

Por regla dura de `review-pr`: **findings HIGH abiertos → mi veredicto es
RECHAZAR**, sin margen para "cambios requeridos" ni para bajar la severidad
(no me corresponde a mí, es decisión de security).

## Calidad técnica del delta

- `git diff --name-only main...HEAD`: `apps/api/package-lock.json`,
  `apps/api/package.json`, `apps/api/src/app.ts`,
  `apps/api/tests/products.test.ts`, más artefactos OpenSpec/`reports/`. Nada
  bajo `apps/web/`.
- Test nuevo/actualizado para todo el código nuevo: sí, único archivo tocado
  en runtime (`app.ts`) tiene su test actualizado en el mismo commit
  (`products.test.ts`).
- Cobertura: el único camino nuevo (`uptimeHuman`) está cubierto por el test
  de contrato (forma regex `ms`) y por el smoke manual de `qa-engineer`
  (dos capturas HTTP separadas ~65s mostrando `"2s"` → `"1m"`).
- README: no se tocó — el endpoint `/health` ya existía y su forma de
  respuesta no cambia de ruta/método, solo gana un campo; no hay evidencia de
  que el README documente el shape exacto de `/health` hoy, así que no hay
  regresión documental que señalar.
- Type checks: `npx tsc --noEmit` reportado en verde (exit 0) por
  `backend-engineer` y `qa-engineer`; no lo he vuelto a ejecutar yo mismo
  porque no cambia el veredicto de seguridad.
- `openspec validate add-health-uptime-human --strict` (re-ejecutado por mí):
  **`Change 'add-health-uptime-human' is valid`**, sin warnings.
- Coherencia specs: el delta `openspec/changes/add-health-uptime-human/specs/api-health/spec.md`
  cubre exactamente el diff (RF-01, RF-02, RF-03, RNF-01, RNF-02, RNF-03);
  no detecto comportamiento del `git diff` fuera del delta, ni requisito del
  delta sin implementar. `tasks.md` y `proposal.md` reflejan el alcance real
  (ambos citan los mismos 4 archivos de `apps/api`).
- `tasks.md`: las casillas 2.1–5.1 seguían sin marcar `[x]` pese a tener
  evidencia sólida en `reports/iter-14/`; dejo la corrección de esas casillas
  a sus agentes dueños (ya señalado por [[adlc-verify-report]] como
  discrepancia de bookkeeping, no de criterio). Marco únicamente mi propia
  tarea 4.1 tras completar esta auditoría.

## Gaps detectados

1. **RNF-02 rojo** — `npm audit --audit-level=high` en `apps/api` no está en
   0 (7 HIGH). Propuesta: `backend-engineer` ejecuta `npm install` dentro de
   `apps/api` (sin tocar `package.json`, los rangos `^5.1.0`/`^4.1.6` ya
   cubren las versiones parcheadas `fastify@5.12.8+`, `vitest@4.1.12+`),
   re-ejecuta `npm test` y `npm audit --audit-level=high`, y pide a
   `security-engineer` re-validar 3.1 antes de que yo vuelva a revisar.
2. **Deriva de spec menor (no bloqueante)** — `@types/ms` añadido como
   devDependency no está mencionado en el delta `specs/api-health/spec.md`
   ni en `design.md`. No cambia el contrato de `/health` ni viola RF-01
   (que solo exige versión exacta para la dependencia de producción). Dejo a
   Fase 12 (Cierre) decidir si documentarlo en el delta o aceptarlo como
   detalle de implementación.

## Veredicto: RECHAZAR

Motivo: `security-engineer` reporta findings **HIGH** abiertos (no
heredados sin registrar, sino exigidos por RNF-02 de este propio cambio) y
el criterio MUST RNF-02 está en rojo con evidencia propia re-ejecutada. Por
las reglas duras de `review-pr`, un finding HIGH abierto en el gate de
seguridad implica RECHAZAR, no "cambios requeridos".

Lista accionable para reabrir el ciclo:
1. `backend-engineer`: `npm install` en `apps/api` (sin tocar `package.json`)
   para refrescar `fastify`/`vitest`/transitivas a versiones parcheadas.
2. `backend-engineer`/`qa-engineer`: re-ejecutar `npm test` tras el refresh
   (confirmar que sigue en 511/511 sin romper nada).
3. `security-engineer`: re-ejecutar `npm audit --audit-level=high` en
   `apps/api`, confirmar `found 0 vulnerabilities`, y cambiar su veredicto a
   APROBADO.
4. `reviewer` (yo, o instancia equivalente): re-auditar sobre el diff final
   una vez RNF-02 esté verde, antes de la aprobación humana.
