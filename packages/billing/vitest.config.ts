import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const envPath = resolve(__dirname, "../../.env");
if (existsSync(envPath) && !process.env.DATABASE_URL) {
  const match = readFileSync(envPath, "utf8").match(/^DATABASE_URL=(.*)$/m);
  if (match?.[1]) process.env.DATABASE_URL = match[1].trim().replace(/^["']|["']$/g, "");
}

export default defineConfig({
  test: {
    environment: "node",
  },
});
