import { beforeEach, describe, expect, it, vi } from "vitest";

const { sendMail, createTransport } = vi.hoisted(() => {
  const sendMail = vi.fn(async () => ({ messageId: "<abc@local>" }));
  const createTransport = vi.fn(() => ({ sendMail }));
  return { sendMail, createTransport };
});

vi.mock("nodemailer", () => ({
  default: { createTransport },
}));

import { smtpEmailProvider } from "./smtp";

describe("smtpEmailProvider", () => {
  beforeEach(() => {
    sendMail.mockClear();
    createTransport.mockClear();
  });

  it("delivers through the transport built from SMTP_URL", async () => {
    const result = await smtpEmailProvider.send(
      {
        from: "BaseSaaS <onboarding@example.com>",
        to: "person@example.com",
        subject: "Código",
        html: "<p>123456</p>",
        template: "email-otp",
        idempotencyKey: "abc",
      },
      { SMTP_URL: "smtp://mailer:secret@127.0.0.1:2525" },
    );
    expect(createTransport).toHaveBeenCalledWith("smtp://mailer:secret@127.0.0.1:2525");
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "person@example.com",
        headers: { "X-Entity-Ref-ID": "abc" },
      }),
    );
    expect(result).toEqual({ id: "<abc@local>" });
  });

  it("refuses to send when SMTP is not configured", async () => {
    await expect(
      smtpEmailProvider.send(
        {
          from: "a@b.com",
          to: "person@example.com",
          subject: "x",
          html: "<p>x</p>",
          template: "welcome",
          idempotencyKey: "abc",
        },
        {},
      ),
    ).rejects.toThrow(/SMTP_URL/);
    expect(createTransport).not.toHaveBeenCalled();
  });
});
