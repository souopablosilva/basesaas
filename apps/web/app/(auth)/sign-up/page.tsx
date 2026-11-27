import { getPlatformSettings } from "@saas/db";
import Link from "next/link";
import { SignUpForm } from "./sign-up-form";

export default async function SignUpPage() {
  const settings = await getPlatformSettings();
  if (!settings.signupEnabled) {
    return (
      <main>
        <h1>Cadastro fechado</h1>
        <p>O cadastro de novas contas está fechado.</p>
        <p className="auth-lead">
          <Link href="/sign-in">Entrar</Link>
        </p>
      </main>
    );
  }
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  return <SignUpForm googleEnabled={googleEnabled} />;
}
