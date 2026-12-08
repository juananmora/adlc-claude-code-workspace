# Design — show-deployed-version

Slug: show-deployed-version

## Context

`apps/api/Dockerfile` construye con `COPY . .` sobre el contexto de build
pero no incluye `.git` (no está en el `WORKDIR` final, y el `.dockerignore`
del repo excluye artefactos de desarrollo); en contenedor, `git rev-parse
--short HEAD` no tendrá repositorio accesible. Hoy no existe ninguna variable
de entorno de commit en `apps/api/Dockerfile`, `docker-compose*` ni en el
resto del repo (`grep GIT_` no encontró nada). El PRD (`adlc-prd`) deja
explícitamente abierto el mecanismo exacto: "variable de entorno inyectada en
build/despliegue... o `git rev-parse --short HEAD` si el repositorio Git está
accesible", documentada pero "no obligatoria para que el endpoint funcione".

## Goals / Non-Goals

**Goals:**
- Fijar el nombre de la variable de entorno y el orden de prioridad de
  fuentes para que `GET /api/version` (RF-01) sea determinista e
  implementable sin ambigüedad.
- Mantener el contrato RNF-01 (sin dependencias nuevas): toda la lógica usa
  `process.env` y, como mucho, `child_process.execSync` (módulo nativo de
  Node) para el fallback de `git rev-parse`.

**Non-Goals:**
- No se modifica `apps/api/Dockerfile` ni los workflows de CI/CD para
  inyectar la variable en build; eso queda fuera de esta iteración (el
  contrato exige degradar a `"dev"` cuando no está presente, lo cual cubre
  el caso del contenedor tal como existe hoy).
- No se cambia `apps/api/Dockerfile` para copiar `.git` (aumentaría el
  tamaño de la imagen — límite <300 MB fijado en `deployment-docker` — y es
  un patrón desaconsejado).

## Decisions

- **Nombre de la variable:** `GIT_COMMIT`. Es el nombre más común en
  plataformas de CI (Jenkins, muchas de contenedores) y no colisiona con
  ninguna variable ya usada en el repo (`grep GIT_` vacío). Se documenta en
  el endpoint y en el README de `apps/api` como opcional.
- **Orden de prioridad de fuentes de commit** (de mayor a menor prioridad):
  1. `process.env.GIT_COMMIT` si está definida y no vacía → se usa tal cual
     (se asume que quien la inyecta ya la recorta a formato corto).
  2. Si no, se intenta `git rev-parse --short HEAD` (vía
     `child_process.execSync`, con `cwd` en la raíz del repo) envuelto en
     `try/catch`.
  3. Si ambas fallan (variable ausente y el comando Git lanza error o no
     existe el binario), se devuelve el literal `"dev"`.
  - Esto cubre tanto el entorno de desarrollo local (sin variable, con
    `.git` accesible → hash real) como el contenedor de producción (sin
    variable, sin `.git` → `"dev"`), satisfaciendo RF-01/AC-02 y AC-03 sin
    código condicional por entorno.
- **Sin caché de proceso:** el cálculo se hace en cada petición a
  `GET /api/version` (no es un endpoint de alto tráfico); evita tener que
  invalidar un valor cacheado si la variable de entorno cambiase en caliente
  (no aplica en este despliegue, pero simplifica el razonamiento).

## Risks / Trade-offs

- [Ejecutar `git rev-parse` en cada petición tiene un coste de proceso
  externo] → Mitigación: el endpoint no es de alto tráfico (consulta
  humana/footer, no en el hot path de catálogo); si se observara impacto,
  cachear el valor computado en memoria de proceso en una iteración futura.
  Responsable: quien revise el perf gate si surgiera evidencia.
- [`GIT_COMMIT` no se inyecta hoy en ningún pipeline de build] → Mitigación:
  aceptado como Non-Goal; el endpoint degrada a `"dev"` de forma segura
  (cumple el contrato del PRD). Inyectarla en `Dockerfile`/CI queda como
  trabajo futuro fuera de esta iteración. Responsable: persona en el gate
  G2 al aprobar este alcance.

## Open Questions

(ninguna; el mecanismo queda fijado arriba sin bloquear la construcción)
