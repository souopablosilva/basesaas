import nodemailer from "nodemailer";
import type { EmailProvider } from "../provider";

function transportOptions(env: NodeJS.ProcessEnv) {
  const url = env.SMTP_URL?.trim();
  if (url) return url;
  const port = Number(env.SMTP_PORT?.trim() || 587);
  const user = env.SMTP_USER?.trim();
  return {
    host: env.SMTP_HOST?.trim(),
    port,
    secure: env.SMTP_SECURE?.trim() === "true" || port === 465,
    auth: user ? { user, pass: env.SMTP_PASS ?? "" } : undefined,
  };
}

/** Generic SMTP. Secrets stay in SMTP_* env, never in the database. */
export const smtpEmailProvider: EmailProvider = {
  id: "smtp",
  implemented: true,
  configured: (env = process.env) =>
    Boolean(env.SMTP_URL?.trim() || (env.SMTP_HOST?.trim() && env.SMTP_USER?.trim())),
  async send(message, env = process.env) {
    if (!smtpEmailProvider.configured(env)) {
      throw new Error("SMTP_URL ou SMTP_HOST + SMTP_USER são obrigatórios para o provedor SMTP.");
    }
    const transport = nodemailer.createTransport(transportOptions(env));
    const sent = await transport.sendMail({
      from: message.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      headers: { "X-Entity-Ref-ID": message.idempotencyKey },
    });
    const id = typeof sent.messageId === "string" ? sent.messageId : "";
    if (!id) throw new Error("O servidor SMTP não retornou o identificador de entrega.");
    return { id };
  },
};
