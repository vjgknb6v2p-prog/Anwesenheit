import { describe, expect, it } from "vitest";
import { generateOneTimePassword, resolveAdminEmail } from "./bootstrap-admin";

describe("generateOneTimePassword", () => {
  it("liefert 24 URL-sichere Zeichen und keine Wiederholung", () => {
    const a = generateOneTimePassword();
    const b = generateOneTimePassword();
    expect(a).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(a).not.toBe(b);
  });
});

describe("resolveAdminEmail", () => {
  it("liest --email=, --email <x>, Positionsargument und ADMIN_EMAIL", () => {
    expect(resolveAdminEmail(["--email=a@b.de"], {})).toBe("a@b.de");
    expect(resolveAdminEmail(["--email", "a@b.de"], {})).toBe("a@b.de");
    expect(resolveAdminEmail(["a@b.de"], {})).toBe("a@b.de");
    expect(resolveAdminEmail([], { ADMIN_EMAIL: " a@b.de " })).toBe("a@b.de");
  });

  it("Argument hat Vorrang vor ADMIN_EMAIL", () => {
    expect(resolveAdminEmail(["x@y.de"], { ADMIN_EMAIL: "a@b.de" })).toBe(
      "x@y.de",
    );
  });

  it("wirft bei fehlender oder ungültiger Adresse", () => {
    expect(() => resolveAdminEmail([], {})).toThrow(/Keine Admin-E-Mail/);
    expect(() => resolveAdminEmail(["kaputt"], {})).toThrow(/Ungültige/);
  });
});
