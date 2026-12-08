## Skills ejecutadas
- Skill(skill: "create-catalog-ui") → aplicada (patrón `resolveApiBase()` para clientes HTTP server-safe, componentes server por defecto, verificación manual con `npm run dev` + `npm run build`).

# Frontend — footer con versión (show-app-version, iter-15)

Stage `adlc-frontend`, fase 6 (ejecución delegada) del flujo ADLC. Alcance:
tareas 2.1 y 2.2 de `openspec/changes/show-app-version/tasks.md`, contra el
delta de spec `openspec/changes/show-app-version/specs/app-version/spec.md`
(requisitos RF-02 y RF-03), consumiendo el contrato `GET /api/version`
entregado por [[adlc-backend]] y el plan de [[adlc-plan]].

## Spec

No ha hecho falta tocar el delta `app-version`: el alcance implementado
(RF-02, RF-03) coincide exactamente con lo especificado — footer que muestra
«Versión X.Y.Z (commit)» desde `GET /api/version`, o «Versión no disponible»
si la llamada falla, sin romper el resto de la página. No hay requisito nuevo,
modificado ni eliminado.

## Archivos creados/modificados

- **Creado** `apps/web/lib/version-api.ts`: `fetchVersion()` llama a
  `GET /api/version` vía `resolveApiBase()` (mismo patrón que
  `apps/web/lib/api.ts`, DEC-005/DEC-006), con `cache: "no-store"`. Nunca
  lanza: ante `!res.ok`, respuesta sin `version`/`commit` o excepción
  (timeout, conexión rechazada), devuelve `null`.
- **Modificado** `apps/web/components/iron-deck-footer.tsx`: pasó de función
  síncrona a **server component async** (`export async function
  IronDeckFooter()`) que llama a `fetchVersion()` en cada render y pinta
  «Versión X.Y.Z (commit)» en un `<p data-testid="app-version">`, o «Versión
  no disponible» si `fetchVersion()` devolvió `null`. Se mantiene intacto el
  resto del markup (wordmark IRON DECK, copyright) — sin tocar su
  composición de layout raíz, `app/layout.tsx` no cambia.

No hizo falta tocar ningún `layout.tsx` de área (`(main)`, `about`, `albums`,
`consoles`, `games`, `tours`): todos ya montan `<IronDeckFooter />` una sola
vez, así que el footer con versión aparece en todas las rutas sin cambios
adicionales (RF-02, AC-02).

## Descripción visual

Footer sin cambios de layout: misma franja negra con borde superior hueso
fino. Entre el wordmark "IRON DECK · Demo · 2026" y la línea de copyright se
añade una línea central (mismo tracking/mono uppercase que el resto del
footer) con el texto de versión. Verificado manualmente:

- Con `apps/api` arrancado: `Versión 0.1.0 (a0a5dbb)` en `/consoles` y `/`.
- Con `apps/api` detenido: `Versión no disponible` en las mismas rutas, HTTP
  200 en ambas, sin que la petición rota afecte al resto del render.

## Resultado de validación

```
cd apps/web
npx tsc --noEmit -p tsconfig.json   → sin errores
npm run lint                        → "✔ No ESLint warnings or errors"
npm run build                       → compila; 14 rutas, todas dinámicas (ƒ)
```

Verificación manual end-to-end (no hay test runner en `apps/web` — ver Notas
de proceso del delta de criterios):

- `apps/api` build (`npm run build`) + arranque (`node dist/server.js`) en
  `127.0.0.1:4010` → `curl -i /api/version` → `200` con
  `{"name":"api","version":"0.1.0","commit":"a0a5dbb"}`.
- `apps/web` (`npm run dev`, `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:4010`)
  en `127.0.0.1:3010`:
  - API arriba: `/consoles` y `/` renderizan `Versión 0.1.0 (a0a5dbb)`.
  - API detenida (`pkill`): `/consoles` y `/` siguen respondiendo `200` y
    muestran `Versión no disponible` — sin excepción de render.
- Procesos de verificación detenidos y limpiados al terminar (no quedan
  procesos `node`/`next` en background).

## `data-testid` expuestos para QA

- `data-testid="app-version"` en el `<p>` del footer que contiene el texto de
  versión o el fallback — permite a `qa-engineer` hacer
  `getByTestId("app-version")` y comprobar el texto exacto en ambos casos
  (con/sin API), en cualquier ruta.

## Verificación de `resolveApiBase()`

`fetchVersion()` en `apps/web/lib/version-api.ts` importa y usa
`resolveApiBase()` de `apps/web/lib/api.ts` — el único punto de resolución de
base URL, igual que el resto de clientes del área (`fetchProducts`,
`fetchProductById`). No hay ningún `localhost:4000` ni
`process.env.NEXT_PUBLIC_API_BASE_URL` hardcodeado fuera de ese módulo.

## Pendiente / coordinación

- `qa-engineer` (3.1, 3.2): tests + build completos de `apps/api` y smoke
  contra Docker real (con `commit: "dev"` por ausencia de `.git` en la
  imagen).
- `security-engineer` (4.1) y `reviewer` (5.1): gates pendientes, sin cambios
  de mi parte que los bloqueen (sin dependencias npm nuevas, sin auth, sin
  datos sensibles expuestos).

```tareas
2.1: hecha — apps/web/lib/version-api.ts creado, usa resolveApiBase(), tsc/lint en verde
2.2: hecha — iron-deck-footer.tsx async consume fetchVersion(), verificado manualmente con API arriba/abajo (200 + texto correcto en ambos casos)
```
