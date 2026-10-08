import type { MetadataRoute } from "next";
import { env } from "@saas/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.APP_URL.replace(/\/$/, "");
  return ["", "/pricing", "/privacy", "/terms", "/sign-in", "/sign-up"].map((path) => ({
    url: `${base}${path || "/"}`,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.6,
  }));
}
