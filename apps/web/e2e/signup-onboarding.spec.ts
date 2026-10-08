import { expect, test } from "@playwright/test";
import { createOrganization, signUp, uniqueEmail } from "./helpers";

test("signup without org lands on onboarding", async ({ page }) => {
  await signUp(page, { name: "Novo", email: uniqueEmail("onboard") });
  await expect(page).toHaveURL(/\/app\/onboarding/);
  await expect(page.getByRole("heading", { name: "Sua organização" })).toBeVisible();

  await createOrganization(page, `Acme ${Date.now()}`);
  await expect(page.getByRole("heading", { name: /Olá/ })).toBeVisible();
});
