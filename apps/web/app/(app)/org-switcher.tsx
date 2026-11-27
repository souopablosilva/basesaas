"use client";

import { authClient } from "@saas/auth/client";
import { trpc } from "@/lib/trpc";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Org = { id: string; name: string; slug: string };

export function OrgSwitcher({
  initialOrgs,
  activeOrganizationId,
}: {
  initialOrgs: Org[];
  activeOrganizationId: string;
}) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const session = authClient.useSession();
  const [orgs, setOrgs] = useState<Org[]>(initialOrgs);
  const activeId = session.data?.session.activeOrganizationId || activeOrganizationId;

  useEffect(() => {
    if (session.isPending || !session.data?.user) return;
    let cancelled = false;
    void authClient.organization.list().then(({ data, error }) => {
      if (cancelled || error || !data?.length) return;
      setOrgs(data.map((org) => ({ id: org.id, name: org.name, slug: org.slug })));
    });
    return () => {
      cancelled = true;
    };
  }, [session.isPending, session.data?.user?.id]);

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
      <select aria-label="Organização" value={activeId} onChange={(event) => void onChange(event.target.value)}>
        {orgs.map((org) => (
          <option key={org.id} value={org.id}>
            {org.name}
          </option>
        ))}
      </select>
    </label>
  );
}
