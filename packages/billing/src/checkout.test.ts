import { describe, expect, it } from "vitest";
import { checkoutPolicyError } from "./checkout";

describe("checkoutPolicyError", () => {
  it("rejects PIX on starter", () => {
    expect(checkoutPolicyError("starter", "pix")).toMatch(/starter/);
  });

  it("allows PIX on growth and scale", () => {
    expect(checkoutPolicyError("growth", "pix")).toBeNull();
    expect(checkoutPolicyError("scale", "pix")).toBeNull();
  });

  it("allows card on starter", () => {
    expect(checkoutPolicyError("starter", "card")).toBeNull();
  });
});
