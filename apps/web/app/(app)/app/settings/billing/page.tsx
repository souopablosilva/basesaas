import { BillingPanel } from "./billing-panel";

export default function BillingSettingsPage() {
  return (
    <main>
      <h1>Cobrança</h1>
      <p>O checkout é na Stripe. O produto só libera depois do webhook assinado — o retorno de sucesso da página não conta.</p>
      <BillingPanel />
    </main>
  );
}
