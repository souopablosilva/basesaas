export type DeliveredEmail = {
  from: string;
  to: string;
  subject: string;
  html: string;
  template: string;
  idempotencyKey: string;
};

export const EMAIL_PROVIDER_IDS = ["log", "resend", "smtp"] as const;

export type EmailProviderId = (typeof EMAIL_PROVIDER_IDS)[number];

export type EmailProvider = {
  id: EmailProviderId;
  implemented: boolean;
  /** Credentials live in env, never in the database. */
  configured: (env?: NodeJS.ProcessEnv) => boolean;
  send: (message: DeliveredEmail, env?: NodeJS.ProcessEnv) => Promise<{ id: string }>;
};

export type EmailProviderStatus = {
  id: EmailProviderId;
  label: string;
  /** Env var names the operator must set. Never the secret values. */
  envHint: string;
  configured: boolean;
  implemented: boolean;
  selectable: boolean;
};

export function isEmailProviderId(value: string | null | undefined): value is EmailProviderId {
  return Boolean(value && (EMAIL_PROVIDER_IDS as readonly string[]).includes(value));
}
