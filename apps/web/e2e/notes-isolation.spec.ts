import { expect, test } from "@playwright/test";
import { createNote, createOrganization, signUp, uniqueEmail } from "./helpers";

test("notes stay inside the organization that created them", async ({ browser }) => {
  const secret = `Segredo ${Date.now()}`;
  const other = `Outra ${Date.now()}`;

  const alpha = await browser.newContext();
  const alphaPage = await alpha.newPage();
  await signUp(alphaPage, { name: "Alpha", email: uniqueEmail("alpha") });
  await createOrganization(alphaPage, `Alpha ${Date.now()}`);
  await createNote(alphaPage, secret, "não vazar");

  const beta = await browser.newContext();
  const betaPage = await beta.newPage();
  await signUp(betaPage, { name: "Beta", email: uniqueEmail("beta") });
  await createOrganization(betaPage, `Beta ${Date.now()}`);
  await betaPage.goto("/app/notes");
  await expect(betaPage.getByText(secret)).toHaveCount(0);
  await createNote(betaPage, other);

  await alphaPage.goto("/app/notes");
  await expect(alphaPage.getByText(secret)).toBeVisible();
  await expect(alphaPage.getByText(other)).toHaveCount(0);

  await alpha.close();
  await beta.close();
});
