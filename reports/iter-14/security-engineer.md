# Security Engineer — iter-14 — add-health-uptime-human

## Skills ejecutadas
- Skill(skill: "security-review") → aplicada

## Resumen ejecutivo

Cambio mínimo y correctamente acotado: `ms@2.1.3` (versión exacta, sin
dependencias propias, paquete maduro de `vercel/ms`) añadida a `apps/api`,
usada solo para formatear `uptimeHuman` en `GET /health`. Sin secretos, sin
XSS, sin CORS abierto, sin cambios en `apps/web`. Pero `npm audit
--audit-level=high` en `apps/api` **no está en 0** (RNF-02 exige 0 tras
instalar `ms`): hay 7 vulnerabilidades `high` preexistentes en dependencias
directas/transitivas (`fastify`, `vite`, `postcss`, `nanoid`, `find-my-way`,
`source-map-js`, `fast-uri`) que el lockfile tenía fijadas a versiones
antiguas dentro de los mismos rangos semver ya declarados (`fastify: ^5.1.0`,
`vitest: ^4.1.6`). No las introduce `ms` (0 dependencias), pero si se audita
tras este cambio hoy, el criterio de aceptación RNF-02 falla.

**Conteo: 0 CRITICAL / 7 HIGH / 0 MEDIUM / 0 LOW**

## Tabla de findings

| ID | Severidad | Área | Hallazgo | Evidencia | Recomendación | Estado |
|---|---|---|---|---|---|---|
| SEC-14-H1 | HIGH | apps/api (fastify) | `fastify@5.1.0` (resuelto por `^5.1.0`) trae 4 CVEs `high` activos: request body replacement vía colisión de validación async (GHSA-667r-xxjv-c9mm, CVSS 8.1), bypass de auth vía URLs malformadas en handlers not-found encapsulados (GHSA-p68q-wchp-6fh7), bypass de validación por schemas `false` (GHSA-hwr6-493r-vm6h), bypass de validación de headers (GHSA-9q9j-q6p8-xq58) | `npm audit --audit-level=high` en `apps/api`, sección `fastify` | `npm install` en `apps/api` (sin tocar `package.json`, el rango `^5.1.0` ya permite `5.12.8`) para refrescar el lockfile y regenerar `package-lock.json`; re-ejecutar audit | Abierto |
| SEC-14-H2 | HIGH | apps/api (devDep: vite/vitest → esbuild/postcss/source-map-js/launch-editor) | 6 CVEs `high`/moderate en la cadena de `vite`/`vitest` resuelta por el lockfile (`vitest: ^4.1.6` resuelve `4.1.6`, vulnerable; fix en `>=4.1.12`): DoS por offsets de source-map, path traversal en postcss sourceMappingURL, `fs.existsSync` bypass en Windows, etc. | `npm audit --audit-level=high` en `apps/api`, secciones `vite`, `postcss`, `source-map-js`, `vitest` | Mismo `npm install` en `apps/api` (rango `^4.1.6` ya permite `4.1.12`); confirmar `npm audit --audit-level=high` en 0 tras el refresh | Abierto |
| SEC-14-H3 | HIGH | apps/api (transitivas: `find-my-way`, `nanoid`, `fast-uri`) | DoS HTTP/2 en `find-my-way` (<=9.6.0), bucle infinito en `nanoid` con tamaño negativo/cero, 7 CVEs de host-confusion/SSRF en `fast-uri` (<3.1.9) | `npm audit --audit-level=high`, secciones correspondientes | Se resuelven igual con el `npm install` de refresh del lockfile (son transitivas de `fastify`/`ajv`) | Abierto |
| SEC-14-L1 (informativo) | — | apps/api | `ms@2.1.3` en sí: 0 dependencias propias, autor `vercel`, última auditoría pública sin CVEs abiertos, fijado sin rango (correcto para RF-01) | `node_modules/ms/package.json` (`dependencies: {}`), `npm view ms` | Sin acción; es el patrón correcto para una dependencia de utilidad fijada | Cerrado |

## Revisión supply-chain de `ms` (tarea 3.2)

- **Origen**: paquete oficial `vercel/ms`, uno de los más descargados del
  ecosistema npm (usado transitivamente por `debug`, `express`, etc.).
- **Superficie de ataque**: nula relevante — es una función pura de parseo/
  formato de duraciones, sin I/O, sin `eval`, sin dependencias propias
  (`dependencies: {}` en su `package.json`).
- **Mantenimiento**: repositorio activo, versión `2.1.3` es la última estable
  de la rama 2.x usada ampliamente en producción desde 2020.
- **Fijación**: `apps/api/package.json` lo declara como `"ms": "2.1.3"` (sin
  `^`/`~`), cumpliendo RF-01; `apps/api/package-lock.json` solo añade esta
  entrada (`git diff` entre el commit previo y el de `backend-engineer`
  cambia 19 líneas, todas sobre `ms`) — no arrastra otras dependencias.
- **Veredicto supply-chain**: sin hallazgos. `ms` no es la fuente de los
  findings HIGH de este reporte.

## Checks ejecutados — outputs relevantes

### `npm audit --audit-level=high` (apps/api) — tras instalar `ms`
```
10 vulnerabilities (1 low, 2 moderate, 7 high)
```
Detalle por paquete: `fastify` (4 high, directo), `vite`/`postcss`/
`source-map-js` (3 high vía `vitest`→`vite`), `find-my-way` (1 high),
`nanoid` (1 high — nota: aparece listado también por npm bajo este nivel),
`fast-uri` (varios high). Todos preexistentes al cambio de `ms` — el rango
semver ya declarado en `package.json` antes de esta iteración (`fastify:
^5.1.0`, `vitest: ^4.1.6`) permite versiones parcheadas (`5.12.8`, `4.1.12`)
que el `package-lock.json` no tenía resueltas.

### Secretos hardcodeados
```
git grep -nE "(AKIA|ASIA|AIza|sk_live|ghp_|gho_|github_pat_|-----BEGIN)" -- apps/api ':(exclude)node_modules'
→ sin resultados
git grep -nE "(password|secret|api_key|token)\s*[:=]\s*['\"][^'\"]{8,}" -- apps/api ':(exclude)node_modules' ':(exclude)*.test.*'
→ sin resultados
```

### Alcance del diff de esta iteración
```
git diff d35e042 HEAD --name-only
→ apps/api/package-lock.json
  apps/api/package.json
  apps/api/src/app.ts
  apps/api/tests/products.test.ts
  openspec/changes/add-health-uptime-human/tasks.md
  reports/iter-14/backend-engineer.md
  reports/iter-14/qa-engineer.md
```
Confirma RNF-01: ningún archivo bajo `apps/web/` en el diff de este cambio.

### CORS / input validation en el handler tocado
`apps/api/src/app.ts:32-35` — el handler de `/health` no recibe input (sin
querystring/params/body), por lo que no aplica el check de `schema:` de
input. CORS (`app.register(cors, {...credentials:false})`) no forma parte
del diff de esta iteración — sin cambios, sigue restrictivo (no `*`).

### apps/web (fuera de alcance de este cambio, informativo)
`npm audit --audit-level=high --prefix apps/web` muestra 7 high / 2 critical
preexistentes. No se tocan por esta iteración (RNF-01 verificado arriba) y
quedan fuera del alcance de este reporte; se documentan como deuda del
proyecto ya conocida, no introducida ni agravada por `add-health-uptime-human`.

## Findings heredados

Revisado `reports/iter-12/security-engineer.md` (último security-engineer
previo): cerró con `0 CRITICAL / 0 HIGH` en `apps/api` con `npm audit` en
cero. Los 7 HIGH de este reporte son, por tanto, **nuevos respecto al último
baseline verde** — causados por el paso del tiempo (nuevos CVEs publicados
sobre versiones del lockfile ya fijadas, no por la dependencia `ms`
introducida en esta iteración) pero exigibles de todos modos porque RNF-02
los convierte en criterio de aceptación de este cambio.

## Remediación (bloqueante)

1. En `apps/api/`, ejecutar `npm install` (sin tocar `package.json`; los
   rangos `^5.1.0` y `^4.1.6` ya cubren las versiones parcheadas) para que
   `package-lock.json` resuelva `fastify@5.12.8`+ y `vitest@4.1.12`+ (arrastra
   `vite`/`postcss`/`source-map-js`/`esbuild` a versiones no vulnerables).
2. Re-ejecutar `npm test` en `apps/api` para confirmar que el refresh de
   lockfile no rompe nada (no cambia ninguna API usada por el código).
3. Re-ejecutar `npm audit --audit-level=high` en `apps/api` y confirmar
   `found 0 vulnerabilities`.
4. Avisar a este agente (security-engineer) para re-validar — no se cierra
   el finding con un "fixed" sin volver a correr el comando.

Delegado a: `backend-engineer` (es un refresh de lockfile dentro del mismo
scope de `apps/api/package-lock.json` que ya toca esta iteración).

## Veredicto final

**BLOQUEADO**

- 0 findings CRITICAL.
- 3 findings HIGH abiertos (SEC-14-H1, SEC-14-H2, SEC-14-H3) — todos en
  `apps/api`, todos con fix disponible sin cambiar rangos semver declarados.
- `ms@2.1.3` en sí, sin hallazgos (supply-chain limpio).
- Sin secretos, sin cambios en `apps/web`, sin input sin validar introducido.
- No se cierra la fase de seguridad hasta que `npm audit --audit-level=high`
  en `apps/api` vuelva a 0 y yo mismo re-ejecute el comando.

---

# Addendum — Re-validación tras refresco de lockfile (tarea 3.3)

## Skills ejecutadas
- Skill(skill: "security-review") → aplicada (re-ejecución, no basada en el "fixed" del implementador)

Tras la tarea 1.5 (`backend-engineer` ejecutó `npm install` dentro de
`apps/api` sin tocar `package.json`), vuelvo a correr yo mismo, ahora, los
checks que estaban en rojo en la primera vuelta (SEC-14-H1/H2/H3). No doy el
fix por bueno hasta confirmar con el comando.

## Checks re-ejecutados

### 1. `npm audit --audit-level=high` (apps/api)
```
$ cd apps/api && npm audit --audit-level=high
found 0 vulnerabilities
```
0 vulnerabilidades `high`/`critical`. RNF-02 pasa de rojo a verde.

### 2. Resolución real de versiones (confirmación de que el refresh tocó lo que debía)
```
$ npm ls fastify vitest ms
api@0.1.0
+-- fastify@5.12.8
+-- ms@2.1.3
`-- vitest@4.1.12
```
`fastify@5.12.8` y `vitest@4.1.12` — ambas dentro de los rangos ya
declarados (`^5.1.0`, `^4.1.6`) y en las versiones que cerraban los 7 HIGH
de SEC-14-H1/H2/H3 (fastify request-validation bypass, cadena vite/postcss/
source-map-js, find-my-way/nanoid/fast-uri). Confirmado: cierro
SEC-14-H1, SEC-14-H2 y SEC-14-H3 → **Resuelto**.

### 3. `package.json` no se tocó (el refresh fue solo de lockfile, como exigía el plan)
```
$ git log --oneline -- apps/api/package.json
a81de84 aidlc(adlc-backend): ...   # commit de la tarea 1.1 (ms), sin commits posteriores
```
`apps/api/package.json` no cambió desde la instalación de `ms`; solo
`apps/api/package-lock.json` recibió el refresh. Correcto: no se alteró
ningún rango semver para forzar el fix.

### 4. Suite de tests tras el refresh (no rompe nada)
```
$ npm test
 Test Files  6 passed (6)
      Tests  511 passed (511)
```

### 5. Alcance del diff completo de la iteración (RNF-01, re-confirmado)
```
$ git diff a81de84 HEAD --name-only
apps/api/package-lock.json
openspec/changes/add-health-uptime-human/tasks.md
openspec/changes/add-health-uptime-human/verify-report.md
reports/iter-14/backend-engineer.md
reports/iter-14/qa-engineer.md
reports/iter-14/reviewer.md
reports/iter-14/security-engineer.md
reports/iter-14/smoke-health.png
```
0 archivos bajo `apps/web/` → RNF-01 se mantiene verde.

### 6. Secretos (re-confirmación, el diff no introduce ninguno)
```
git grep -nE "(AKIA|ASIA|AIza|sk_live|ghp_|gho_|github_pat_|-----BEGIN)" -- apps/api ':(exclude)node_modules'
→ sin resultados
git grep -nE "(password|secret|api_key|token)\s*[:=]\s*['\"][^'\"]{8,}" -- apps/api ':(exclude)node_modules' ':(exclude)*.test.*'
→ sin resultados
```

### 7. Resto del checklist (sin cambios respecto a la primera vuelta, no aplica)
- Terraform/IaC: no hay `.tf` en el diff de esta iteración — N/A.
- Docker/compose: no hay `Dockerfile`/`docker-compose.yml` en el diff — N/A.
- GitHub Actions: no hay `.github/workflows/**` en el diff — N/A.
- CORS/validación de input en `apps/api/src/app.ts`: handler de `/health`
  (líneas 32-35) sin input (sin querystring/params/body) — no aplica schema
  de validación; CORS no se toca en este diff, sigue restrictivo.
- Frontend (`apps/web`): sin cambios (confirmado en punto 5) — N/A.
- `ms@2.1.3`: supply-chain ya revisado en la tabla original (tarea 3.2),
  sin cambios — sigue sin hallazgos.

## Tabla de findings actualizada

| ID | Severidad | Área | Hallazgo | Evidencia | Recomendación | Estado |
|---|---|---|---|---|---|---|
| SEC-14-H1 | HIGH | apps/api (fastify) | 4 CVEs high en `fastify@5.1.0` | `npm audit` 1ª vuelta | `npm install` (lockfile refresh) | **Resuelto** — `npm audit --audit-level=high` reconfirma 0 vulnerabilidades; `fastify@5.12.8` resuelto |
| SEC-14-H2 | HIGH | apps/api (vite/vitest/postcss/source-map-js) | 6 CVEs high/moderate en cadena vite/vitest | `npm audit` 1ª vuelta | `npm install` (lockfile refresh) | **Resuelto** — `vitest@4.1.12` resuelto, 0 vulnerabilidades |
| SEC-14-H3 | HIGH | apps/api (find-my-way, nanoid, fast-uri) | DoS/SSRF en transitivas de fastify/ajv | `npm audit` 1ª vuelta | `npm install` (lockfile refresh) | **Resuelto** — arrastradas por el mismo refresh, 0 vulnerabilidades |
| SEC-14-L1 | — | apps/api | `ms@2.1.3`: supply-chain limpio | ver tarea 3.2 | sin acción | Cerrado (sin cambios) |

**Conteo final: 0 CRITICAL / 0 HIGH / 0 MEDIUM / 0 LOW**

## Veredicto final (re-emitido, tarea 3.3)

**APROBADO**

- 0 CRITICAL, 0 HIGH abiertos — `npm audit --audit-level=high` en `apps/api`
  confirma `found 0 vulnerabilities`, re-ejecutado por mí mismo (no me fío
  del "fixed" del implementador).
- 511/511 tests en verde tras el refresh de lockfile — no se rompió nada.
- `apps/web` sigue sin tocar (RNF-01 verde).
- `apps/api/package.json` no cambió (el refresh fue solo del lockfile, como
  exigía el plan — ningún rango semver se amplió para forzar el fix).
- Sin secretos, sin IaC/Docker/CI/CD en el diff, `ms@2.1.3` limpio en
  supply-chain.
- Queda abierta la tarea 4.2 (re-auditoría del `reviewer`), fuera del
  alcance de esta stage.
