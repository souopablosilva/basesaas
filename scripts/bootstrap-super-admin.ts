import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { resolve } from "node:path";
import { auth } from "@saas/auth";
import { closeDb, getDb } from "@saas/db";
import { users } from "@saas/db/schema";

config({ path: resolve(process.cwd(), ".env") });

const email = process.env.PLATFORM_ADMIN_EMAIL?.trim();
const password = process.env.PLATFORM_ADMIN_PASSWORD ?? "";
const name = process.argv.find((arg) => arg.startsWith("--name="))?.slice(7) || "Plataforma";

async function main() {
  if (!email || password.length < 10) {
    console.error("Defina PLATFORM_ADMIN_EMAIL e PLATFORM_ADMIN_PASSWORD (>=10).");
    process.exitCode = 1;
    return;
  }

  const origin = process.env.APP_URL?.trim() || "http://127.0.0.1:3000";
  const headers = new Headers({ origin });

  const existing = await getDb().select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (!existing[0]) {
    try {
      const created = await auth.api.signUpEmail({ body: { email, password, name }, headers });
      if (!created?.user) {
        console.warn("signUpEmail não devolveu user; conferindo o banco.");
      }
    } catch (error) {
      console.warn("signUpEmail:", error instanceof Error ? error.message : error);
    }
  }

  const [row] = await getDb().select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (!row) {
    console.error("Falha ao criar o usuário.");
    process.exitCode = 1;
    return;
  }

  await getDb().update(users).set({ role: "super_admin" }).where(eq(users.email, email));
  console.log(`super_admin: ${email}`);
}

await main().finally(() => closeDb());
