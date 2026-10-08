"use client";

import { authClient } from "@saas/auth/client";
import { canManageOrg } from "@/lib/org-role";
import { slugify } from "@/lib/slugify";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Org = { id: string; name: string; slug: string };

export default function OrganizationSettingsPage() {
  const router = useRouter();
  const session = authClient.useSession();
  const [org, setOrg] = useState<Org | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [createPending, setCreatePending] = useState(false);

  async function load() {
    const [{ data: full }, { data: member }] = await Promise.all([
      authClient.organization.getFullOrganization(),
      authClient.organization.getActiveMember(),
    ]);
    if (full) setOrg({ id: full.id, name: full.name, slug: full.slug });
    setRole(member?.role ?? null);
  }

  useEffect(() => {
    void load();
  }, [session.data?.session.activeOrganizationId]);

  async function onSave(formData: FormData) {
    const name = String(formData.get("name") ?? "").trim();
    const slug = slugify(String(formData.get("slug") ?? name));
    setPending(true);
    setError(null);
    const { error: updateError } = await authClient.organization.update({
      data: { name, slug },
    });
    setPending(false);
    if (updateError) {
      setError(updateError.message ?? "Não foi possível salvar.");
      return;
    }
    await load();
    router.refresh();
  }

  async function onCreate(formData: FormData) {
    const name = String(formData.get("newName") ?? "").trim();
    setCreatePending(true);
    setError(null);
    const { error: createError } = await authClient.organization.create({
      name,
      slug: slugify(name) || `org-${Date.now()}`,
    });
    setCreatePending(false);
    if (createError) {
      setError(createError.message ?? "Não foi possível criar a organização.");
      return;
    }
    router.push("/app");
    router.refresh();
  }

  async function onLeave() {
    if (!org || role === "owner") return;
    setError(null);
    const { error: leaveError } = await authClient.organization.leave({ organizationId: org.id });
    if (leaveError) {
      setError(leaveError.message ?? "Não foi possível sair.");
      return;
    }
    router.push("/app");
    router.refresh();
  }

  const manage = canManageOrg(role);

  return (
    <main className="stack">
      <h1>Organização</h1>
      {org ? (
        <form className="stack" action={onSave}>
          <label>
            Nome
            <input name="name" defaultValue={org.name} required minLength={2} disabled={!manage} />
          </label>
          <label>
            Slug
            <input name="slug" defaultValue={org.slug} required minLength={2} disabled={!manage} />
          </label>
          {manage ? (
            <button type="submit" disabled={pending}>
              {pending ? "Salvando…" : "Salvar"}
            </button>
          ) : (
            <p className="muted">Só proprietário e admin alteram estes dados.</p>
          )}
        </form>
      ) : (
        <p>Carregando…</p>
      )}

      {role && role !== "owner" ? (
        <p>
          <button type="button" className="ghost" onClick={() => void onLeave()}>
            Sair desta organização
          </button>
        </p>
      ) : null}

      <h2>Nova organização</h2>
      <p className="muted">Até 5 workspaces por conta. O switcher no topo troca o contexto ativo.</p>
      <form className="stack" action={onCreate}>
        <label>
          Nome
          <input name="newName" required minLength={2} placeholder="Outro workspace" />
        </label>
        <button type="submit" disabled={createPending}>
          {createPending ? "Criando…" : "Criar e entrar"}
        </button>
      </form>
      {error ? <p className="error">{error}</p> : null}
    </main>
  );
}
