import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type { FastifyInstance, FastifyPluginAsync } from "fastify";

interface PackageJson {
  name: string;
  version: string;
}

// apps/api/package.json, relativo a este archivo (src/routes/ o dist/routes/):
// un nivel hasta src|dist, otro hasta la raíz de apps/api.
const packageJsonPath = path.join(fileURLToPath(new URL(".", import.meta.url)), "..", "..", "package.json");

function readPackageInfo(): PackageJson {
  const raw = readFileSync(packageJsonPath, "utf-8");
  const parsed = JSON.parse(raw) as PackageJson;
  return { name: parsed.name, version: parsed.version };
}

/**
 * Resuelve el commit corto desplegado, por orden de prioridad (ver design.md
 * de show-deployed-version):
 *   1. process.env.GIT_COMMIT, si está definida y no vacía.
 *   2. `git rev-parse --short HEAD`, si el repositorio Git está accesible.
 *   3. El literal "dev" si ninguna de las anteriores está disponible.
 * Nunca lanza: cualquier fallo en 1-2 degrada al siguiente paso.
 */
function resolveCommit(): string {
  const fromEnv = process.env.GIT_COMMIT?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  try {
    return execSync("git rev-parse --short HEAD", {
      cwd: path.dirname(packageJsonPath),
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
}

export const versionRoutes: FastifyPluginAsync = async (app: FastifyInstance) => {
  app.get("/api/version", async () => {
    const { name, version } = readPackageInfo();
    return { name, version, commit: resolveCommit() };
  });
};
