import type { Metadata } from "next";
import { createTRPCContext, appRouter } from "@saas/api";
import { auth } from "@saas/auth";
import { headers } from "next/headers";
import Link from "next/link";

export const metadata: Metadata = { title: "Planos" };

export default async function PricingPage() {
  const headerList = await headers();
  const [catalog, session] = await Promise.all([
    appRouter.createCaller(await createTRPCContext({ headers: headerList })).billing.catalog(),
    auth.api.getSession({ headers: headerList, query: { disableCookieCache: true } }),
  ]);
  const cta = session ? "/app/settings/billing" : "/sign-up?callbackUrl=/app/settings/billing";

  return (
    <main className="wide stack">
      <h1>Planos</h1>
      <p className="muted">Preços em BRL. PIX é 1 ano à vista em growth e scale — o valor one-shot vive no Price da Stripe, não neste catálogo.</p>
      <section className="plans">
        {catalog.plans.map((plan) => (
          <article className="plan" key={plan.key}>
            <h2>{plan.name}</h2>
            <p>
              <strong>{plan.priceLabel}</strong>
              {plan.interval ? <span className="muted"> / {plan.interval}</span> : null}
            </p>
            <ul className="muted">
              <li>{plan.entitlements["limit.members"]} pessoas na equipe</li>
              <li>{plan.entitlements["limit.notes"].toLocaleString("pt-BR")} notas</li>
              <li>{plan.entitlements["quota.emails"].toLocaleString("pt-BR")} e-mails / mês</li>
            </ul>
            {plan.key === "starter" ? (
              <Link className="button" href={session ? "/app" : "/sign-up"}>
                Começar grátis
              </Link>
            ) : (
              <div className="stack">
                {catalog.methods.card ? (
                  <Link className="button" href={cta}>
                    Assinar no cartão
                  </Link>
                ) : (
                  <p className="muted">Cartão ainda não está ligado neste deploy.</p>
                )}
                {catalog.methods.pix ? (
                  <Link className="button ghost" href={cta}>
                    Pagar 1 ano no PIX
                  </Link>
                ) : null}
              </div>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
