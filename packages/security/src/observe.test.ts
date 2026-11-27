import { afterEach, describe, expect, it, vi } from "vitest";
import { captureEvent, captureException, scrubObservability } from "./observe";

const originalSentry = process.env.SENTRY_DSN;
const originalPosthog = process.env.POSTHOG_KEY;
const originalHost = process.env.POSTHOG_HOST;

afterEach(() => {
  if (originalSentry === undefined) delete process.env.SENTRY_DSN;
  else process.env.SENTRY_DSN = originalSentry;
  if (originalPosthog === undefined) delete process.env.POSTHOG_KEY;
  else process.env.POSTHOG_KEY = originalPosthog;
  if (originalHost === undefined) delete process.env.POSTHOG_HOST;
  else process.env.POSTHOG_HOST = originalHost;
  vi.unstubAllGlobals();
});

describe("observe", () => {
  it("is a no-op without DSN or key", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    delete process.env.SENTRY_DSN;
    delete process.env.POSTHOG_KEY;
    expect(() => captureException(new Error("boom"))).not.toThrow();
    expect(() => captureEvent("checkout_started")).not.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts a scrubbed Sentry event when SENTRY_DSN is set", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    process.env.SENTRY_DSN = "https://public@o0.ingest.sentry.io/1";
    captureException(new Error("falha para ada@example.com"), { path: "/app" });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://o0.ingest.sentry.io/api/1/store/");
    const body = JSON.parse(String(init.body));
    expect(body.message).toBe("falha para [email]");
    expect(body.extra).toEqual({ path: "/app" });
    expect(JSON.stringify(body)).not.toContain("ada@example.com");
    expect(String(init.headers && (init.headers as Record<string, string>)["x-sentry-auth"])).toContain(
      "sentry_key=public",
    );
  });

  it("posts a PostHog capture without copying an e-mail into properties", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    process.env.POSTHOG_KEY = "ph_test";
    process.env.POSTHOG_HOST = "https://eu.i.posthog.com";
    captureEvent("page_view", { path: "/pricing", distinctId: "anon-1", email: "ada@example.com" });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://eu.i.posthog.com/capture/");
    const body = JSON.parse(String(init.body));
    expect(body.api_key).toBe("ph_test");
    expect(body.distinct_id).toBe("anon-1");
    expect(body.properties.path).toBe("/pricing");
    expect(body.properties.email).toBeUndefined();
  });

  it("scrubs addresses before they leave the process", () => {
    expect(scrubObservability("oi ada@example.com")).toBe("oi [email]");
  });
});
