import { expect, test } from "@playwright/test";
import { collectConsoleErrors } from "./helpers/console-errors";

/**
 * Criterios: version-info (show-deployed-version, iter-15), RF-02/RF-03/RF-05.
 *
 * El footer global (`apps/web/components/iron-deck-footer.tsx`) está montado
 * en los 6 layouts existentes (`app/(main)`, `app/about`, `app/albums`,
 * `app/consoles`, `app/games`, `app/tours`). Recorremos una ruta de cada uno.
 *
 * Caso API-ok: la API real (arrancada en :4000) responde 200 y el footer
 * muestra «Versión X.Y.Z (commit)».
 * Caso API-caída: interceptamos `GET /api/version` con `page.route` y la
 * hacemos fallar (abort); el footer debe degradar a «Versión no disponible»
 * sin romper el resto de la página (header/nav siguen operativos).
 *
 * NOTA (qa-engineer, iter-15): al escribir este test, el footer
 * (`apps/web/components/iron-deck-footer.tsx`) todavía NO consulta
 * `GET /api/version` (tareas 2.1/2.2 de `tasks.md` pendientes de
 * frontend-engineer) — es puramente estático. Este spec se escribe contra
 * el contrato de RF-02/RF-03 y se espera en ROJO hasta que el footer
 * implemente el fetch; no se elimina ni se suaviza la aserción para
 * maquillar el resultado.
 */

const ROUTES: Array<{ path: string; layout: string }> = [
  { path: "/", layout: "app/(main)" },
  { path: "/about", layout: "app/about" },
  { path: "/albums", layout: "app/albums" },
  { path: "/consoles", layout: "app/consoles" },
  { path: "/games", layout: "app/games" },
  { path: "/tours", layout: "app/tours" },
];

test.describe("footer versión — API respondiendo", () => {
  for (const { path, layout } of ROUTES) {
    test(`${path} (${layout}) muestra «Versión X.Y.Z (commit)» en el footer`, async ({
      page,
    }) => {
      const consoleErrors = collectConsoleErrors(page);

      await page.goto(path);

      const footer = page.locator("footer");
      await expect(footer).toBeVisible();

      // Patrón: "Versión 0.1.0 (abc1234)" o "Versión 0.1.0 (dev)".
      await expect(footer).toContainText(/Versión\s+\d+\.\d+\.\d+\s+\([a-z0-9]+\)/i, {
        timeout: 10_000,
      });

      expect(consoleErrors.errors, `errores: ${consoleErrors.errors.join("\n")}`).toEqual([]);
      expect(consoleErrors.pageErrors.map((e) => e.message)).toEqual([]);
    });
  }
});

test.describe("footer versión — API caída", () => {
  test("home con GET /api/version fallando muestra «Versión no disponible» y el resto de la página sigue operativa", async ({
    page,
  }) => {
    // Interceptamos cualquier petición a /api/version (o /version según
    // cómo resuelva resolveApiBase()) y la abortamos para simular caída.
    await page.route(/\/api\/version(\?.*)?$/, (route) => route.abort("failed"));
    await page.route(/:4000\/version(\?.*)?$/, (route) => route.abort("failed"));

    await page.goto("/");

    const footer = page.locator("footer");
    await expect(footer).toBeVisible();
    await expect(footer).toContainText(/Versión no disponible/i, { timeout: 10_000 });

    // El resto de la página sigue operativo: header + navegación interactivos.
    const nav = page.getByRole("navigation", { name: /Principal/i });
    await expect(nav).toBeVisible();
    const consolesLink = nav.getByRole("link", { name: "Consolas" });
    await expect(consolesLink).toBeVisible();
    await consolesLink.click();
    await expect(page).toHaveURL(/\/consoles$/);
  });
});
