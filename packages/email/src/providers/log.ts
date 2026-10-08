import { hashEmail } from "../hash";
import type { EmailProvider } from "../provider";

export const logEmailProvider: EmailProvider = {
  id: "log",
  implemented: true,
  configured: () => true,
  async send(message) {
    console.info("[email:logged]", {
      template: message.template,
      toHash: hashEmail(message.to),
      subject: message.subject,
      urlHint: message.html.includes("http") ? "html-has-link" : undefined,
    });
    return { id: `log_${message.idempotencyKey.slice(0, 12)}` };
  },
};
