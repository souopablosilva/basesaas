import { MembersPanel } from "./members-panel";

export default function MembersPage() {
  return (
    <main>
      <h1>Membros</h1>
      <p>Convites usam o provedor de e-mail ativo. Em dev, o link aparece no log se o transporte for `log`.</p>
      <MembersPanel />
    </main>
  );
}
