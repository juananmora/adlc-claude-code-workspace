import { expect, test } from "@playwright/test";
import { collectConsoleErrors } from "./helpers/console-errors";

/**
 * Criterio app-version (show-app-version, iter-15), RF-03:
 * - AC-01: si GET /api/version falla, no responde o tarda demasiado, el
 *   footer muestra «Versión no disponible».
 * - AC-02: el resto de la página se renderiza y funciona con normalidad,
 *   sin errores nuevos en consola.
 *
 * El footer es un server component: la llamada a fetchVersion() ocurre en
 * el servidor Next.js, no en el navegador, así que `page.route(...)` no
 * la intercepta. Para simular "API caída" de verdad (equivalente al
 * `docker compose stop api` del plan, no disponible en este entorno — ver
 * AVISO en el reporte) se levanta esta instancia local de `apps/web` con
 * `NEXT_PUBLIC_API_BASE_URL`/`API_BASE_URL_INTERNAL` apuntando a un puerto
 * sin nada escuchando, para que el fetch del servidor falle con
 * ECONNREFUSED igual que si la API estuviera parada.
 */

test.describe("footer - versión (app-version, degradación RF-03)", () => {
  test("AC-01/AC-02 el footer muestra «Versión no disponible» si la API no responde, sin romper el resto de la página", async ({
    page,
  }) => {
    const consoleErrors = collectConsoleErrors(page);

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    const versionText = page.getByTestId("app-version");
    await expect(versionText).toHaveText("Versión no disponible");

    // El resto de la página sigue siendo funcional.
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.screenshot({ path: "../../reports/iter-15/e2e/ac-03.png", fullPage: true });

    expect(consoleErrors.errors, `errores: ${consoleErrors.errors.join("\n")}`).toEqual([]);
    expect(consoleErrors.pageErrors.map((e) => e.message)).toEqual([]);
  });
});
