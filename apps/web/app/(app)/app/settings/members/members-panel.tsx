"use client";

import { authClient } from "@saas/auth/client";
import { ASSIGNABLE_ROLES, canManageOrg, roleLabel } from "@/lib/org-role";
import { useEffect, useState } from "react";

type MemberRow = {
  id: string;
  role: string;
  userId: string;
  user: { id: string; name: string; email: string };
};

type InvitationRow = {
  id: string;
  email: string;
  role: string | null;
  status: string;
};

export function MembersPanel() {
  const session = authClient.useSession();
  const userId = session.data?.user.id;
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [invites, setInvites] = useState<InvitationRow[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function load() {
    const [{ data: memberList }, { data: inviteList }, { data: me }] = await Promise.all([
      authClient.organization.listMembers(),
      authClient.organization.listInvitations(),
      authClient.organization.getActiveMember(),
    ]);
    const listed = Array.isArray(memberList) ? memberList : (memberList?.members ?? []);
    setMembers(listed as MemberRow[]);
    const rawInvites = Array.isArray(inviteList) ? inviteList : [];
    setInvites(rawInvites.filter((invite) => invite.status === "pending") as InvitationRow[]);
    setRole(me?.role ?? null);
  }

  useEffect(() => {
    void load();
  }, [session.data?.session.activeOrganizationId]);

  const manage = canManageOrg(role);

  async function onInvite(formData: FormData) {
    setPending(true);
    setError(null);
    const { error: inviteError } = await authClient.organization.inviteMember({
      email: String(formData.get("email") ?? "").trim(),
      role: String(formData.get("role") ?? "member") as "admin" | "member" | "finance",
    });
    setPending(false);
    if (inviteError) {
      setError(inviteError.message ?? "Não foi possível convidar.");
      return;
    }
    await load();
  }

  async function onCancel(invitationId: string) {
    setError(null);
    const { error: cancelError } = await authClient.organization.cancelInvitation({ invitationId });
    if (cancelError) {
      setError(cancelError.message ?? "Não foi possível cancelar.");
      return;
    }
    await load();
  }

  async function onRemove(memberIdOrEmail: string) {
    setError(null);
    const { error: removeError } = await authClient.organization.removeMember({ memberIdOrEmail });
    if (removeError) {
      setError(removeError.message ?? "Não foi possível remover.");
      return;
    }
    await load();
  }

  async function onRole(memberId: string, nextRole: string) {
    setError(null);
    const { error: roleError } = await authClient.organization.updateMemberRole({
      memberId,
      role: nextRole,
    });
    if (roleError) {
      setError(roleError.message ?? "Não foi possível alterar o papel.");
      return;
    }
    await load();
  }

  return (
    <div className="stack">
      {manage ? (
        <form className="stack" action={onInvite}>
          <label>
            E-mail
            <input name="email" type="email" required autoComplete="off" />
          </label>
          <label>
            Papel
            <select name="role" defaultValue="member">
              {ASSIGNABLE_ROLES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={pending}>
            {pending ? "Enviando…" : "Convidar"}
          </button>
        </form>
      ) : (
        <p className="muted">Só proprietário e admin convidam pessoas.</p>
      )}
      {error ? <p className="error">{error}</p> : null}

      <h2>Pessoas</h2>
      {members.map((member) => (
        <article className="note row" key={member.id}>
          <div>
            <strong>{member.user.name}</strong>
            <p className="muted">
              {member.user.email} · {roleLabel(member.role)}
            </p>
          </div>
          {manage && member.userId !== userId && member.role !== "owner" ? (
            <div className="row">
              <select
                value={member.role}
                onChange={(event) => void onRole(member.id, event.target.value)}
              >
                {ASSIGNABLE_ROLES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <button type="button" className="ghost" onClick={() => void onRemove(member.id)}>
                Remover
              </button>
            </div>
          ) : null}
        </article>
      ))}

      {invites.length > 0 ? <h2>Convites pendentes</h2> : null}
      {invites.map((invite) => (
        <article className="note row" key={invite.id}>
          <div>
            <strong>{invite.email}</strong>
            <p className="muted">{roleLabel(invite.role)} · pendente</p>
          </div>
          {manage ? (
            <button type="button" className="ghost" onClick={() => void onCancel(invite.id)}>
              Cancelar
            </button>
          ) : null}
        </article>
      ))}
    </div>
  );
}
