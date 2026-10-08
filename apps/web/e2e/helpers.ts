import { expect, type APIRequestContext, type Page } from "@playwright/test";

export function uniqueEmail(prefix: string) {
  return `${prefix}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export const TEST_PASSWORD = "senhasegura10";

export async function signUp(page: Page, input: { name: string; email: string }) {
  await page.goto("/sign-up");
  await page.getByLabel("Nome").fill(input.name);
  await page.getByLabel("E-mail").fill(input.email);
  await page.getByLabel(/Senha/).fill(TEST_PASSWORD);
  await page.getByRole("checkbox", { name: /Li e aceito/ }).check();
  await page.getByRole("button", { name: "Criar conta" }).click();
  const error = page.locator(".error");
  await Promise.race([
    page.waitForURL(/\/app/),
    error.waitFor({ state: "visible" }).then(async () => {
      throw new Error(await error.innerText());
    }),
  ]);
}

export async function createOrganization(page: Page, name: string) {
  await expect(page.getByRole("heading", { name: "Sua organização" })).toBeVisible();
  await page.getByLabel("Nome").fill(name);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.waitForURL(/\/app$/);
}

export async function createNote(page: Page, title: string, body = "") {
  await page.goto("/app/notes");
  await page.getByLabel("Título").fill(title);
  if (body) await page.getByLabel("Texto").fill(body);
  await page.getByRole("button", { name: "Adicionar nota" }).click();
  await expect(page.getByRole("article").filter({ hasText: title }).first()).toBeVisible();
}

export async function trpcMutation(
  request: APIRequestContext,
  path: string,
  input: unknown,
  cookieHeader?: string,
) {
  return request.post(`/api/trpc/${path}?batch=1`, {
    headers: {
      "content-type": "application/json",
      cookie: cookieHeader ?? "",
    },
    data: { "0": { json: input } },
  });
}
