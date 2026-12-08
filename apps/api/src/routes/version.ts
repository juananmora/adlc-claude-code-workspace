import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FastifyInstance, FastifyPluginAsync } from "fastify";

const moduleDir = dirname(fileURLToPath(import.meta.url));
// src/routes/version.ts (dev/tests) o dist/routes/version.js (build): ambos
// quedan dos niveles por debajo de la raíz de apps/api, donde vive package.json.
const packageJsonPath = join(moduleDir, "../../package.json");

interface PackageMeta {
  name: string;
  version: string;
}

function readPackageMeta(): PackageMeta {
  const raw = readFileSync(packageJsonPath, "utf-8");
  const parsed = JSON.parse(raw) as { name: string; version: string };
  return { name: parsed.name, version: parsed.version };
}

/**
 * Resuelve el hash corto del commit actual con `git rev-parse --short HEAD`.
 * Degrada a "dev" ante cualquier error (sin carpeta .git, git no disponible,
 * imagen Docker de runtime sin metadatos, etc.) sin lanzar excepción.
 * `execFn` es inyectable para simular esa ausencia en tests.
 */
export function getGitCommit(execFn: typeof execSync = execSync): string {
  try {
    return execFn("git rev-parse --short HEAD", {
      cwd: moduleDir,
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
    const { name, version } = readPackageMeta();
    const commit = getGitCommit();
    return { name, version, commit };
  });
};
