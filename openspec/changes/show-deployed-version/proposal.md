# Proposal — Mostrar la versión desplegada en la aplicación

Slug: show-deployed-version

> **Change ID:** `show-deployed-version`
> **Iteración:** siguiente a iter-14 (ver `openspec/config.yaml` § history)
> **Estado:** activa
> **Áreas afectadas:** nueva área `version-info`.

## Why

Usuarios y soporte no saben qué versión de la aplicación tienen delante: ante
un bug reportado no se puede saber si ya incluye la última corrección, y en
una preview no se sabe qué commit se está viendo. `apps/api` (`name: "api"`,
`version: "0.1.0"` en `apps/api/package.json`) no expone hoy ningún dato de
versión — `GET /health` solo devuelve `status` y `uptimeHuman`
(`specs/areas/api-health/spec.md`) — y el footer global de `apps/web`
(`apps/web/components/iron-deck-footer.tsx`, montado en los 6 layouts:
`app/(main)`, `app/about`, `app/albums`, `app/consoles`, `app/games`,
`app/tours`) es puramente estático, sin lógica de datos. Se necesita un
contrato mínimo y verificable, sin dependencias nuevas, que ponga ese dato a
la vista de cualquiera sin tocar herramientas internas.

## What Changes

- **RF-01**: Nuevo endpoint `GET /api/version` en `apps/api` que responde
  `200` con `{ name, version, commit }`: `name` y `version` leídos de
  `apps/api/package.json` (hoy `"api"` y `"0.1.0"`), `commit` con el hash
  corto de Git si hay información disponible (variable de entorno inyectada
  en build/despliegue, p. ej. `GIT_COMMIT`/`GIT_SHA`, o `git rev-parse
  --short HEAD` si el repositorio Git está accesible en tiempo de arranque),
  y el literal `"dev"` si ninguna fuente de commit está disponible (nunca un
  error). Nota de implementación: la imagen Docker de `apps/api`
  (`apps/api/Dockerfile`) no copia `.git`, por lo que en contenedor el
  commit solo puede venir de una variable de entorno inyectada en build —
  sin ella, el contrato exige degradar a `"dev"`, no fallar.
- **RF-02**: El footer global de `apps/web`
  (`apps/web/components/iron-deck-footer.tsx`) consulta `GET /api/version`
  (vía `resolveApiBase()` de `apps/web/lib/api.ts`, igual que el resto de
  clientes HTTP del repo) y muestra el texto «Versión X.Y.Z (commit)» con
  los valores `version` y `commit` de la respuesta. Al estar montado en los
  6 layouts existentes, el pie con versión aparece en todas las páginas sin
  duplicar el componente.
- **RF-03**: Si la petición a `GET /api/version` falla (timeout, error de
  red, respuesta no-200), el footer SHALL mostrar «Versión no disponible»
  en el mismo lugar, sin bloquear el render del resto de la página ni de la
  propia barra del footer.
- **RF-04**: Tests del endpoint nuevo en `apps/api/tests` (shape 200 con
  `name`/`version`/`commit`, y el caso sin commit disponible devolviendo
  `"dev"`) con Vitest + `app.inject()`, siguiendo el patrón de
  `apps/api/tests/products.test.ts`.
- **RF-05**: Tests del footer en `apps/web`, incluido el caso de fallo de la
  API (mock de `fetch` fallando o devolviendo no-200 → «Versión no
  disponible» visible y página operativa), con Playwright
  (`apps/web/e2e/*.spec.ts`) sobre al menos una página.
- **RNF-01**: No se añaden dependencias nuevas a `apps/api/package.json` ni a
  `apps/web/package.json` (ni de producción ni de desarrollo): la
  implementación usa solo módulos ya instalados o el runtime de Node
  (`child_process`, `process.env`).
- **RNF-02**: Compatibilidad hacia atrás: `GET /health` no cambia su
  contrato; `GET /api/version` es un endpoint nuevo, no modifica ninguno
  existente.
- **RNF-03**: `npm audit --audit-level=high` sigue en 0 en `apps/api` y
  `apps/web` tras el cambio (no debería variar, al no añadir dependencias).

## Capabilities

### New Capabilities

- `version-info`: contrato del endpoint `GET /api/version` de `apps/api` y
  de su consumo en el footer global de `apps/web`, incluida la degradación
  cuando la API no responde.

### Modified Capabilities

(ninguna; no se toca el contrato de `api-health` ni ningún otro endpoint
existente)

## Impact

- **Código**: `apps/api/src/app.ts` o una nueva ruta
  `apps/api/src/routes/version.ts` registrada desde `app.ts` (handler
  `/api/version`); `apps/api/tests/` (test nuevo); `apps/web/components/
  iron-deck-footer.tsx` (pasa a client component con fetch de versión);
  `apps/web/lib/api.ts` o un helper equivalente (consumo con
  `resolveApiBase()`); `apps/web/e2e/` (test nuevo o ampliación de uno
  existente).
- **API**: nuevo endpoint `GET /api/version`, no-BREAKING (no toca rutas
  existentes).
- **Dependencias**: ninguna nueva en ningún `package.json` (RNF-01).
- **Datos/infra**: posible variable de entorno nueva para inyectar el commit
  en build/despliegue (p. ej. `GIT_COMMIT`), documentada pero no obligatoria
  para que el endpoint funcione (cae a `"dev"` sin ella).
- **Usuarios**: visitantes del portal IRON DECK (ven la versión en el pie) y
  equipo de soporte/QA (puede consultar `GET /api/version` directamente).
- **Fuera de alcance explícito**: no se crea backend nuevo, no se usa
  `claude-catalog-viewer/`, no se despliega a producción, no se versiona
  `apps/web/package.json` por separado del de `apps/api`.

```yaml
requirements:
  - id: RF-01
    title: Endpoint GET /api/version en apps/api
    category: functional
    priority: must-have
    description: 'apps/api expone GET /api/version devolviendo 200 con name y version de package.json y commit corto si hay fuente disponible, o dev si no la hay.'
    acceptance_criteria:
      - 'GET /api/version responde 200 con name y version iguales a apps/api/package.json'
      - 'GET /api/version responde con commit como hash corto de Git cuando hay fuente disponible (env var o git rev-parse)'
      - 'GET /api/version responde con commit: dev cuando no hay ninguna fuente de commit disponible, sin devolver error'
  - id: RF-02
    title: Footer global muestra la version en todas las paginas
    category: functional
    priority: must-have
    description: 'apps/web/components/iron-deck-footer.tsx consulta GET /api/version via resolveApiBase() y muestra Version X.Y.Z (commit) en el pie, visible en los 6 layouts donde ya esta montado.'
    acceptance_criteria:
      - 'El footer renderiza el texto Version X.Y.Z (commit) con los valores de GET /api/version'
      - 'El texto aparece en las 6 rutas de layout: (main), about, albums, consoles, games, tours'
  - id: RF-03
    title: Degradacion sin romper la pagina si la API no responde
    category: functional
    priority: must-have
    description: 'Si GET /api/version falla (timeout, error de red o respuesta no-200), el footer muestra Version no disponible y el resto de la pagina sigue funcionando.'
    acceptance_criteria:
      - 'Con la API caida o respondiendo error, el footer muestra el texto Version no disponible'
      - 'El resto de la pagina (header, contenido, navegacion) sigue renderizando y siendo interactivo'
  - id: RF-04
    title: Tests del endpoint GET /api/version
    category: functional
    priority: must-have
    description: 'apps/api/tests cubre con Vitest + app.inject() el shape 200 de GET /api/version y el caso sin commit disponible devolviendo dev.'
    acceptance_criteria:
      - 'Existe un test que verifica status 200 y las claves name, version, commit'
      - 'Existe un test que verifica commit: dev cuando no hay fuente de commit disponible'
      - 'npm test en apps/api pasa en verde incluyendo estos tests'
  - id: RF-05
    title: Tests del footer incluido el caso de fallo de la API
    category: functional
    priority: must-have
    description: 'apps/web/e2e cubre con Playwright el footer mostrando la version cuando la API responde y Version no disponible cuando falla, sin romper la pagina.'
    acceptance_criteria:
      - 'Existe un test Playwright que verifica el texto de version en el footer con la API respondiendo normalmente'
      - 'Existe un test Playwright que simula el fallo de GET /api/version y verifica Version no disponible en el footer y que la pagina sigue operativa'
  - id: RNF-01
    title: No se añaden dependencias nuevas
    category: constraint
    priority: must-have
    description: 'apps/api/package.json y apps/web/package.json no ganan ninguna dependencia nueva de produccion ni de desarrollo; la implementacion usa solo modulos ya instalados o el runtime de Node.'
    acceptance_criteria:
      - 'git diff --name-only no muestra apps/api/package-lock.json ni apps/web/package-lock.json modificados'
      - 'apps/api/package.json y apps/web/package.json mantienen exactamente las mismas dependencias que antes del cambio'
  - id: RNF-02
    title: Compatibilidad hacia atras de GET /health
    category: non-functional
    priority: must-have
    description: 'GET /health de apps/api no cambia su contrato existente (status, uptimeHuman); GET /api/version es un endpoint nuevo e independiente.'
    acceptance_criteria:
      - 'GET /health sigue respondiendo status y uptimeHuman sin cambios de forma'
  - id: RNF-03
    title: Sin nuevas vulnerabilidades de alta severidad
    category: non-functional
    priority: must-have
    description: 'npm audit --audit-level=high sigue en 0 vulnerabilidades en apps/api y apps/web tras el cambio.'
    acceptance_criteria:
      - 'npm audit --audit-level=high en apps/api termina sin hallazgos high/critical'
      - 'npm audit --audit-level=high en apps/web termina sin hallazgos high/critical'
```
