# Proposal: Footer con versión visible de la aplicación

Slug: show-app-version

## Why

Usuarios y el equipo de soporte no pueden identificar qué versión de `catalog-viewer`
están usando: al reportar un problema no se sabe si ya trae una corrección, y en
preview no se sabe qué commit se está viendo. Esto alarga el triage de incidencias.
Se necesita un endpoint de versión en la API y su visualización en el pie de todas
las páginas de la web.

## What Changes

- **RF-01**: `apps/api` expone `GET /api/version`, que responde `200` con
  `name` y `version` leídos de `apps/api/package.json`, y `commit` con el hash
  corto de git si está disponible en build/runtime, o el literal `"dev"` si no.
- **RF-02**: El footer de `apps/web` (`IronDeckFooter`, presente en todas las
  páginas vía `app/layout.tsx`) obtiene los datos de `GET /api/version` y
  muestra el texto «Versión X.Y.Z (commit)» con esos valores.
- **RF-03**: Si la petición a `GET /api/version` falla o no responde (error,
  timeout, 5xx), el footer muestra «Versión no disponible» en su lugar y el
  resto de la página se renderiza y funciona con normalidad (sin excepciones
  de render ni errores nuevos en consola del navegador).
- **RNF-01**: El endpoint no añade autenticación, caché ni versionado de API;
  es de solo lectura y no debe degradar el tiempo de respuesta percibido del
  resto de rutas de `apps/api`.
- **RNF-02**: La obtención del commit no debe fallar el build ni el arranque
  de `apps/api` cuando no hay metadatos de git disponibles (p. ej. imagen
  Docker sin carpeta `.git`): debe degradar a `"dev"` sin lanzar excepción.

## Capabilities

### New Capabilities

- `app-version`: nueva capability — expone el contrato de `GET /api/version`
  (name/version/commit) y el comportamiento de presentación y degradación
  elegante del footer que lo consume. No existe hoy en `openspec/specs/` ni en
  `specs/areas/`; se crea su delta en
  `openspec/changes/show-app-version/specs/app-version/spec.md`.

### Modified Capabilities

(ninguna — no se reutiliza `api-health` porque su contrato es `GET /health`
para monitoring/liveness, distinto en propósito y payload de `GET /api/version`,
que es de identificación de build para humanos)

## Impact

- **Código**: `apps/api/src/routes/` (nueva ruta `version.ts`), `apps/api/src/app.ts`
  (registro de la ruta), `apps/api/package.json` (fuente de `name`/`version`),
  posible script/metadata de build para el commit corto (git describe/rev-parse
  o variable de entorno inyectada en build Docker). `apps/web/lib/` (cliente
  fetch del endpoint, con el mismo patrón `resolveApiBase()` de DEC-005/DEC-006),
  `apps/web/components/iron-deck-footer.tsx` (consumo + fallback).
- **APIs**: una ruta nueva, de solo lectura, sin breaking changes sobre rutas
  existentes.
- **Datos**: ninguno persistente; lectura de `package.json` y metadata de git/env
  en tiempo de arranque o build.
- **Dependencias**: ninguna dependencia npm nueva prevista (usar `child_process`
  o variable de entorno para el commit); a confirmar en diseño/construcción.
- **Usuarios**: todos los visitantes del portal (footer visible siempre) y el
  equipo de soporte (triage con `name`/`version`/`commit`).
- **Despliegue**: el pipeline/Dockerfile de `apps/api` debe poder inyectar el
  commit corto en build o runtime; si no lo hace, el fallback `"dev"` cubre
  ese caso sin bloquear el despliegue.
