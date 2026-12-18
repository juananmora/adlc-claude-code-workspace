import { fetchVersion } from "@/lib/version-api";

/**
 * Footer global IRON DECK.
 *
 * Tono ceniza, fondo negro, border-top fino blanco hueso. Wordmark
 * pequeño + línea "DEMO · 2026". Mantiene el aviso "no es una tienda
 * real" sin mencionar la marca anterior.
 *
 * Server component (RF-02 de app-version): obtiene `GET /api/version` en
 * cada render vía `fetchVersion()` y muestra «Versión X.Y.Z (commit)». Si
 * la llamada falla, no responde o tarda demasiado, `fetchVersion()` devuelve
 * `null` y el footer muestra «Versión no disponible» (RF-03) sin romper el
 * render del resto de la página.
 */
export async function IronDeckFooter() {
  const appVersion = await fetchVersion();

  return (
    <footer
      id="contacto"
      className="mt-16 border-t border-[var(--iron-bone)]/15 bg-[#0a0a0a] py-10"
    >
      <div className="container flex flex-col gap-3 text-xs uppercase tracking-[0.28em] text-stone-500 md:flex-row md:items-center md:justify-between">
        <div className="flex items-baseline gap-0 [font-family:var(--font-metal)]">
          <span className="font-black text-[var(--iron-red)]">M</span>
          <span className="font-black text-[var(--iron-bone)]">
            ASTER&nbsp;OF&nbsp;THE&nbsp;PUPPETS
          </span>
          <span className="ml-4 tracking-[0.32em]">Demo &middot; 2026</span>
        </div>
        <p data-testid="app-version" className="tracking-[0.24em]">
          {appVersion
            ? `Versión ${appVersion.version} (${appVersion.commit})`
            : "Versión no disponible"}
        </p>
        <p className="tracking-[0.24em]">
          &copy; {new Date().getFullYear()} MASTER OF THE PUPPETS &mdash; No es una tienda real.
        </p>
      </div>
    </footer>
  );
}
