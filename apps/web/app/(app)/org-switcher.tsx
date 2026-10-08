"use client";

import { authClient } from "@saas/auth/client";
import { trpc } from "@/lib/trpc";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Org = { id: string; name: string; slug: string };

export function OrgSwitcher() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const session = authClient.useSession();
  const [orgs, setOrgs] = useState<Org[]>([]);
  const activeId = session.data?.session.activeOrganizationId ?? "";

  async function load() {
    const { data } = await authClient.organization.list();
    setOrgs((data ?? []) as Org[]);
  }

  useEffect(() => {
    void load();
  }, [activeId]);

  async function onChange(organizationId: string) {
    if (!organizationId || organizationId === activeId) return;
    const { error } = await authClient.organization.setActive({ organizationId });
    if (error) return;
    await utils.invalidate();
    router.refresh();
  }

  if (orgs.length === 0) return null;

  return (
    <label className="switcher">
      <span className="muted">Org</span>
      <select value={activeId} onChange={(event) => void onChange(event.target.value)}>
        {orgs.map((org) => (
          <option key={org.id} value={org.id}>
            {org.name}
          </option>
        ))}
      </select>
    </label>
  );
}
