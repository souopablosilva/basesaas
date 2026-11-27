import { env } from "@saas/env";
import { IntegrationsPanel } from "../integrations-panel";
import { SettingsPanel } from "../settings-panel";

export default function PlatformSettingsPage() {
  return (
    <main className="stack">
      <header className="admin-head">
        <h1>Configurações</h1>
        <p className="muted">O que este clone faz. Chaves continuam só no env do deploy.</p>
      </header>
      <section className="admin-card">
        <h2>Identidade</h2>
        <dl className="admin-kv">
          <div>
            <dt>Nome</dt>
            <dd>{env.APP_NAME}</dd>
          </div>
          <div>
            <dt>APP_ID</dt>
            <dd>{env.APP_ID}</dd>
          </div>
          <div>
            <dt>URL</dt>
            <dd>{env.APP_URL}</dd>
          </div>
        </dl>
        <p className="muted">Trocar isso é variável de ambiente, não um campo daqui.</p>
      </section>
      <section className="admin-card">
        <h2>Operação</h2>
        <SettingsPanel />
      </section>
      <section className="admin-card">
        <h2>Integrações</h2>
        <IntegrationsPanel />
      </section>
    </main>
  );
}
