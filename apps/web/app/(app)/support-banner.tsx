"use client";

import { trpc } from "@/lib/trpc";
import { useRouter } from "next/navigation";

export function SupportBanner() {
  const router = useRouter();
  const end = trpc.platform.endSupport.useMutation({
    onSuccess: () => {
      router.push("/platform/orgs");
      router.refresh();
    },
  });
  return (
    <p className="banner">
      Acompanhamento somente leitura.{" "}
      <button type="button" className="ghost" onClick={() => end.mutate()} disabled={end.isPending}>
        Encerrar
      </button>
    </p>
  );
}
