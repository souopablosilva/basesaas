import { EntitlementError } from "./errors";

/**
 * `nextTotal` is the count after the mutation. Limit 20 allows the 20th insert (`nextTotal=20`)
 * and rejects the 21st (`nextTotal=21`).
 */
export function assertWithinLimit(limit: unknown, nextTotal: number, featureKey: string) {
  if (typeof limit !== "number" || nextTotal > limit) {
    throw new EntitlementError("O limite do plano foi atingido.", { featureKey, upgrade: true });
  }
}

export function assertFeatureEnabled(value: unknown, featureKey: string) {
  if (value !== true) {
    throw new EntitlementError("Este recurso não está incluso no plano.", { featureKey, upgrade: true });
  }
}
