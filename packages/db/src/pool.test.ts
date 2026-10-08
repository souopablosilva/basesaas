import { describe, expect, it } from "vitest";
import { postgresPoolOptions } from "./pool";

describe("postgresPoolOptions", () => {
  it("uses a long-running Railway pool", () => {
    const options = postgresPoolOptions();
    expect(options.max).toBe(8);
    expect(options.prepare).toBe(false);
    expect(options.idle_timeout).toBe(20);
    expect(options.connect_timeout).toBe(15);
  });
});
