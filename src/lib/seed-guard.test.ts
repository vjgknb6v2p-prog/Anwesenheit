import { describe, expect, it } from "vitest";
import {
  assertSeedAllowed,
  extractDatabaseHost,
  getSeedBlockReason,
} from "./seed-guard";

const LOCAL = "postgresql://u:p@localhost:5432/db";

describe("getSeedBlockReason", () => {
  it("erlaubt lokale Hosts ohne Produktions-Umgebung", () => {
    for (const host of [
      "localhost",
      "127.0.0.1",
      "[::1]",
      "db",
      "postgres",
      "host.docker.internal",
    ]) {
      expect(
        getSeedBlockReason({ DATABASE_URL: `postgresql://u:p@${host}:5432/x` }),
      ).toBeNull();
    }
  });

  it("blockiert NODE_ENV=production auch bei lokaler DB", () => {
    expect(
      getSeedBlockReason({ NODE_ENV: "production", DATABASE_URL: LOCAL }),
    ).toContain("NODE_ENV=production");
  });

  it("blockiert VERCEL_ENV=production auch bei lokaler DB", () => {
    expect(
      getSeedBlockReason({ VERCEL_ENV: "production", DATABASE_URL: LOCAL }),
    ).toContain("VERCEL_ENV=production");
  });

  it("blockiert nicht-lokale Hosts", () => {
    const reason = getSeedBlockReason({
      DATABASE_URL: "postgresql://u:p@ep-cool.neon.tech/neondb",
    });
    expect(reason).toContain("ep-cool.neon.tech");
    // Zugangsdaten dürfen nicht in der Meldung landen.
    expect(reason).not.toContain("u:p");
  });

  it("blockiert fehlende oder ungültige DATABASE_URL", () => {
    expect(getSeedBlockReason({})).toContain("nicht gesetzt");
    expect(getSeedBlockReason({ DATABASE_URL: "kaputt" })).toContain(
      "keine gültige URL",
    );
  });

  it("ALLOW_DEMO_SEED=1 hebt die Sperre auf, andere Werte nicht", () => {
    const prod = {
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://u:p@db.example.com/x",
    };
    expect(getSeedBlockReason({ ...prod, ALLOW_DEMO_SEED: "1" })).toBeNull();
    expect(
      getSeedBlockReason({ ...prod, ALLOW_DEMO_SEED: "true" }),
    ).not.toBeNull();
  });
});

describe("assertSeedAllowed / extractDatabaseHost", () => {
  it("wirft bei blockierter Umgebung, sonst nicht", () => {
    expect(() => assertSeedAllowed({ NODE_ENV: "production" })).toThrow(
      /Seed abgebrochen/,
    );
    expect(() => assertSeedAllowed({ DATABASE_URL: LOCAL })).not.toThrow();
  });

  it("liest den Host aus der URL", () => {
    expect(extractDatabaseHost("postgres://a:b@Example.COM:5432/x")).toBe(
      "example.com",
    );
    expect(extractDatabaseHost("nope")).toBeNull();
  });
});
