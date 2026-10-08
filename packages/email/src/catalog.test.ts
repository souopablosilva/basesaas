import { describe, expect, it } from "vitest";
import { listEmailProviders, resolveEmailProvider, resolveEmailProviderId } from "./catalog";

describe("listEmailProviders", () => {
  it("always offers log and hides unconfigured vendors", () => {
    const catalog = listEmailProviders({});
    expect(catalog.map((item) => item.id)).toEqual(["log", "resend", "smtp"]);
    expect(catalog.find((item) => item.id === "log")).toMatchObject({
      configured: true,
      selectable: true,
      implemented: true,
    });
    expect(catalog.find((item) => item.id === "resend")).toMatchObject({
      configured: false,
      selectable: false,
      implemented: true,
      envHint: "RESEND_API_KEY",
    });
    expect(catalog.find((item) => item.id === "smtp")).toMatchObject({
      configured: false,
      selectable: false,
      implemented: false,
    });
  });

  it("marks Resend selectable only when the env key is present", () => {
    const catalog = listEmailProviders({ RESEND_API_KEY: "re_test" });
    expect(catalog.find((item) => item.id === "resend")?.selectable).toBe(true);
  });

  it("shows SMTP as configured but not selectable until transport exists", () => {
    const catalog = listEmailProviders({ SMTP_URL: "smtp://localhost" });
    expect(catalog.find((item) => item.id === "smtp")).toMatchObject({
      configured: true,
      implemented: false,
      selectable: false,
    });
  });
});

describe("resolveEmailProvider", () => {
  it("prefers a selectable platform choice over env", () => {
    const resolved = resolveEmailProvider({
      env: { EMAIL_PROVIDER: "resend", RESEND_API_KEY: "re_test" },
      platformPreference: "log",
    });
    expect(resolved).toEqual({ id: "log", source: "platform" });
  });

  it("ignores a platform choice that is not configured", () => {
    expect(
      resolveEmailProviderId({
        env: { EMAIL_PROVIDER: "log" },
        platformPreference: "resend",
      }),
    ).toBe("log");
  });

  it("ignores EMAIL_PROVIDER=smtp while the transport is unimplemented", () => {
    const resolved = resolveEmailProvider({
      env: { EMAIL_PROVIDER: "smtp", SMTP_URL: "smtp://localhost" },
    });
    expect(resolved.id).toBe("log");
    expect(resolved.source).toBe("default");
  });

  it("uses EMAIL_PROVIDER when the admin has no selection", () => {
    expect(
      resolveEmailProvider({
        env: { EMAIL_PROVIDER: "log", RESEND_API_KEY: "re_test" },
      }),
    ).toEqual({ id: "log", source: "env" });
  });

  it("defaults to Resend when the key is present", () => {
    expect(resolveEmailProvider({ env: { RESEND_API_KEY: "re_test" } })).toEqual({
      id: "resend",
      source: "default",
    });
  });

  it("defaults to log without credentials", () => {
    expect(resolveEmailProvider({ env: {} })).toEqual({ id: "log", source: "default" });
  });
});
