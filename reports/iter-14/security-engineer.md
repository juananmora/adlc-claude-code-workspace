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
