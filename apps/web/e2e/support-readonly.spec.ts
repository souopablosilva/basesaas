import { eq } from "drizzle-orm";
import { expect, test } from "@playwright/test";
import { closeDb, getDb } from "@saas/db";
import { users } from "@saas/db/schema";
import { createOrganization, signUp, trpcMutation, uniqueEmail } from "./helpers";

test("support session reads the workspace and blocks writes", async ({ browser }) => {
  const tenant = await browser.newContext();
  const tenantPage = await tenant.newPage();
  await signUp(tenantPage, { name: "Cliente", email: uniqueEmail("cliente") });
  const orgName = `Cliente ${Date.now()}`;
  await createOrganization(tenantPage, orgName);

  const adminEmail = uniqueEmail("admin");
  const admin = await browser.newContext();
  const adminPage = await admin.newPage();
  await signUp(adminPage, { name: "Admin", email: adminEmail });
  try {
    await getDb().update(users).set({ role: "super_admin" }).where(eq(users.email, adminEmail));
  } finally {
    await closeDb();
  }

  await adminPage.goto("/admin/orgs");
  await expect(adminPage.getByRole("heading", { name: "Clientes" })).toBeVisible();
  await adminPage.getByLabel(/Motivo/).fill("incidente de cobrança");
  await adminPage
    .getByRole("article")
    .filter({ hasText: orgName })
    .getByRole("button", { name: "Acompanhar" })
    .click();

  await expect(adminPage).toHaveURL(/\/app$/);
  await expect(adminPage.getByText("Acompanhamento somente leitura.")).toBeVisible();
  await expect(adminPage.getByRole("link", { name: "Cobrança" })).toHaveCount(0);

  const cookies = await admin.cookies();
  const cookieHeader = cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
  const checkout = await trpcMutation(
    adminPage.request,
    "billing.checkout",
    { planKey: "growth", method: "card" },
    cookieHeader,
  );
  const payload = await checkout.json();
  expect(JSON.stringify(payload)).toMatch(/FORBIDDEN|acompanhamento|consulta/i);

  await tenant.close();
  await admin.close();
});
