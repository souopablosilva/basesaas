import { PlansPanel } from "../plans-panel";

export default function PlatformPlansPage() {
  return (
    <main className="stack">
      <header className="admin-head">
        <h1>Planos</h1>
        <p className="muted">Nome, preço e limites de cada plano. A página pública /pricing mostra o que está aqui.</p>
      </header>
      <PlansPanel />
    </main>
  );
}
