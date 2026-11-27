import { render } from "@react-email/render";
import { getEmailProvider, resolveEmailProvider } from "./catalog";
import { hashEmail, idempotencyKey } from "./hash";
import { isEmailTemplate, renderTemplate, type EmailTemplate } from "./templates";

export type SendEmailInput = {
  template: string;
  to: string;
  url?: string;
  /** One-time code. Never written to logs. */
  code?: string;
  orgName?: string;
  inviterName?: string;
  /** Provider id chosen in /admin. Secrets still come from env. */
  platformPreference?: string | null;
};

export type SendEmailResult =
  | { status: "sent"; id: string; provider: string }
  | { status: "logged"; provider: "log" }
  | { status: "skipped"; reason: "disabled" };

function envFlag(name: string, env: NodeJS.ProcessEnv) {
  const raw = env[name]?.trim().toLowerCase();
  if (raw === "true" || raw === "1") return true;
  if (raw === "false" || raw === "0") return false;
  return undefined;
}

export function smtpConfigured(env: NodeJS.ProcessEnv) {
  return Boolean(env.SMTP_URL?.trim() || (env.SMTP_HOST?.trim() && env.SMTP_USER?.trim()));
}

export function resolveEmailMode(env: NodeJS.ProcessEnv = process.env) {
  const from = env.EMAIL_FROM?.trim() || "onboarding@resend.dev";
  const appName = env.APP_NAME?.trim() || "BaseSaaS";
  const isProd = env.NODE_ENV === "production";
  const enabled = envFlag("EMAIL_ENABLED", env) ?? (isProd || Boolean(env.RESEND_API_KEY?.trim()) || smtpConfigured(env));
  return { from, appName, isProd, enabled };
}

function choseLogExplicitly(input: SendEmailInput, env: NodeJS.ProcessEnv) {
  return input.platformPreference?.trim() === "log" || env.EMAIL_PROVIDER?.trim() === "log";
}

export async function sendEmail(
  input: SendEmailInput,
  env: NodeJS.ProcessEnv = process.env,
): Promise<SendEmailResult> {
  if (!isEmailTemplate(input.template)) {
    throw new Error(`Template de e-mail desconhecido: ${input.template}`);
  }
  const template = input.template as EmailTemplate;
  const mode = resolveEmailMode(env);
  const to = input.to.trim().toLowerCase();
  const rendered = renderTemplate(template, {
    appName: mode.appName,
    url: input.url,
    code: input.code,
    orgName: input.orgName,
    inviterName: input.inviterName,
  });
  const html = await render(rendered.element);
  const key = idempotencyKey({ template, to, url: input.url, code: input.code });

  if (!mode.enabled) {
    console.info("[email:disabled]", { template, toHash: hashEmail(to), url: input.url, idempotencyKey: key });
    return { status: "skipped", reason: "disabled" };
  }

  const resolved = resolveEmailProvider({ env, platformPreference: input.platformPreference });
  if (resolved.id === "log" && mode.isProd && !choseLogExplicitly(input, env)) {
    throw new Error(
      "Nenhum provedor de e-mail configurado. Defina RESEND_API_KEY no env ou escolha um provedor em /admin.",
    );
  }

  const provider = getEmailProvider(resolved.id);
  const result = await provider.send(
    {
      from: mode.from,
      to,
      subject: rendered.subject,
      html,
      template,
      idempotencyKey: key,
    },
    env,
  );

  if (resolved.id === "log") {
    return { status: "logged", provider: "log" };
  }
  return { status: "sent", id: result.id, provider: resolved.id };
}
