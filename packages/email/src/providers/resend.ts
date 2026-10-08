import { Resend } from "resend";
import type { EmailProvider } from "../provider";

export const resendEmailProvider: EmailProvider = {
  id: "resend",
  implemented: true,
  configured: (env = process.env) => Boolean(env.RESEND_API_KEY?.trim()),
  async send(message, env = process.env) {
    const apiKey = env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("RESEND_API_KEY is required for the Resend provider.");
    }
    const result = await new Resend(apiKey).emails.send(
      {
        from: message.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        tags: [{ name: "template", value: message.template }],
        headers: { "Idempotency-Key": message.idempotencyKey },
      },
      { idempotencyKey: message.idempotencyKey },
    );
    if (result.error) throw new Error(result.error.message);
    if (!result.data?.id) throw new Error("A Resend não retornou o identificador de entrega.");
    return { id: result.data.id };
  },
};
