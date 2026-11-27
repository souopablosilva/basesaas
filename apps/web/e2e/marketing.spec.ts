import { expect, test } from "@playwright/test";

test("landing, pricing and legal pages render", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Criar conta" }).first()).toBeVisible();

  await page.goto("/pricing");
  await expect(page.getByRole("heading", { name: "Planos" })).toBeVisible();
  await expect(page.getByText("Starter", { exact: false })).toBeVisible();

  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacidade" })).toBeVisible();

  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Termos de uso" })).toBeVisible();
});
