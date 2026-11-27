import type { Metadata } from "next";
import type { ReactNode } from "react";
import { env } from "@saas/env";
import { Providers } from "@/lib/providers";
import { ObserveBeacon } from "./observe-beacon";
import { PaletteScript } from "./palette-script";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: env.APP_NAME,
    template: `%s · ${env.APP_NAME}`,
  },
  description: "Auth, organizações, PIX e e-mail prontos para o próximo SaaS.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <PaletteScript />
        <Providers>
          <ObserveBeacon />
          {children}
        </Providers>
      </body>
    </html>
  );
}
