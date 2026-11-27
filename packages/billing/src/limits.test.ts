import { describe, expect, it } from "vitest";
import { EntitlementError } from "./errors";
import { assertFeatureEnabled, assertWithinLimit } from "./limits";
import { formatPlanPrice } from "./plans";

describe("assertWithinLimit", () => {
  it("allows the last seat of a starter members cap", () => {
    expect(() => assertWithinLimit(3, 3, "limit.members")).not.toThrow();
  });

  it("rejects the 4th member on starter", () => {
    expect(() => assertWithinLimit(3, 4, "limit.members")).toThrow(EntitlementError);
  });

  it("rejects a quantity above the cap", () => {
    expect(() => assertWithinLimit(10, 11, "limit.members")).toThrow(EntitlementError);
  });

  it("rejects a missing numeric limit", () => {
    expect(() => assertWithinLimit(true, 1, "limit.members")).toThrow(EntitlementError);
  });
});

describe("formatPlanPrice", () => {
  it("formats BRL and free starter", () => {
    expect(formatPlanPrice(0)).toBe("Grátis");
    expect(formatPlanPrice(9900)).toMatch(/99/);
  });
});

describe("assertFeatureEnabled", () => {
  it("allows a module when true", () => {
    expect(() => assertFeatureEnabled(true, "module.example")).not.toThrow();
  });

  it("rejects a disabled module", () => {
    expect(() => assertFeatureEnabled(false, "module.example")).toThrow(EntitlementError);
  });
});
