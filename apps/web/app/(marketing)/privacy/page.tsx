import type { Metadata } from "next";
import { env } from "@saas/env";

export const metadata: Metadata = { title: "Privacidade" };

export default function PrivacyPage() {
  return (
    <main className="stack">
      <h1>Privacidade</h1>
      <p className="muted">Texto inicial do kit. O clone substitui por política própria (LGPD). Ver `docs/lgpd.md`.</p>
      <p>
        O {env.APP_NAME} trata dados de conta (nome, e-mail) e dados do workspace da organização. Não vendemos
        dados pessoais. Cookies de sessão e de acompanhamento são httpOnly. Logs de e-mail guardam hash do
        destinatário, não o endereço em claro.
      </p>
      <p>
        Base legal típica: execução de contrato e consentimento nos termos aceitos no cadastro. A exclusão da
        conta anonimiza o perfil; organizações das quais você é proprietário precisam ser transferidas antes.
      </p>
    </main>
  );
}
