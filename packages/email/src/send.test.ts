import { render } from "@react-email/render";
import { describe, expect, it, vi } from "vitest";
import { hashEmail, idempotencyKey } from "./hash";
import { resolveEmailMode, sendEmail, smtpConfigured } from "./send";
import { EMAIL_TEMPLATES, isEmailTemplate, renderTemplate } from "./templates";

describe("email templates", () => {
  it("covers the v1 catalog", () => {
    expect(EMAIL_TEMPLATES).toEqual([
      "org-invite",
      "password-reset",
      "magic-link",
      "email-otp",
      "verify-email",
      "welcome",
      "receipt",
      "support-session",
    ]);
  });

  it("puts the action URL in verify-email", async () => {
    const rendered = renderTemplate("verify-email", {
      appName: "BaseSaaS",
      url: "https://app.example.com/verify",
    });
    const html = await render(rendered.element);
    expect(rendered.subject).toContain("BaseSaaS");
    expect(html).toContain("https://app.example.com/verify");
  });

  it("rejects unknown templates", () => {
    expect(isEmailTemplate("newsletter")).toBe(false);
  });
});

describe("privacy", () => {
  it("hashes recipients so logs do not store raw email", () => {
    const hash = hashEmail("Pablo@Example.com");
    expect(hash).toBe(hashEmail("pablo@example.com"));
    expect(hash).not.toContain("@");
    expect(hash).toHaveLength(64);
  });

  it("keeps idempotency keys stable for the same send", () => {
    const key = idempotencyKey({ template: "verify-email", to: "a@b.com", url: "https://x" });
    expect(key).toBe(idempotencyKey({ template: "verify-email", to: "A@B.com", url: "https://x" }));
  });
});

describe("resolveEmailMode", () => {
  it("enables sending in production by default", () => {
    expect(resolveEmailMode({ NODE_ENV: "production", RESEND_API_KEY: "re_test" }).enabled).toBe(true);
  });

  it("logs in development when there is no API key", () => {
    const mode = resolveEmailMode({ NODE_ENV: "development" });
    expect(mode.enabled).toBe(false);
  });

  it("sends in development when RESEND_API_KEY is set", () => {
    expect(resolveEmailMode({ NODE_ENV: "development", RESEND_API_KEY: "re_test" }).enabled).toBe(true);
  });

  it("sends in development when SMTP is configured", () => {
    expect(smtpConfigured({ SMTP_HOST: "smtp.example.com", SMTP_USER: "mailer" })).toBe(true);
    expect(
      resolveEmailMode({ NODE_ENV: "development", SMTP_HOST: "smtp.example.com", SMTP_USER: "mailer" }).enabled,
    ).toBe(true);
  });
});

describe("sendEmail", () => {
  it("skips when EMAIL_ENABLED is false", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const result = await sendEmail(
      { template: "verify-email", to: "a@b.com", url: "https://x" },
      { EMAIL_ENABLED: "false", NODE_ENV: "development" },
    );
    expect(result).toEqual({ status: "skipped", reason: "disabled" });
    info.mockRestore();
  });

  it("uses the log provider when sending is forced without a vendor key", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const result = await sendEmail(
      { template: "verify-email", to: "a@b.com", url: "https://x" },
      { EMAIL_ENABLED: "true", NODE_ENV: "development", APP_NAME: "BaseSaaS" },
    );
    expect(result).toEqual({ status: "logged", provider: "log" });
    expect(info).toHaveBeenCalledWith(
      "[email:logged]",
      expect.objectContaining({ template: "verify-email", toHash: hashEmail("a@b.com") }),
    );
    info.mockRestore();
  });

  it("fails closed in production when no vendor is configured", async () => {
    await expect(
      sendEmail(
        { template: "verify-email", to: "a@b.com", url: "https://x" },
        { NODE_ENV: "production", EMAIL_ENABLED: "true" },
      ),
    ).rejects.toThrow(/Nenhum provedor de e-mail configurado/);
  });

  it("allows an explicit log choice in production", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const result = await sendEmail(
      { template: "verify-email", to: "a@b.com", url: "https://x", platformPreference: "log" },
      { NODE_ENV: "production", EMAIL_ENABLED: "true" },
    );
    expect(result).toEqual({ status: "logged", provider: "log" });
    info.mockRestore();
  });
});
