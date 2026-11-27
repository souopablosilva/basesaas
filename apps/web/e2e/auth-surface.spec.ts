import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { createOrganization, signUp, TEST_PASSWORD, uniqueEmail } from "./helpers";

const requireFromAuth = createRequire(createRequire(import.meta.url).resolve("better-auth"));
const { createOTP } = requireFromAuth("@better-auth/utils/otp") as {
  createOTP: (secret: string) => { totp: () => Promise<string> };
};
const { base32 } = requireFromAuth("@better-auth/utils/base32") as {
  base32: { decode: (value: string) => Uint8Array };
};

const FOREST = new Set(["#1f4d32", "#b7e4c7"]);
const OCEAN = new Set(["#1e3a5f", "#c5daf5"]);

async function totpFromBase32(encoded: string) {
  const secret = new TextDecoder().decode(base32.decode(encoded.trim()));
  return createOTP(secret).totp();
}

async function primaryColor(page: Page) {
  return page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--primary").trim());
}

test("home, FAQ, palette and page view stay on our origin", async ({ page }) => {
  const observed = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().includes("/api/observe"),
  );
  await page.goto("/");
  const request = await observed;
  expect(request.postDataJSON()).toMatchObject({ event: "page_view", path: "/" });
  expect(JSON.stringify(request.postDataJSON())).not.toContain("@");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("BaseSaaS");
  await page.getByText("Preciso saber programar?").click();
  await expect(page.getByText("Precisa conversar com o agente")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByRole("link", { name: "Criar conta" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Perguntas" }).first()).toBeVisible();
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflows).toBe(false);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/sign-in");
  await page.getByLabel("E-mail").fill("dev@example.com");
  await page.getByLabel("Senha").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL(/\/app$/);

  await page.getByLabel("Tema").selectOption("forest");
  await expect.poll(async () => page.evaluate(() => document.documentElement.dataset.palette)).toBe("forest");
  await expect.poll(() => primaryColor(page)).toContain("#");
  expect(FOREST.has(await primaryColor(page))).toBe(true);

  await page.reload();
  await expect.poll(async () => page.evaluate(() => document.documentElement.dataset.palette)).toBe("forest");
  expect(FOREST.has(await primaryColor(page))).toBe(true);

  await page.getByLabel("Tema").selectOption("ocean");
  await expect.poll(async () => page.evaluate(() => document.documentElement.dataset.palette)).toBe("ocean");
  expect(OCEAN.has(await primaryColor(page))).toBe(true);
});

test("sign-in offers a code and a link, and hides Google without keys", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Continuar com Google" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Receber código" })).toBeDisabled();
  await page.getByLabel("E-mail").fill("dev@example.com");
  await page.getByRole("button", { name: "Receber código" }).click();
  await expect(page.getByText("Se o e-mail existir, o código foi enviado")).toBeVisible();
  await expect(page.getByLabel("Código")).toBeVisible();
  await page.getByRole("button", { name: "Receber link" }).click();
  await expect(page.getByText("Se o e-mail existir, o link de acesso foi enviado")).toBeVisible();

  await page.goto("/sign-up");
  await expect(page.getByRole("button", { name: "Continuar com Google" })).toHaveCount(0);
  await expect(page.getByLabel("Nome")).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar conta" })).toBeVisible();

  await page.goto("/two-factor");
  await expect(page.getByRole("heading", { name: "Verificação em duas etapas" })).toBeVisible();
  await page.getByRole("button", { name: "Usar código de recuperação" }).click();
  await expect(page.getByText("Use um dos códigos de recuperação")).toBeVisible();
});

test("organization switcher stays after refresh", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sign-in");
  await page.getByLabel("E-mail").fill("dev@example.com");
  await page.getByLabel("Senha").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL(/\/app$/);
  const org = page.getByLabel("Organização");
  await expect(org).toBeVisible();
  await expect(org.locator("option", { hasText: "Demo" })).toHaveCount(1);
  await page.reload();
  await expect(page.getByLabel("Organização")).toBeVisible();
  await expect(page.getByLabel("Organização").locator("option", { hasText: "Demo" })).toHaveCount(1);
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflows).toBe(false);
});

test("two-factor setup is confirmed in session and required on the next sign-in", async ({ page }) => {
  test.setTimeout(120_000);
  const email = uniqueEmail("totp");
  await signUp(page, { name: "Totp", email });
  await createOrganization(page, `Org ${Date.now()}`);

  await page.goto("/app/settings/profile");
  await page.getByLabel("Senha da conta").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Ativar" }).click();
  const secret = (await page.locator("section p code").innerText()).trim();
  expect(secret.length).toBeGreaterThan(10);
  await expect(page.locator("section li code").first()).toBeVisible();

  await page.getByLabel("Código do aplicativo").fill(await totpFromBase32(secret));
  await page.getByRole("button", { name: "Confirmar código" }).click();
  await expect(page.getByText("Verificação ativa")).toBeVisible();
  await expect(page.getByRole("button", { name: "Desativar" })).toBeVisible();

  await page.getByRole("button", { name: "Sair" }).click();
  await page.waitForURL(/\/sign-in/);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL(/\/two-factor/);
  await page.getByLabel("Código").fill(await totpFromBase32(secret));
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/app$/);
  await expect(page.getByLabel("Organização")).toBeVisible();

  await page.goto("/app/settings/profile");
  await page.getByLabel("Senha da conta").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Desativar" }).click();
  await expect(page.getByText("Verificação em duas etapas desativada")).toBeVisible();

  await page.getByRole("button", { name: "Sair" }).click();
  await page.waitForURL(/\/sign-in/);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL(/\/app$/);
  await expect(page).not.toHaveURL(/two-factor/);
});
