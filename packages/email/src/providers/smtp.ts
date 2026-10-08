import type { EmailProvider } from "../provider";

/** Registered for the admin catalog. Transport lands later; secrets stay in SMTP_* env. */
export const smtpEmailProvider: EmailProvider = {
  id: "smtp",
  implemented: false,
  configured: (env = process.env) =>
    Boolean(env.SMTP_URL?.trim() || (env.SMTP_HOST?.trim() && env.SMTP_USER?.trim())),
  async send() {
    throw new Error(
      "O provedor SMTP está no catálogo, mas o transporte ainda não foi implementado. Escolha Resend em /platform ou defina EMAIL_PROVIDER=resend.",
    );
  },
};
