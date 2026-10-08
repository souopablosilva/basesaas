import { NotesPanel } from "./notes-panel";
import { PlanUsage } from "./plan-usage";

export default function NotesPage() {
  return (
    <main className="stack">
      <h1>Notas</h1>
      <p>Tudo aqui é filtrado pela organização ativa. Copie este padrão para o domínio do produto.</p>
      <PlanUsage />
      <NotesPanel />
    </main>
  );
}
