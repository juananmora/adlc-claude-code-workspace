# app-version Specification

## Purpose

`app-version` expone la versión en ejecución de `catalog-viewer` (nombre,
versión semántica y commit corto) por API y la muestra en el pie de toda la
web, para que usuarios y soporte identifiquen qué build están viendo sin
depender de logs ni despliegues.

## Requirements

### Requirement: RF-01 `GET /api/version` responde name, version y commit

`apps/api` SHALL exponer `GET /api/version`, que responde `200` con un cuerpo
JSON con los campos `name` y `version` leídos de `apps/api/package.json`, y
`commit` con el hash corto de git cuando esté disponible en build o runtime,
o el literal `"dev"` cuando no lo esté.

#### Scenario: AC-01 Respuesta 200 con los tres campos

- **GIVEN** la aplicación `apps/api` arrancada
- **WHEN** un cliente hace `GET /api/version`
- **THEN** la respuesta HTTP es `200` e incluye `name`, `version` y `commit`
- Validación: `apps/api/tests/version.test.ts` (`describe("GET /api/version")`) + `npm test` en `apps/api`.

#### Scenario: AC-02 `name` y `version` coinciden con package.json

- **GIVEN** `apps/api/package.json` con sus campos `name` y `version` actuales
- **WHEN** se consulta `GET /api/version`
- **THEN** `name` y `version` de la respuesta son exactamente los de ese `package.json`
- Validación: `apps/api/tests/version.test.ts` comparando contra `apps/api/package.json` (`JSON.parse`).

#### Scenario: AC-03 `commit` es el hash corto de git cuando hay metadatos disponibles

- **GIVEN** el proceso de `apps/api` arrancado dentro de un checkout de git con historial
- **WHEN** se consulta `GET /api/version`
- **THEN** `commit` es el hash corto (7 caracteres hexadecimales) del commit actual
- Validación: `apps/api/tests/version.test.ts` comparando contra `git rev-parse --short HEAD`.

#### Scenario: AC-04 `commit` degrada a `"dev"` sin metadatos de git

- **GIVEN** `apps/api` arrancado sin carpeta `.git` accesible ni variable de entorno con el commit
- **WHEN** se consulta `GET /api/version`
- **THEN** `commit` es el literal `"dev"` y la respuesta sigue siendo `200`
- Validación: `apps/api/tests/version.test.ts` simulando ausencia de metadatos de git (mock/entorno sin `.git`).

### Requirement: RF-02 El footer muestra la versión en todas las páginas

El footer `IronDeckFooter` de `apps/web`, renderizado en todas las páginas vía
`app/layout.tsx`, SHALL consumir `GET /api/version` y mostrar el texto
«Versión X.Y.Z (commit)» con los valores `version` y `commit` de esa
respuesta.

#### Scenario: AC-01 Formato literal del texto

- **GIVEN** `GET /api/version` respondiendo `version: "X.Y.Z"` y `commit: "abc1234"`
- **WHEN** se renderiza `IronDeckFooter`
- **THEN** el footer muestra el texto «Versión X.Y.Z (abc1234)»
- Validación: `apps/web/components/iron-deck-footer.tsx` (inspección del render) + verificación manual en navegador (`npm run dev` en `apps/web` con `apps/api` arrancado, inspección del pie en cualquier ruta).

#### Scenario: AC-02 El footer aparece en todas las rutas

- **GIVEN** la aplicación `apps/web` arrancada con `app/layout.tsx` sin modificar su composición de layout
- **WHEN** se navega a distintas rutas de `apps/web` (home, catálogos de consolas, tours, discos, juegos)
- **THEN** el footer con la versión aparece en todas ellas, no solo en una
- Validación: `apps/web/app/layout.tsx` (inspección: `IronDeckFooter` se renderiza una sola vez a nivel de layout raíz) + verificación manual navegando varias rutas.

### Requirement: RF-03 Degradación elegante del footer si la API no responde

Si `GET /api/version` falla, no responde o tarda demasiado, el footer SHALL
mostrar el texto «Versión no disponible» y el resto de la página SHALL
renderizarse y funcionar con normalidad, sin excepciones de render ni errores
nuevos en la consola del navegador.

#### Scenario: AC-01 Mensaje de fallback ante error o timeout

- **GIVEN** `GET /api/version` respondiendo con error, no respondiendo o `apps/api` caído
- **WHEN** se renderiza `IronDeckFooter`
- **THEN** el footer muestra el texto literal «Versión no disponible»
- Validación: `apps/web/components/iron-deck-footer.tsx` (inspección del manejo de error) + verificación manual deteniendo `apps/api` y recargando `apps/web`.

#### Scenario: AC-02 Sin excepciones de render ni errores nuevos en consola

- **GIVEN** el escenario anterior (API caída o sin respuesta)
- **WHEN** se carga cualquier página de `apps/web`
- **THEN** la página se renderiza completa, es interactiva, y la consola del navegador no muestra errores nuevos atribuibles a este cambio
- Validación: inspección manual de la consola del navegador (DevTools) en `apps/web` con `apps/api` detenido, en al menos una ruta.

### Requirement: RNF-01 Endpoint de solo lectura sin autenticación ni caché

`GET /api/version` SHALL ser de solo lectura, sin autenticación, sin cabeceras
de caché HTTP ni versionado de API (prefijo `/v1` u otro), y SHALL no degradar
el tiempo de respuesta percibido del resto de rutas de `apps/api`.

#### Scenario: AC-01 Sin autenticación ni versionado en la ruta

- **GIVEN** la ruta registrada `GET /api/version`
- **WHEN** se inspecciona su definición y se invoca sin cabeceras de autenticación
- **THEN** responde `200` sin exigir autenticación y su path no lleva prefijo de versión de API
- Validación: `apps/api/src/app.ts` (o el módulo de ruta registrado) — inspección + `curl -i http://localhost:<puerto>/api/version` sin cabeceras extra.

### Requirement: RNF-02 Obtención del commit no debe romper build ni arranque

La lógica que obtiene el commit corto SHALL degradar a `"dev"` sin lanzar
excepción cuando no hay metadatos de git disponibles (por ejemplo, una imagen
Docker sin carpeta `.git`), sin fallar el build ni el arranque de `apps/api`.

#### Scenario: AC-01 Arranque correcto sin carpeta `.git`

- **GIVEN** un entorno de ejecución de `apps/api` sin carpeta `.git` accesible
- **WHEN** se arranca la aplicación (`npm run build` seguido de `npm start`, o `npm run dev`)
- **THEN** el build y el arranque terminan sin error, y `GET /api/version` responde `200` con `commit: "dev"`
- Validación: `apps/api/tests/version.test.ts` (mock de ausencia de `.git`) + verificación manual ejecutando `npm run build && npm start` en `apps/api` desde una copia del directorio sin `.git`.
