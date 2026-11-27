import { createHash } from "node:crypto";

export function hashEmail(email: string) {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export function idempotencyKey(input: { template: string; to: string; url?: string; code?: string }) {
  const codeHash = input.code ? createHash("sha256").update(input.code).digest("hex") : "";
  const material = `${input.template}:${input.to.trim().toLowerCase()}:${input.url ?? ""}:${codeHash}`;
  return createHash("sha256").update(material).digest("hex");
}
