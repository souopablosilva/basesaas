import { describe, expect, it } from "vitest";
import { appUrlSchema, readEnv } from "./index";

describe("APP_URL", () => {
  it("allows local http", () => {
    expect(appUrlSchema.parse("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("rejects http on a public host", () => {
    expect(() => appUrlSchema.parse("http://example.com")).toThrow();
  });

  it("allows https on a public host", () => {
    expect(appUrlSchema.parse("https://app.example.com")).toBe("https://app.example.com");
  });
});

describe("readEnv", () => {
  it("treats a blank Resend key as unset", () => {
    expect(readEnv({ NODE_ENV: "test", RESEND_API_KEY: "  " }).RESEND_API_KEY).toBeUndefined();
  });

  it("treats a blank coffee url as unset and keeps a valid one", () => {
    expect(readEnv({ NODE_ENV: "test", COFFEE_URL: " " }).COFFEE_URL).toBeUndefined();
    expect(readEnv({ NODE_ENV: "test", COFFEE_URL: "https://ko-fi.com/exemplo" }).COFFEE_URL).toBe(
      "https://ko-fi.com/exemplo",
    );
  });
});
