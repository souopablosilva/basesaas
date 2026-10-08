import { describe, expect, it } from "vitest";
import { listPaymentProviders, resolveEnabledPaymentProviders } from "./catalog";

const keyed = {
  STRIPE_SECRET_KEY: "sk_test",
  STRIPE_PRICE_GROWTH_PIX: "price_growth_pix",
  STRIPE_PRICE_SCALE_PIX: "price_scale_pix",
};

describe("listPaymentProviders", () => {
  it("lists vendors without treating any of them as the only option", () => {
    const catalog = listPaymentProviders({});
    expect(catalog.map((item) => item.id)).toEqual(["stripe", "stripe_pix", "abacatepay"]);
    expect(catalog.every((item) => !item.selectable)).toBe(true);
    expect(catalog.find((item) => item.id === "abacatepay")?.implemented).toBe(false);
  });

  it("marks Stripe card and PIX independently when env is present", () => {
    const catalog = listPaymentProviders(keyed);
    expect(catalog.find((item) => item.id === "stripe")?.selectable).toBe(true);
    expect(catalog.find((item) => item.id === "stripe_pix")?.selectable).toBe(true);
  });

  it("does not enable PIX from the card key alone", () => {
    const catalog = listPaymentProviders({ STRIPE_SECRET_KEY: "sk_test" });
    expect(catalog.find((item) => item.id === "stripe")?.selectable).toBe(true);
    expect(catalog.find((item) => item.id === "stripe_pix")?.selectable).toBe(false);
  });
});

describe("resolveEnabledPaymentProviders", () => {
  it("can keep card and PIX on together", () => {
    expect(
      resolveEnabledPaymentProviders({
        env: keyed,
        selections: [
          { providerId: "stripe", enabled: true },
          { providerId: "stripe_pix", enabled: true },
        ],
      }).ids,
    ).toEqual(["stripe", "stripe_pix"]);
  });

  it("honors an explicit empty platform choice (trial only)", () => {
    expect(
      resolveEnabledPaymentProviders({
        env: { ...keyed, STRIPE_PIX_ENABLED: "true" },
        selections: [
          { providerId: "stripe", enabled: false },
          { providerId: "stripe_pix", enabled: false },
        ],
      }),
    ).toEqual({ ids: [], source: "platform" });
  });

  it("falls back to env when the admin has not chosen yet", () => {
    expect(resolveEnabledPaymentProviders({ env: { ...keyed, STRIPE_PIX_ENABLED: "true" } })).toEqual({
      ids: ["stripe", "stripe_pix"],
      source: "env",
    });
  });

  it("drops a saved vendor that lost its env credentials", () => {
    expect(
      resolveEnabledPaymentProviders({
        env: {},
        selections: [{ providerId: "stripe", enabled: true }],
      }).ids,
    ).toEqual([]);
  });

  it("ignores AbacatePay until the transport exists", () => {
    expect(
      resolveEnabledPaymentProviders({
        env: { ABACATEPAY_API_KEY: "abc" },
        selections: [{ providerId: "abacatepay", enabled: true }],
      }).ids,
    ).toEqual([]);
  });
});
