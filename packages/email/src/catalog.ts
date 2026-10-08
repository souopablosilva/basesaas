import type { EmailProvider, EmailProviderId, EmailProviderStatus } from "./provider";
import { isEmailProviderId } from "./provider";
import { logEmailProvider } from "./providers/log";
import { resendEmailProvider } from "./providers/resend";
import { smtpEmailProvider } from "./providers/smtp";

const providers: Record<EmailProviderId, EmailProvider> = {
  log: logEmailProvider,
  resend: resendEmailProvider,
  smtp: smtpEmailProvider,
};

const meta: Record<EmailProviderId, { label: string; envHint: string }> = {
  log: { label: "Log (desenvolvimento)", envHint: "nenhuma" },
  resend: { label: "Resend", envHint: "RESEND_API_KEY" },
  smtp: { label: "SMTP genérico", envHint: "SMTP_URL ou SMTP_HOST + SMTP_USER" },
};

export type EmailProviderResolution = {
  id: EmailProviderId;
  source: "platform" | "env" | "default";
};

export function listEmailProviders(env: NodeJS.ProcessEnv = process.env): EmailProviderStatus[] {
  return (Object.keys(providers) as EmailProviderId[]).map((id) => {
    const provider = providers[id];
    const configured = provider.configured(env);
    return {
      id,
      label: meta[id].label,
      envHint: meta[id].envHint,
      configured,
      implemented: provider.implemented,
      selectable: provider.implemented && (id === "log" || configured),
    };
  });
}

export function getEmailProvider(id: EmailProviderId): EmailProvider {
  return providers[id];
}

/**
 * Active provider: platform preference (admin) if selectable, else EMAIL_PROVIDER env,
 * else Resend if keyed, else log. Never reads secrets from the database.
 */
export function resolveEmailProvider(input: {
  env?: NodeJS.ProcessEnv;
  platformPreference?: string | null;
}): EmailProviderResolution {
  const env = input.env ?? process.env;
  const catalog = listEmailProviders(env);
  const selectable = new Set(catalog.filter((item) => item.selectable).map((item) => item.id));

  const preferred = input.platformPreference?.trim();
  if (isEmailProviderId(preferred) && selectable.has(preferred)) {
    return { id: preferred, source: "platform" };
  }

  const fromEnv = env.EMAIL_PROVIDER?.trim();
  if (isEmailProviderId(fromEnv) && selectable.has(fromEnv)) {
    return { id: fromEnv, source: "env" };
  }

  if (selectable.has("resend")) return { id: "resend", source: "default" };
  return { id: "log", source: "default" };
}

export function resolveEmailProviderId(input: {
  env?: NodeJS.ProcessEnv;
  platformPreference?: string | null;
}): EmailProviderId {
  return resolveEmailProvider(input).id;
}
