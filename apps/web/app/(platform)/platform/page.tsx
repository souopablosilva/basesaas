import { IntegrationsPanel } from "./integrations-panel";

export default function PlatformPage() {
  return (
    <main className="stack">
      <h1>Integrações</h1>
      <p>
        Ligue as integrações que este clone deve usar. E-mail é um transporte por vez; pagamentos aceitam
        vários ao mesmo tempo. Chaves nunca entram neste painel — só no env do deploy.
      </p>
      <IntegrationsPanel />
    </main>
  );
}
