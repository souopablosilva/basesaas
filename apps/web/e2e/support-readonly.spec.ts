import { eq } from "drizzle-orm";
import { expect, test } from "@playwright/test";
import { closeDb, getDb } from "@saas/db";
import { users } from "@saas/db/schema";
import { createNote, createOrganization, signUp, trpcMutation, uniqueEmail } from "./helpers";

test("support session lists notes and blocks writes", async ({ browser }) => {
  const title = `Suporte ${Date.now()}`;
  const tenant = await browser.newContext();
  const tenantPage = await tenant.newPage();
  await signUp(tenantPage, { name: "Cliente", email: uniqueEmail("cliente") });
  const orgName = `Cliente ${Date.now()}`;
  await createOrganization(tenantPage, orgName);
  await createNote(tenantPage, title);

  const adminEmail = uniqueEmail("admin");
  const admin = await browser.newContext();
  const adminPage = await admin.newPage();
  await signUp(adminPage, { name: "Admin", email: adminEmail });
  try {
    await getDb().update(users).set({ role: "super_admin" }).where(eq(users.email, adminEmail));
  } finally {
    await closeDb();
  }

  await adminPage.goto("/platform/orgs");
  await expect(adminPage.getByRole("heading", { name: "Organizações" })).toBeVisible();
  await adminPage.getByLabel(/Motivo/).fill("incidente de cobrança");
  await adminPage
    .getByRole("article")
    .filter({ hasText: orgName })
    .getByRole("button", { name: "Acompanhar" })
    .click();

  await expect(adminPage).toHaveURL(/\/app\/notes/);
  await expect(adminPage.getByText(title)).toBeVisible();
  await expect(adminPage.getByRole("button", { name: "Adicionar nota" })).toHaveCount(0);

  const cookies = await admin.cookies();
  const cookieHeader = cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
  const create = await trpcMutation(
    adminPage.request,
    "notes.create",
    { title: "não deve passar", body: "" },
    cookieHeader,
  );
  const payload = await create.json();
  expect(JSON.stringify(payload)).toMatch(/FORBIDDEN|acompanhamento|consulta/i);

  await tenant.close();
  await admin.close();
});
