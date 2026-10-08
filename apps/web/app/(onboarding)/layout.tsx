import { resolveAppGate } from "@saas/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  const gate = await resolveAppGate(await headers());
  if (gate.kind === "unauthenticated") redirect("/sign-in");
  if (gate.kind === "member") redirect("/app");
  return children;
}
