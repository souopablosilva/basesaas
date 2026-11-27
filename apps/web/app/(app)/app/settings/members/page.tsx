import { MembersPanel } from "./members-panel";

export default function MembersPage() {
  return (
    <main>
      <h1>Equipe</h1>
      <p className="muted">
        Proprietário responde pela organização. Admin opera a conta e pode criar outros admins. Financeiro mexe na
        cobrança. Membro usa o produto.
      </p>
      <p>Convites usam o provedor de e-mail ativo. Em dev, o link aparece no log se o transporte for `log`.</p>
      <MembersPanel />
    </main>
  );
}
