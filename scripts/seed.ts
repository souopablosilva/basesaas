import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { resolve } from "node:path";
import { auth } from "@saas/auth";
import { provisionOrganization } from "@saas/billing";
import { closeDb, getDb } from "@saas/db";
import { members, notes, organizations, users } from "@saas/db/schema";

config({ path: resolve(process.cwd(), ".env") });

const email = "dev@example.com";
const password = "senhasegura10";
const origin = process.env.APP_URL?.trim() || "http://127.0.0.1:3000";
const headers = new Headers({ origin });

async function main() {
  let [user] = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    try {
      await auth.api.signUpEmail({ body: { email, password, name: "Dev" }, headers });
    } catch (error) {
      console.warn("signUpEmail:", error instanceof Error ? error.message : error);
    }
    [user] = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
  }
  if (!user) {
    console.error("Não foi possível criar dev@example.com.");
    process.exitCode = 1;
    return;
  }

  let [org] = await getDb().select().from(organizations).where(eq(organizations.slug, "demo")).limit(1);
  if (!org) {
    const [created] = await getDb()
      .insert(organizations)
      .values({ name: "Demo", slug: "demo", createdAt: new Date() })
      .returning();
    org = created;
  }
  if (!org) {
    console.error("Não foi possível criar a org Demo.");
    process.exitCode = 1;
    return;
  }

  const [membership] = await getDb()
    .select()
    .from(members)
    .where(eq(members.userId, user.id))
    .limit(1);
  if (!membership) {
    await getDb().insert(members).values({
      organizationId: org.id,
      userId: user.id,
      role: "owner",
      createdAt: new Date(),
    });
  }

  await provisionOrganization(org.id);

  const existingNotes = await getDb()
    .select({ id: notes.id })
    .from(notes)
    .where(eq(notes.organizationId, org.id))
    .limit(1);
  if (!existingNotes[0]) {
    await getDb().insert(notes).values({
      organizationId: org.id,
      createdByUserId: user.id,
      title: "Bem-vindo",
      body: "Este é o domínio de exemplo. Copie o padrão tenant-scoped.",
    });
  }

  console.log(`Seed ok: ${email} / org ${org.slug}`);
}

await main().finally(() => closeDb());
