"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

function anonId() {
  const key = "saas-anon";
  const existing = window.sessionStorage.getItem(key);
  if (existing && /^[a-z0-9-]{16,64}$/i.test(existing)) return existing;
  const created = crypto.randomUUID();
  window.sessionStorage.setItem(key, created);
  return created;
}

function send(body: Record<string, string>) {
  void fetch("/api/observe", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => undefined);
}

export function ObserveBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    send({ event: "page_view", path: pathname, distinctId: anonId() });
  }, [pathname]);

  useEffect(() => {
    function onError(event: ErrorEvent) {
      send({
        event: "client_error",
        path: window.location.pathname,
        message: String(event.message || "client_error").slice(0, 180),
        distinctId: anonId(),
      });
    }
    window.addEventListener("error", onError);
    return () => window.removeEventListener("error", onError);
  }, []);

  return null;
}
