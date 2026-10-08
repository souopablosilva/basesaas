import type { Metadata } from "next";
import { env } from "@saas/env";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermsPage() {
  return (
    <main className="stack">
      <h1>Termos de uso</h1>
      <p className="muted">Texto inicial do kit. O clone substitui por termos próprios.</p>
      <p>
        O {env.APP_NAME} é oferecido como software. A organização é a unidade de cobrança. O plano starter é trial;
        growth e scale exigem pagamento (cartão recorrente ou PIX anual). A exclusão de conta está em
        `/app/settings/profile` e não apaga o workspace de outros membros.
      </p>
    </main>
  );
}
