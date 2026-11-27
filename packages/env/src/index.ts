import { z } from "zod";

function isLocalHostname(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

export const appUrlSchema = z.url().refine((value) => {
  const url = new URL(value);
  return isLocalHostname(url.hostname) || url.protocol === "https:";
}, "APP_URL deve ser https fora de localhost.");

function emptyToUndefined(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_ID: z.string().min(1).default("basesaas"),
  APP_NAME: z.string().min(1).default("BaseSaaS"),
  APP_URL: appUrlSchema.default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1).optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: appUrlSchema.optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).default("onboarding@resend.dev"),
  EMAIL_ENABLED: z.enum(["true", "false"]).optional(),
  EMAIL_PROVIDER: z.enum(["log", "resend", "smtp"]).optional(),
  COFFEE_URL: z.url().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse({
    NODE_ENV: source.NODE_ENV,
    APP_ID: source.APP_ID,
    APP_NAME: source.APP_NAME,
    APP_URL: source.APP_URL,
    DATABASE_URL: emptyToUndefined(source.DATABASE_URL),
    BETTER_AUTH_SECRET: emptyToUndefined(source.BETTER_AUTH_SECRET),
    BETTER_AUTH_URL: emptyToUndefined(source.BETTER_AUTH_URL),
    RESEND_API_KEY: emptyToUndefined(source.RESEND_API_KEY),
    EMAIL_FROM: emptyToUndefined(source.EMAIL_FROM),
    EMAIL_ENABLED: emptyToUndefined(source.EMAIL_ENABLED) as "true" | "false" | undefined,
    EMAIL_PROVIDER: emptyToUndefined(source.EMAIL_PROVIDER) as "log" | "resend" | "smtp" | undefined,
    COFFEE_URL: emptyToUndefined(source.COFFEE_URL),
  });
}

export const env: Env = readEnv();
