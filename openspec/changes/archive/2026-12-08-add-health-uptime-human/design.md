# Design — add-health-uptime-human

## Context

`apps/api` fija todas sus dependencias actuales con rango `^` (ver
`apps/api/package.json`: `fastify`, `@fastify/cors`, `@fastify/sensible`).
El intent pide expresamente una dependencia nueva en **versión exacta** para
que SonarCloud y Snyk tengan un objeto real que auditar en
`package.json`/`package-lock.json`. Esto es una excepción deliberada al
patrón `^` del resto del `package.json`, no un cambio de convención general.

## Goals / Non-Goals

**Goals:**
- Añadir `ms` como dependencia de producción de `apps/api`, en versión exacta.
- Exponer `uptimeHuman` en `GET /health` sin romper el contrato existente.
- Cambio mínimo: un endpoint, una dependencia, un test actualizado.

**Non-Goals:**
- No se añade un endpoint `/health` versionado ni un contrato OpenAPI.
- No se toca `apps/web` ni ningún otro endpoint de `apps/api`.
- No se cambia la política de versionado (`^`) del resto de dependencias.

## Decisions

- **Versión exacta de `ms`**: se instala con `npm install ms@<última versión
  estable> --save-exact` dentro de `apps/api`, de forma que
  `apps/api/package.json` quede con `"ms": "<x.y.z>"` (sin `^`/`~`) y
  `apps/api/package-lock.json` se actualice por el propio `npm install` —
  cumple RF-01 y da a los sensores de SonarCloud/Snyk un cambio real que
  auditar. Alternativa descartada: fijar la versión a mano editando el JSON
  sin ejecutar `npm install` — se descarta porque no soluciona `package-lock.json`.
- **Cálculo de `uptimeHuman`**: `ms(Math.round(process.uptime() * 1000))`
  en el propio handler de `/health` (`apps/api/src/app.ts`), sin extraer un
  servicio o módulo nuevo — el cambio es de una línea y no justifica más
  indirección. Alternativa descartada: formatear el uptime a mano (horas,
  minutos) sin la librería — se descarta porque el intent exige usar `ms`.
- **Campo nuevo, no reemplazo**: `uptimeHuman` se añade junto a `status`;
  `status` no cambia de nombre ni de valor, para no romper RNF-03.

## Risks / Trade-offs

- [La versión exacta de `ms` puede quedar desactualizada frente a futuras
  versiones, al no llevar `^`] → Mitigación: es una dependencia de bajísimo
  riesgo (sin dependencias transitivas, muy estable); el propio intent pide
  esta fijación para fines de prueba de sensores. Responsable: humano en
  gate G2 (aprobación de spec y criterios).
- [`npm install` dentro de `apps/api` podría arrastrar cambios no deseados en
  otras entradas de `package-lock.json` si el lockfile raíz usa workspaces]
  → Mitigación: la fase de construcción revisa `git diff -- apps/api/package-lock.json`
  y confirma que solo aparece la entrada de `ms` (y sus dependencias, si las
  tuviera) antes de dar RF-01 por cumplido. Responsable: agente ejecutor de
  construcción + verify-report (Fase 8).

## Migration Plan

No aplica: no hay datos ni despliegue que migrar. El campo `uptimeHuman` es
aditivo y no requiere coordinación con consumidores existentes.
