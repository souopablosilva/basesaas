import { OverviewPanel } from "./overview-panel";

export default function PlatformPage() {
  return (
    <main className="stack">
      <header className="admin-head">
        <h1>Visão</h1>
        <p className="muted">
          Clientes e o estado da cobrança deste clone. Chaves e provedores ficam em Configurações.
        </p>
      </header>
      <OverviewPanel />
    </main>
  );
}
