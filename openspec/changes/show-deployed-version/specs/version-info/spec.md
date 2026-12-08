# version-info Specification

## Purpose

Expone al público (usuarios y soporte) la versión y el commit desplegados de
la aplicación, mediante un endpoint de la API y su reflejo en el pie de todas
las páginas de la web, con degradación segura si la API no responde.

## ADDED Requirements

### Requirement: RF-01 Endpoint `GET /api/version` en `apps/api`

`apps/api` SHALL exponer `GET /api/version` que responde `200` con un cuerpo
JSON `{ name, version, commit }`: `name` y `version` son los valores
literales de `apps/api/package.json`, y `commit` es el hash corto de Git si
hay una fuente disponible o el literal `"dev"` si no la hay. El endpoint
SHALL responder `200` incluso sin fuente de commit: nunca devuelve error por
esa ausencia.

#### Scenario: AC-01 Respuesta 200 con name y version de package.json

- **GIVEN** `apps/api` arrancado con su `package.json` actual
- **WHEN** un cliente hace `GET /api/version`
- **THEN** la respuesta HTTP es `200` y el cuerpo incluye `name: "api"` y
  `version: "0.1.0"` (o los valores vigentes de `apps/api/package.json`)
- Validación: `apps/api/tests/version.test.ts` + `npm test` en `apps/api`.

#### Scenario: AC-02 Commit corto cuando hay fuente disponible

- **GIVEN** `apps/api` arrancado con una variable de entorno de commit (p. ej.
  `GIT_COMMIT`) definida, o con el repositorio Git accesible
- **WHEN** un cliente hace `GET /api/version`
- **THEN** el cuerpo incluye `commit` igual al hash corto de esa fuente
- Validación: `apps/api/tests/version.test.ts` (caso con `GIT_COMMIT` fijado
  vía `process.env` en el test) + `npm test` en `apps/api`.

#### Scenario: AC-03 Degradación a `dev` sin fuente de commit

- **GIVEN** `apps/api` arrancado sin variable de entorno de commit y sin
  acceso al repositorio Git (p. ej. imagen Docker sin `.git`, según
  `apps/api/Dockerfile`)
- **WHEN** un cliente hace `GET /api/version`
- **THEN** la respuesta sigue siendo `200` y el cuerpo incluye `commit: "dev"`
- Validación: `apps/api/tests/version.test.ts` (caso sin fuente de commit) +
  `npm test` en `apps/api`.

### Requirement: RF-02 Footer global muestra la versión en todas las páginas

El footer global de `apps/web` (`apps/web/components/iron-deck-footer.tsx`)
SHALL consultar `GET /api/version` (vía `resolveApiBase()` de
`apps/web/lib/api.ts`) y mostrar el texto «Versión X.Y.Z (commit)» con los
valores `version` y `commit` de la respuesta, visible en las páginas de los 6
layouts donde el footer ya está montado: `app/(main)`, `app/about`,
`app/albums`, `app/consoles`, `app/games`, `app/tours`.

#### Scenario: AC-01 Texto de versión visible con la API respondiendo

- **GIVEN** `GET /api/version` respondiendo `200` con `version: "0.1.0"` y
  `commit: "abc1234"`
- **WHEN** se carga cualquier página con el footer global montado
- **THEN** el pie muestra el texto «Versión 0.1.0 (abc1234)»
- Validación: `apps/web/e2e/footer-version.spec.ts` (caso API-ok) + `npm run
  test:e2e` en `apps/web`.

#### Scenario: AC-02 El texto aparece en los 6 layouts existentes

- **GIVEN** el footer global montado en `app/(main)`, `app/about`,
  `app/albums`, `app/consoles`, `app/games` y `app/tours`
- **WHEN** se visita una página de cada uno de esos 6 layouts
- **THEN** el texto de versión aparece en el pie de las 6
- Validación: `apps/web/e2e/footer-version.spec.ts` (recorrido de las 6 rutas)
  + `npm run test:e2e` en `apps/web`.

### Requirement: RF-03 Degradación sin romper la página si la API no responde

Si la petición del footer a `GET /api/version` falla (timeout, error de red o
respuesta no-200), el footer SHALL mostrar el texto «Versión no disponible»
en el mismo lugar, sin bloquear el render del resto de la página ni de la
propia barra del footer.

#### Scenario: AC-01 Versión no disponible cuando la API falla

- **GIVEN** `GET /api/version` fallando (mock de `fetch` rechazado o
  respuesta no-200)
- **WHEN** se carga una página con el footer global montado
- **THEN** el pie muestra el texto «Versión no disponible»
- Validación: `apps/web/e2e/footer-version.spec.ts` (caso API-caída) + `npm
  run test:e2e` en `apps/web`.

#### Scenario: AC-02 El resto de la página sigue operativo

- **GIVEN** `GET /api/version` fallando
- **WHEN** se carga la página
- **THEN** el header, el contenido y la navegación siguen renderizando y
  siendo interactivos (p. ej. un enlace de navegación sigue siendo clicable)
- Validación: `apps/web/e2e/footer-version.spec.ts` (misma prueba, aserción
  adicional sobre un elemento de navegación) + `npm run test:e2e` en
  `apps/web`.

### Requirement: RF-04 Tests del endpoint `GET /api/version`

`apps/api/tests` SHALL incluir un test con Vitest + `app.inject()`, siguiendo
el patrón de `apps/api/tests/products.test.ts`, que cubra el shape `200` (
`name`, `version`, `commit`) y el caso sin fuente de commit disponible
devolviendo `commit: "dev"`.

#### Scenario: AC-01 Test en verde cubriendo ambos casos

- **GIVEN** `apps/api/tests/version.test.ts` con los casos de AC-01/AC-03 de
  RF-01
- **WHEN** se ejecuta `npm test` en `apps/api`
- **THEN** la suite completa pasa en verde, incluidos esos tests
- Validación: `npm test` en `apps/api` (comando reproducible).

### Requirement: RF-05 Tests del footer incluido el caso de fallo de la API

`apps/web/e2e` SHALL incluir un test con Playwright que verifique el footer
mostrando el texto de versión cuando la API responde normalmente, y «Versión
no disponible» cuando `GET /api/version` falla, sin que la página deje de
funcionar.

#### Scenario: AC-01 Test en verde cubriendo ambos casos

- **GIVEN** `apps/web/e2e/footer-version.spec.ts` con los casos de RF-02 y
  RF-03
- **WHEN** se ejecuta `npm run test:e2e` en `apps/web`
- **THEN** la suite pasa en verde, incluidos esos tests
- Validación: `npm run test:e2e` en `apps/web` (comando reproducible).

### Requirement: RNF-01 No se añaden dependencias nuevas

`apps/api/package.json` y `apps/web/package.json` SHALL mantener exactamente
las mismas dependencias (producción y desarrollo) que antes de este cambio;
la implementación SHALL usar solo módulos ya instalados o el runtime de Node
(`child_process`, `process.env`).

#### Scenario: AC-01 package-lock.json sin tocar

- **GIVEN** el estado del repositorio antes de implementar este cambio
- **WHEN** se implementan RF-01 a RF-05
- **THEN** `git diff --name-only` no incluye `apps/api/package-lock.json` ni
  `apps/web/package-lock.json`, y ambos `package.json` no cambian su bloque
  de dependencias
- Validación: `git diff --name-only` (comando reproducible).

### Requirement: RNF-02 Compatibilidad hacia atrás de `GET /health`

`GET /health` de `apps/api` SHALL seguir respondiendo `status` y
`uptimeHuman` sin cambios de forma; `GET /api/version` es un endpoint nuevo e
independiente que no modifica ninguna ruta existente.

#### Scenario: AC-01 `GET /health` sin cambios de contrato

- **GIVEN** la implementación de `GET /api/version`
- **WHEN** se ejecuta la suite de tests existente de `apps/api`
  (`apps/api/tests/products.test.ts`, `describe("health")`)
- **THEN** sigue pasando en verde sin modificaciones a sus aserciones
- Validación: `npm test` en `apps/api`.

### Requirement: RNF-03 Sin nuevas vulnerabilidades de alta severidad

`npm audit --audit-level=high` SHALL seguir devolviendo 0 hallazgos
high/critical en `apps/api` y en `apps/web` tras este cambio.

#### Scenario: AC-01 Auditoría en verde en ambas apps

- **GIVEN** el cambio implementado y sin dependencias nuevas (RNF-01)
- **WHEN** se ejecuta `npm audit --audit-level=high` en `apps/api` y en
  `apps/web`
- **THEN** ambos comandos terminan sin hallazgos high/critical
- Validación: `npm audit --audit-level=high` en `apps/api` y en `apps/web`
  (comandos reproducibles).
