/** Optional Sentry/PostHog. No-op without env. Never log PII. */
export function captureException(error: unknown, extra?: Record<string, string>) {
  if (!process.env.SENTRY_DSN?.trim()) return;
  const message = error instanceof Error ? error.message : "unknown";
  console.error(JSON.stringify({ level: "error", sentry: true, message, ...extra }));
}

export function captureEvent(event: string, extra?: Record<string, string>) {
  if (!process.env.POSTHOG_KEY?.trim()) return;
  console.info(JSON.stringify({ level: "info", posthog: true, event, ...extra }));
}