import { afterEach, describe, expect, it } from "vitest";
import { captureEvent, captureException } from "./observe";

const originalSentry = process.env.SENTRY_DSN;
const originalPosthog = process.env.POSTHOG_KEY;

afterEach(() => {
  if (originalSentry === undefined) delete process.env.SENTRY_DSN;
  else process.env.SENTRY_DSN = originalSentry;
  if (originalPosthog === undefined) delete process.env.POSTHOG_KEY;
  else process.env.POSTHOG_KEY = originalPosthog;
});

describe("observe", () => {
  it("is a no-op without DSN or key", () => {
    delete process.env.SENTRY_DSN;
    delete process.env.POSTHOG_KEY;
    expect(() => captureException(new Error("boom"))).not.toThrow();
    expect(() => captureEvent("checkout_started")).not.toThrow();
  });
});
