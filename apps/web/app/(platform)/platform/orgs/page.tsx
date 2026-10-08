import { OrgsPanel } from "./orgs-panel";

export default function PlatformOrgsPage() {
  return (
    <main>
      <h1>Organizações</h1>
      <p>Acompanhamento é somente leitura, 30 minutos, com motivo. O cookie não carrega o org id.</p>
      <OrgsPanel />
    </main>
  );
}
