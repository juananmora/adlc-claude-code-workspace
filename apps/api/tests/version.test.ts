import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";
import { getGitCommit } from "../src/routes/version.js";

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({
    config: {
      port: 0,
      host: "127.0.0.1",
      corsOrigin: ["http://localhost:3000"],
      nodeEnv: "test",
    },
    logger: false,
  });
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

const packageJson = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf-8"),
) as { name: string; version: string };

describe("GET /api/version", () => {
  it("returns 200 with name, version and commit", async () => {
    const res = await app.inject({ method: "GET", url: "/api/version" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { name: string; version: string; commit: string };
    expect(body).toHaveProperty("name");
    expect(body).toHaveProperty("version");
    expect(body).toHaveProperty("commit");
  });

  it("returns name and version matching package.json", async () => {
    const res = await app.inject({ method: "GET", url: "/api/version" });
    const body = res.json() as { name: string; version: string; commit: string };
    expect(body.name).toBe(packageJson.name);
    expect(body.version).toBe(packageJson.version);
  });

  it("returns the short git commit hash when .git metadata is available", async () => {
    const expectedCommit = execSync("git rev-parse --short HEAD").toString().trim();
    const res = await app.inject({ method: "GET", url: "/api/version" });
    const body = res.json() as { name: string; version: string; commit: string };
    expect(body.commit).toBe(expectedCommit);
    expect(body.commit).toMatch(/^[0-9a-f]{7,}$/);
  });

  it("does not require authentication headers", async () => {
    const res = await app.inject({ method: "GET", url: "/api/version" });
    expect(res.statusCode).toBe(200);
  });
});

describe("getGitCommit", () => {
  it("returns the short git commit hash via the real execSync", () => {
    const commit = getGitCommit();
    expect(commit).toMatch(/^[0-9a-f]{7,}$/);
  });

  it('degrades to "dev" when git metadata is unavailable (no .git / execSync fails)', () => {
    const failingExec = (() => {
      throw new Error("fatal: not a git repository");
    }) as unknown as typeof execSync;
    const commit = getGitCommit(failingExec);
    expect(commit).toBe("dev");
  });
});
