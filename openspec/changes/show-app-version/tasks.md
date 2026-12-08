# Tasks

Slug: show-app-version
Iteración: iter-15

Plan de agentes (Fases 4-5) para el delta [[adlc-criterios]] (`app-version`,
derivado del [[adlc-prd]] show-app-version). `qa-engineer`, `security-engineer`
y `reviewer` son obligatorios y están incluidos. No hacen falta
`cloud-architect` ni `terraform-engineer` (no hay cambios de infraestructura:
Dockerfile y docker-compose no se tocan — `.dockerignore` ya excluye `.git`,
que es precisamente el caso real que cubre RNF-02), ni `cicd-engineer`
(ningún workflow de `.github/workflows/` cambia), ni `observability-engineer`
(no se piden métricas, logs estructurados ni alertas, solo un endpoint de
lectura simple y su presentación).

## 1. backend-engineer — `GET /api/version`

- [x] 1.1 Crear `apps/api/src/routes/version.ts` con handler `GET /version`
  (montado como `/api/version` si el prefijo de API lo requiere, o registrado
  junto al resto de rutas top-level como `/health`) que lee `name` y
  `version` de `apps/api/package.json` y resuelve `commit` ejecutando
  `git rev-parse --short HEAD` (p. ej. vía `child_process.execSync`) dentro
  de un `try/catch` que degrada a `"dev"` ante cualquier error o ausencia de
  `.git` (RF-01, RNF-02)
  - Verificación: `apps/api/src/routes/version.ts` existe y exporta la ruta;
    `apps/api/tests/version.test.ts` (tarea 1.3) la ejercita.
- [x] 1.2 Registrar la ruta en `apps/api/src/app.ts` (junto a
  `productsRoutes`, `albumsRoutes`, etc., o como handler directo igual que
  `/health`), sin autenticación, sin cabeceras de caché y sin prefijo de
  versión de API (RF-01, RNF-01)
  - Verificación: `apps/api/src/app.ts` — inspección + `curl -i
    http://localhost:4000/api/version` sin cabeceras extra responde `200`.
- [x] 1.3 Añadir `apps/api/tests/version.test.ts` cubriendo: 200 con los tres
  campos, `name`/`version` coincidentes con `package.json`, `commit` como
  hash corto de git cuando hay metadatos (comparando contra `git rev-parse
  --short HEAD`), y `commit: "dev"` cuando se simula su ausencia (mock de
  `child_process.execSync` lanzando o entorno sin `.git`) (RF-01, RNF-02)
  - Verificación: `npm test` en `apps/api` — `describe("GET /api/version")`
    en verde, incluyendo el caso con y sin `.git` simulado.

## 2. frontend-engineer — footer con versión y fallback

- [x] 2.1 Añadir `apps/web/lib/version-api.ts` con una función
  `fetchVersion()` que llama a `GET /api/version` usando el mismo patrón
  `resolveApiBase()` de `apps/web/lib/api.ts` (DEC-005/DEC-006), con
  `cache: "no-store"` y manejo explícito de error/timeout que no propaga
  excepción al llamador (RF-02, RF-03)
  - Verificación: `apps/web/lib/version-api.ts` — inspección de código; sin
    test runner disponible en `apps/web` (ver Notas de proceso del delta de
    criterios), se valida junto con 2.2 por verificación manual.
- [x] 2.2 Actualizar `apps/web/components/iron-deck-footer.tsx` para
  consumir `fetchVersion()` y mostrar «Versión X.Y.Z (commit)» con los
  valores de la respuesta, o «Versión no disponible» si la llamada falla,
  no responde o tarda demasiado — sin romper el render del resto de la
  página ni introducir errores nuevos en consola (RF-02, RF-03).
  Depende de 1.2 (necesita el contrato real de `GET /api/version` ya
  registrado para integrar contra él)
  - Verificación: verificación manual — `npm run dev` en `apps/web` con
    `apps/api` arrancado: el footer muestra «Versión X.Y.Z (commit)» en
    varias rutas (home, consolas, tours, discos, juegos); deteniendo
    `apps/api` y recargando, el footer muestra «Versión no disponible» sin
    excepciones de render ni errores nuevos en DevTools.

## 3. qa-engineer — tests y smoke (obligatorio)

- [ ] 3.1 Ejecutar `npm test` y `npm run build` (type-check) en `apps/api`
  completos, no solo `version.test.ts`, para confirmar que no hay regresión
  sobre las rutas existentes (RF-01, RNF-01, RNF-02). Depende de 1.3
  - Verificación: salida de `npm test` y `npm run build` en `apps/api`,
    adjunta en `reports/iter-15/qa-engineer.md`.
- [ ] 3.2 Smoke manual end-to-end contra Docker (`docker-compose up`, no
  contra host — lección DEC-005): navegar varias rutas de `apps/web` y
  comprobar el footer con versión/commit real; parar el contenedor `api` y
  comprobar «Versión no disponible» sin errores de consola del navegador
  (RF-02, RF-03, RNF-02 con `commit: "dev"` porque la imagen no tiene
  `.git`). Depende de 1.3, 2.2
  - Verificación: capturas de pantalla (`smoke-version-*.png`) y log de
    consola del navegador adjuntos en `reports/iter-15/qa-engineer.md`;
    `curl -i http://localhost:4000/api/version` contra el contenedor
    muestra `commit: "dev"`.

## 4. security-engineer — gate Fase 7 (obligatorio)

- [ ] 4.1 Revisión de seguridad del endpoint y del cliente: confirmar que no
  se añade autenticación ni dependencia npm nueva (sin superficie de
  supply-chain nueva), que no se expone información sensible en `name`,
  `version` o `commit`, y re-ejecutar `npm audit --audit-level=high` en
  `apps/api` (lección de team knowledge: refrescar lockfile si hiciera falta,
  aunque aquí no se prevé dependencia nueva) (RF-01, RNF-01, RNF-02).
  Depende de 3.1, 3.2
  - Verificación: `npm audit --audit-level=high` en `apps/api` → 0 hallazgos;
    veredicto en `reports/iter-15/security-engineer.md`.

## 5. reviewer — gate Fase 10 (obligatorio)

- [ ] 5.1 Veredicto final: re-ejecutar tests, `npm audit`, type-check y
  `openspec validate show-app-version --strict`; comprobar `git diff` para
  confirmar que solo cambian los archivos previstos en el Impact de la
  proposal (RF-01, RF-02, RF-03, RNF-01, RNF-02). Depende de 4.1
  - Verificación: `reports/iter-15/reviewer.md` con veredicto APROBAR o
    CAMBIOS REQUERIDOS y la evidencia de cada comando re-ejecutado.

## Workflow follow-up

- Archivar el cambio (`openspec/changes/show-app-version/` →
  `openspec/changes/archive/<fecha>-show-app-version/`) y mover
  `specs/app-version/spec.md` a `specs/areas/app-version/spec.md` (nueva
  área) en el Cierre, solo tras el gate humano de la Fase 11.
- Añadir la decisión `DEC-010` a `openspec/config.yaml` en el Cierre,
  resumiendo el resultado de esta iteración.
