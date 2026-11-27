import { OrgsPanel } from "./orgs-panel";

export default function PlatformOrgsPage() {
  return (
    <main className="stack">
      <header className="admin-head">
        <h1>Clientes</h1>
        <p className="muted">Acompanhamento é somente leitura, 30 minutos, com motivo. O cookie não carrega o org id.</p>
      </header>
      <OrgsPanel />
    </main>
  );
}
