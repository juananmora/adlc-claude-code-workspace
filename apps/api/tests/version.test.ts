import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";
import packageJson from "../package.json" with { type: "json" };

let app: FastifyInstance;
const originalGitCommit = process.env.GIT_COMMIT;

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

beforeEach(() => {
  delete process.env.GIT_COMMIT;
});

afterEach(() => {
  if (originalGitCommit === undefined) {
    delete process.env.GIT_COMMIT;
  } else {
    process.env.GIT_COMMIT = originalGitCommit;
  }
});

describe("GET /api/version", () => {
  it("returns 200 with name and version from package.json", async () => {
    const res = await app.inject({ method: "GET", url: "/api/version" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { name: string; version: string; commit: string };
    expect(body.name).toBe(packageJson.name);
    expect(body.version).toBe(packageJson.version);
    expect(typeof body.commit).toBe("string");
    expect(body.commit.length).toBeGreaterThan(0);
  });

  it("returns the GIT_COMMIT env var when it is set", async () => {
    process.env.GIT_COMMIT = "abc1234";
    const res = await app.inject({ method: "GET", url: "/api/version" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { commit: string };
    expect(body.commit).toBe("abc1234");
  });

  it("falls back to dev when no commit source is available", async () => {
    delete process.env.GIT_COMMIT;
    const originalPath = process.env.PATH;
    try {
      // Sin GIT_COMMIT y sin binario `git` resoluble, no hay ninguna fuente
      // de commit disponible: el endpoint debe degradar a "dev" sin error.
      process.env.PATH = "";
      const res = await app.inject({ method: "GET", url: "/api/version" });
      expect(res.statusCode).toBe(200);
      const body = res.json() as { commit: string };
      expect(body.commit).toBe("dev");
    } finally {
      process.env.PATH = originalPath;
    }
  });
});
