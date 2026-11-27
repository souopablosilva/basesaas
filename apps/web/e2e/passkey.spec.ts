import { expect, test, type Page } from "@playwright/test";
import { createOrganization, signUp, uniqueEmail } from "./helpers";

async function addVirtualAuthenticator(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}

test("passkey registra no perfil e entra sem senha", async ({ page, context }) => {
  await addVirtualAuthenticator(page);
  await signUp(page, { name: "Passkey", email: uniqueEmail("passkey") });
  await createOrganization(page, `Passkey Org ${Date.now()}`);

  await page.goto("/app/settings/profile");
  await page.getByRole("button", { name: "Criar passkey" }).click();
  await expect(page.getByText(/Passkey criada/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Remover" })).toBeVisible();

  await context.clearCookies();
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Entrar com passkey" }).click();
  await page.waitForURL(/\/app/);
  await expect(page.getByRole("heading", { name: /Olá/ })).toBeVisible();
});
