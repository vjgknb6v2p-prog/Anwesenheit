/**
 * Produktionssperre für `prisma/seed.ts`. Das Seed-Skript löscht ALLE Daten
 * und legt Demo-Konten mit festem, öffentlich bekanntem Passwort an — es darf
 * deshalb nie versehentlich gegen eine Produktions-Datenbank laufen.
 *
 * Erlaubt ist es nur, wenn
 *   - weder NODE_ENV noch VERCEL_ENV auf "production" stehen UND
 *   - die DATABASE_URL auf einen lokalen Host zeigt (localhost, 127.0.0.1,
 *     ::1, der docker-compose-Dienst "db" bzw. "postgres",
 *     host.docker.internal)
 * — oder wenn ALLOW_DEMO_SEED=1 ausdrücklich gesetzt ist.
 */

const LOCAL_DB_HOSTS: ReadonlySet<string> = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "db",
  "postgres",
  "host.docker.internal",
]);

export function extractDatabaseHost(databaseUrl: string): string | null {
  try {
    // WHATWG-URL liefert IPv6-Hosts in eckigen Klammern.
    return new URL(databaseUrl).hostname.replace(/^\[|\]$/g, "").toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Gibt eine Fehlermeldung zurück, wenn das Seeding blockiert werden muss,
 * sonst `null`. Rein (nur `env` als Eingabe), damit testbar.
 */
export function getSeedBlockReason(
  env: Readonly<Record<string, string | undefined>>,
): string | null {
  if (env.ALLOW_DEMO_SEED === "1") {
    return null;
  }

  const reasons: string[] = [];

  if (env.NODE_ENV === "production") {
    reasons.push("NODE_ENV=production");
  }
  if (env.VERCEL_ENV === "production") {
    reasons.push("VERCEL_ENV=production");
  }

  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) {
    reasons.push("DATABASE_URL ist nicht gesetzt");
  } else {
    const host = extractDatabaseHost(databaseUrl);
    if (host === null) {
      reasons.push("DATABASE_URL ist keine gültige URL");
    } else if (!LOCAL_DB_HOSTS.has(host)) {
      reasons.push(`DATABASE_URL zeigt auf den nicht-lokalen Host "${host}"`);
    }
  }

  if (reasons.length === 0) {
    return null;
  }

  return [
    "Seed abgebrochen: prisma/seed.ts löscht ALLE Daten und legt Demo-Konten",
    "mit festem Passwort an und darf nicht gegen eine Produktions- oder",
    "Fremd-Datenbank laufen.",
    `Grund: ${reasons.join("; ")}.`,
    "Für Produktion stattdessen `pnpm db:push && pnpm db:bootstrap-admin`",
    "verwenden. Nur wenn die Demo-Daten wirklich gewollt sind (z. B. Staging-",
    "Datenbank), ALLOW_DEMO_SEED=1 ausdrücklich setzen.",
  ].join("\n");
}

export function assertSeedAllowed(
  env: Readonly<Record<string, string | undefined>> = process.env,
): void {
  const reason = getSeedBlockReason(env);
  if (reason !== null) {
    throw new Error(reason);
  }
}
