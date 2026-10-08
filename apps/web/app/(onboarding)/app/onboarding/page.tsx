"use client";

import { authClient } from "@saas/auth/client";
import { slugify } from "@/lib/slugify";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function OnboardingPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    const name = String(formData.get("name") ?? "").trim();
    const slug = slugify(name);
    setPending(true);
    setError(null);
    const { error: createError } = await authClient.organization.create({
      name,
      slug: slug || `org-${Date.now()}`,
    });
    setPending(false);
    if (createError) {
      setError(createError.message ?? "Não foi possível criar a organização.");
      return;
    }
    router.push("/app");
    router.refresh();
  }

  return (
    <main>
      <h1>Sua organização</h1>
      <p>O workspace isola os dados deste SaaS. Depois você convida o time.</p>
      <form className="stack" action={onSubmit}>
        <label>
          Nome
          <input name="name" required minLength={2} placeholder="Acme" />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" disabled={pending}>
          {pending ? "Criando…" : "Continuar"}
        </button>
      </form>
    </main>
  );
}
