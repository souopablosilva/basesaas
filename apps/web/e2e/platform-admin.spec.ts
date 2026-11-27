import { eq } from "drizzle-orm";
import { expect, test } from "@playwright/test";
import { closeDb, getDb, savePlatformSettings } from "@saas/db";
import { users } from "@saas/db/schema";
import { signUp, uniqueEmail } from "./helpers";

test("platform admin reads the business and can close signup", async ({ browser }) => {
  test.setTimeout(120_000);
  const adminEmail = uniqueEmail("plataforma");
  const admin = await browser.newContext();
  const page = await admin.newPage();
  await signUp(page, { name: "Plataforma", email: adminEmail });

  try {
    await getDb().update(users).set({ role: "super_admin" }).where(eq(users.email, adminEmail));
  } finally {
    await closeDb();
  }

  try {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Visão" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Clientes" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Contas" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Clientes" }).getByText("Clientes")).toBeVisible();
    await expect(page.getByText(/Organiza|Members|Membros|Contas/i)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Cobrança" })).toBeVisible();

    await page.getByRole("link", { name: "Configurações" }).click();
    await expect(page.getByRole("heading", { name: "Integrações" })).toBeVisible();
    await page.getByRole("checkbox", { name: /Cadastro aberto/ }).uncheck();
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Configuração salva.")).toBeVisible();

    const visitor = await browser.newContext();
    const visitorPage = await visitor.newPage();
    await visitorPage.goto("/sign-up");
    await expect(visitorPage.getByText("O cadastro de novas contas está fechado.")).toBeVisible();
    await visitor.close();

    await page.goto("/admin/orgs");
    await expect(page.getByRole("heading", { name: "Clientes" })).toBeVisible();
    await expect(page.getByText(/Organiza|Members|Membros/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Acompanhar" }).first()).toBeVisible();
    await page.getByRole("link", { name: "Ver" }).first().click();
    await expect(page).toHaveURL(/\/admin\/orgs\/[0-9a-f-]{36}$/i);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Slug", { exact: true })).toBeVisible();
    await expect(page.getByText("Plano", { exact: true })).toBeVisible();
    await expect(page.getByText("Cobrança", { exact: true })).toBeVisible();
    await page.goto("/admin/orgs/00000000-0000-4000-8000-000000000000");
    await expect(page.getByText("Cliente não encontrado.")).toBeVisible();
  } finally {
    await savePlatformSettings({ signupEnabled: true, supportEmail: null, updatedByUserId: null });
    await closeDb();
  }

  await admin.close();
});
