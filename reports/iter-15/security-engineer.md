# Security Engineer — iter-15 — show-app-version

## Skills ejecutadas
- Skill(skill: "security-review") → aplicada

Slug: show-app-version
Iteración: iter-15

Tarea 4.1 de `openspec/changes/show-app-version/tasks.md` (Fase 7, obligatoria).
Revisión del delta [[adlc-backend]] (`GET /api/version`) + [[adlc-frontend]]
(footer con fallback) sobre el delta de criterios [[adlc-criterios]]
(capability `app-version`, RF-01/RF-02/RF-03/RNF-01/RNF-02), tras el gate de
[[adlc-qa]] (517 tests unitarios + 3 E2E en verde, `npm audit` 0 en
`apps/api`).

## Resumen ejecutivo

Cambio acotado y de bajo riesgo: un endpoint de solo lectura sin input
(`GET /api/version`) que expone metadatos no sensibles (`name`, `version`,
`commit` de `package.json`/git) y un cliente de footer que degrada a
«Versión no disponible» sin romper el render. No añade dependencias de
runtime (solo una devDependency, `@vitest/coverage-v8`, para cobertura de
tests), no toca CORS, Dockerfiles, Terraform ni workflows de GitHub Actions,
y no introduce autenticación ni cabeceras de caché (tal y como pedía RNF-01).

**Conteo: 0 CRITICAL / 0 HIGH / 0 MEDIUM / 0 LOW**

## Tabla de findings

| ID | Severidad | Área | Hallazgo | Evidencia | Recomendación | Estado |
|---|---|---|---|---|---|---|
| — | — | — | Sin hallazgos en el delta de esta iteración | ver checks abajo | — | — |

## Checks ejecutados — outputs relevantes

### 1. Dependencias (`npm audit --audit-level=high`)

```
$ cd apps/api && npm audit --audit-level=high
found 0 vulnerabilities
```

`apps/api/package.json` solo añade `@vitest/coverage-v8@^4.1.12` como
**devDependency**; `apps/api/package-lock.json` se refrescó completo (lección
de team knowledge "refrescar el lockfile al añadir una dependencia"),
confirmado por `adlc-qa`. 0 vulnerabilidades `high+` tras el refresh — mejora
sobre el baseline bloqueado de iter-14 (7 HIGH), que ya quedó resuelto en esa
iteración.

```
$ cd apps/web && npm audit --audit-level=high
19 vulnerabilities (13 moderate, 4 high, 2 critical)  — Next.js/sharp/postcss-selector-parser
```

`apps/web/package.json` y `package-lock.json` **no están en el diff de esta
iteración** (`git diff --stat` entre el commit base y HEAD no los incluye:
solo cambian `lib/version-api.ts`, `components/iron-deck-footer.tsx` y dos
specs E2E). Estas vulnerabilidades son deuda preexistente del proyecto
(Next.js/sharp), no introducidas ni agravadas por `show-app-version` — mismo
criterio aplicado en iter-14 cuando `apps/web` quedó fuera de alcance. Quedan
documentadas como deuda ya conocida, fuera del alcance bloqueante de este
cambio.

### 2. Secretos hardcodeados

```
$ git grep -nE "(AKIA|ASIA|AIza|sk_live|ghp_|gho_|github_pat_|-----BEGIN)" -- ":(exclude)node_modules" <archivos del delta>
→ sin resultados
$ git grep -nE "(password|secret|api_key|token)\s*[:=]\s*['\"][^'\"]{8,}" -- <archivos del delta>
→ sin resultados
```

`name`/`version`/`commit` no son secretos; no se expone ninguna variable de
entorno, ruta interna ni token en la respuesta del endpoint.

### 3. Terraform / infra

Sin cambios: `git diff --stat` del delta no incluye nada bajo `infra/` ni
`.github/workflows/`. No aplica.

### 4. Docker

Sin cambios: ningún `Dockerfile` ni `docker-compose.yml` en el diff.
`.dockerignore` (ya existente, sin tocar) excluye `.git`, que es
precisamente el caso que cubre RNF-02 (`commit: "dev"` cuando no hay
metadatos de git en la imagen) — confirmado por `adlc-qa` contra el preview
real (`commit":"dev"` en `curl` al contenedor).

### 5. CORS y headers de la API

`apps/api/src/app.ts` — `cors` sigue configurado con `origin:
config.corsOrigin` (nunca `["*"]` hardcodeado) y `credentials: false`, sin
cambios en este delta. `versionRoutes` se registra junto al resto de rutas
top-level, sin middleware de autenticación ni cabeceras de caché añadidas
(RNF-01 cumplido por inspección de código).

### 6. Validación de input

`GET /api/version` no recibe `querystring`, `params` ni `body` — no hay
superficie de input que validar, por lo que la ausencia de `schema: {...}`
no es un finding (el checklist la exige cuando hay input; aquí no lo hay).
Sin path params, no aplica el check de `pattern` anti path-traversal.

### 7. Frontend

```
$ grep -n "dangerouslySetInnerHTML\|eval(\|new Function(" apps/web/lib/version-api.ts apps/web/components/iron-deck-footer.tsx apps/web/e2e/version-footer*.spec.ts
→ sin resultados
$ grep -n 'target="_blank"' apps/web/lib/version-api.ts apps/web/components/iron-deck-footer.tsx
→ sin resultados
```

`fetchVersion()` nunca propaga excepciones (try/catch interno), valida la
forma de la respuesta (`data.version`/`data.commit`) antes de usarla y
devuelve `null` ante cualquier fallo; el footer interpola solo valores de
tipo `string` ya tipados (`AppVersion`), sin HTML dinámico ni `innerHTML`.

### 8. Fair use / créditos

No se añaden imágenes nuevas en este delta. No aplica.

## Alcance del diff verificado

```
$ git diff --stat <base> HEAD
apps/api/package-lock.json | package.json | src/app.ts | src/routes/version.ts
apps/api/tests/version.test.ts
apps/web/components/iron-deck-footer.tsx
apps/web/e2e/version-footer.spec.ts | version-footer-fallback.spec.ts
apps/web/lib/version-api.ts
openspec/changes/show-app-version/tasks.md
reports/iter-15/*
```

Sin archivos fuera de lo previsto por el Impact de la proposal/plan ([[adlc-plan]]).

## Findings heredados

Revisado `reports/iter-14/security-engineer.md` (último security-engineer):
cerró con 0 CRITICAL / 0 HIGH tras el refresh de lockfile de `apps/api`
(re-validado por ese mismo agente). Ningún finding vivo pendiente de esa
iteración afecta a `apps/api` en este momento — re-confirmado por el `npm
audit` de esta revisión (0 vulnerabilidades). La deuda de `apps/web`
(Next.js/sharp) sigue abierta como riesgo del proyecto, no de esta iteración;
no hay un finding formal heredado con ID porque nunca se abrió al estar
`apps/web` fuera de alcance en las iteraciones donde se detectó.

## Veredicto final

**APROBADO**

- 0 CRITICAL, 0 HIGH, 0 MEDIUM, 0 LOW en el delta de `show-app-version`.
- `npm audit --audit-level=high` en `apps/api` → 0 hallazgos (confirmado de
  primera mano, no solo por el reporte de `adlc-qa`).
- Sin dependencias de runtime nuevas, sin autenticación añadida al endpoint
  (conforme a RNF-01), sin secretos, sin CORS abierto, sin input sin validar,
  sin `dangerouslySetInnerHTML`/`eval`.
- Deuda preexistente de `apps/web` (Next.js/sharp) documentada pero no
  bloqueante: no forma parte del diff de esta iteración.
