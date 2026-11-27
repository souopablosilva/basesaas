/** Optional Sentry and PostHog. No-op without env. Never log PII or the API key. */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export function scrubObservability(value: string) {
  return value.replace(EMAIL, "[email]").slice(0, 200);
}

function safeExtra(extra?: Record<string, string>) {
  if (!extra) return undefined;
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(extra)) {
    if (/email|password|secret|token|otp|code/i.test(key)) continue;
    cleaned[key] = scrubObservability(value);
  }
  return cleaned;
}

function sentryStore(dsn: string) {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replaceAll("/", "");
    if (!url.username || !projectId) return null;
    return {
      endpoint: `${url.protocol}//${url.host}/api/${projectId}/store/`,
      key: url.username,
    };
  } catch {
    return null;
  }
}

function posthogCapture(key: string) {
  const host = (process.env.POSTHOG_HOST?.trim() || "https://us.i.posthog.com").replace(/\/$/, "");
  return { endpoint: `${host}/capture/`, key };
}

function report(work: Promise<unknown>) {
  void work.catch(() => undefined);
}

export function captureException(error: unknown, extra?: Record<string, string>) {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) return;
  const target = sentryStore(dsn);
  if (!target) return;
  const message = scrubObservability(error instanceof Error ? error.message : "unknown");
  const eventId = crypto.randomUUID().replaceAll("-", "");
  report(
    fetch(target.endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-sentry-auth": `Sentry sentry_version=7, sentry_key=${target.key}, sentry_client=basesaas/1.0`,
      },
      body: JSON.stringify({
        event_id: eventId,
        message,
        level: "error",
        platform: "node",
        extra: safeExtra(extra),
      }),
    }),
  );
}

export function captureEvent(event: string, extra?: Record<string, string>) {
  const key = process.env.POSTHOG_KEY?.trim();
  if (!key) return;
  const target = posthogCapture(key);
  const properties = safeExtra(extra) ?? {};
  const distinctId = properties.distinctId || "server";
  delete properties.distinctId;
  report(
    fetch(target.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        event: scrubObservability(event),
        distinct_id: distinctId,
        properties: { ...properties, $lib: "basesaas" },
      }),
    }),
  );
}
