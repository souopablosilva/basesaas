export class EntitlementError extends Error {
  readonly featureKey?: string;
  readonly upgrade: boolean;

  constructor(message: string, options?: { featureKey?: string; upgrade?: boolean }) {
    super(message);
    this.name = "EntitlementError";
    this.featureKey = options?.featureKey;
    this.upgrade = options?.upgrade ?? true;
  }
}

export class BillingBlockedError extends Error {
  readonly status: string;

  constructor(status: string) {
    super(status === "suspended" ? "Organização suspensa." : "Atualize o plano para continuar.");
    this.name = "BillingBlockedError";
    this.status = status;
  }
}

export class BillingConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BillingConfigError";
  }
}
