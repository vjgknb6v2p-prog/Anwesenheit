import { randomBytes } from "node:crypto";
import { z } from "zod";

/**
 * Hilfsfunktionen für `prisma/bootstrap-admin.ts` (Erst-Admin in Produktion).
 */

/** Einmalpasswort aus kryptografisch sicherem Zufall (24 Zeichen, base64url). */
export function generateOneTimePassword(): string {
  return randomBytes(18).toString("base64url");
}

/**
 * Ermittelt die Admin-E-Mail: `--email=<adresse>`, `--email <adresse>` oder
 * erstes Positionsargument, sonst die Umgebungsvariable ADMIN_EMAIL.
 * Wirft bei fehlender/ungültiger Adresse.
 */
export function resolveAdminEmail(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
): string {
  let raw: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === undefined) continue;
    if (arg.startsWith("--email=")) {
      raw = arg.slice("--email=".length);
      break;
    }
    if (arg === "--email") {
      raw = argv[i + 1];
      break;
    }
    if (!arg.startsWith("-")) {
      raw = arg;
      break;
    }
  }
  raw = (raw ?? env.ADMIN_EMAIL ?? "").trim();

  if (raw === "") {
    throw new Error(
      "Keine Admin-E-Mail angegeben. Aufruf: `pnpm db:bootstrap-admin -- --email=admin@example.org` oder ADMIN_EMAIL setzen.",
    );
  }
  const parsed = z.email().safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Ungültige E-Mail-Adresse: "${raw}".`);
  }
  return parsed.data;
}
