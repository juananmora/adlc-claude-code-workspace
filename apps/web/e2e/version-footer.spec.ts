import { expect, test } from "@playwright/test";
import { collectConsoleErrors } from "./helpers/console-errors";

/**
 * Criterios app-version (show-app-version, iter-15), RF-02:
 * - AC-01: el footer muestra «Versión X.Y.Z (commit)» con los valores de
 *   GET /api/version.
 * - AC-02: el footer con versión aparece en varias rutas distintas.
 *
 * Corre contra el entorno de preview (Docker ya en marcha, API real sin
 * `.git` en la imagen → commit "dev" por RNF-02). baseURL via
 * PLAYWRIGHT_BASE_URL para la web; `GET /api/version` se consulta contra
 * `PLAYWRIGHT_API_BASE_URL` (apps/api corre en un host/puerto distinto al
 * de apps/web, sin proxy entre ambos).
 */

const apiBaseUrl = process.env.PLAYWRIGHT_API_BASE_URL ?? "http://localhost:4000";

test.describe("footer - versión (app-version, happy path)", () => {
  test("AC-01 el footer muestra «Versión X.Y.Z (commit)» en home, con los valores de GET /api/version", async ({
    page,
    request,
  }) => {
    const consoleErrors = collectConsoleErrors(page);

    const apiRes = await request.get(`${apiBaseUrl}/api/version`);
    expect(apiRes.ok()).toBeTruthy();
    const apiBody = (await apiRes.json()) as { name: string; version: string; commit: string };
    expect(apiBody).toHaveProperty("name");
    expect(apiBody).toHaveProperty("version");
    expect(apiBody).toHaveProperty("commit");

    await page.goto("/");

    const versionText = page.getByTestId("app-version");
    await expect(versionText).toBeVisible();
    await expect(versionText).toHaveText(`Versión ${apiBody.version} (${apiBody.commit})`);

    await page.screenshot({ path: "../../reports/iter-15/e2e/ac-01.png", fullPage: true });

    expect(consoleErrors.errors, `errores: ${consoleErrors.errors.join("\n")}`).toEqual([]);
    expect(consoleErrors.pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("AC-02 el footer con versión aparece en varias rutas distintas (consoles, tours)", async ({ page }) => {
    for (const path of ["/", "/consoles", "/tours"]) {
      await page.goto(path);
      const versionText = page.getByTestId("app-version");
      await expect(versionText).toBeVisible();
      await expect(versionText).not.toHaveText("");
    }
    await page.screenshot({ path: "../../reports/iter-15/e2e/ac-02.png", fullPage: true });
  });
});
