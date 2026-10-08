import { getIntegrationSelection } from "@saas/db";
import { sendEmail, type SendEmailInput } from "@saas/email";

export async function deliverEmail(input: Omit<SendEmailInput, "platformPreference">) {
  let platformPreference: string | null = null;
  try {
    platformPreference = (await getIntegrationSelection("email"))?.providerId ?? null;
  } catch {
    platformPreference = null;
  }
  return sendEmail({ ...input, platformPreference });
}
