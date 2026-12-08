/**
 * Erst-Admin für Produktion (Ersatz für `db:seed`, das dort gesperrt ist).
 *
 * Idempotent: Existiert bereits mindestens ein ADMIN, passiert nichts
 * (Exit 0). Sonst wird genau ein Admin mit zufälligem Einmalpasswort angelegt;
 * das Passwort wird EINMAL auf stdout ausgegeben und nirgends gespeichert
 * (in der DB liegt nur der Argon2id-Hash). `mustChangePassword=true` ist
 * gesetzt (siehe README — Passwort nach erstem Login ändern).
 *
 * Aufruf:
 *   pnpm db:bootstrap-admin -- --email=admin@example.org
 *   ADMIN_EMAIL=admin@example.org pnpm db:bootstrap-admin
 * Optional: ADMIN_FIRST_NAME, ADMIN_LAST_NAME (Default: System / Administrator).
 * Benötigt DATABASE_URL (die Produktions-Datenbank) in der Umgebung.
 */
import { PrismaClient } from "@prisma/client";
import {
  generateOneTimePassword,
  resolveAdminEmail,
} from "../src/lib/bootstrap-admin";
import { hashPassword } from "../src/lib/password";

const db = new PrismaClient();

async function main() {
  const email = resolveAdminEmail(process.argv.slice(2), process.env);

  const existingAdmin = await db.user.findFirst({
    where: { role: "ADMIN" },
    select: { email: true },
  });
  if (existingAdmin) {
    console.log(
      `Es existiert bereits ein Admin (${existingAdmin.email}) — nichts zu tun.`,
    );
    return;
  }

  const sameEmail = await db.user.findUnique({
    where: { email },
    select: { role: true },
  });
  if (sameEmail) {
    throw new Error(
      `Die E-Mail ${email} gehört bereits einem Benutzer mit Rolle ${sameEmail.role}. ` +
        "Es wird kein bestehendes Konto befördert — bitte andere E-Mail wählen.",
    );
  }

  const oneTimePassword = generateOneTimePassword();
  await db.user.create({
    data: {
      firstName: process.env.ADMIN_FIRST_NAME?.trim() || "System",
      lastName: process.env.ADMIN_LAST_NAME?.trim() || "Administrator",
      email,
      passwordHash: await hashPassword(oneTimePassword),
      role: "ADMIN",
      mustChangePassword: true,
    },
  });

  console.log("Admin angelegt.");
  console.log(`  E-Mail:         ${email}`);
  console.log(`  Einmalpasswort: ${oneTimePassword}`);
  console.log(
    "Das Passwort wird nur dieses eine Mal angezeigt — sofort notieren und nach dem ersten Login ändern.",
  );
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
