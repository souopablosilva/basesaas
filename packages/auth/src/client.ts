import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  emailOTPClient,
  magicLinkClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { passkeyClient } from "@better-auth/passkey/client";
import { ac, admin, finance, member, owner } from "./permissions";

export const authClient = createAuthClient({
  plugins: [
    twoFactorClient({ twoFactorPage: "/two-factor" }),
    emailOTPClient(),
    magicLinkClient(),
    passkeyClient(),
    organizationClient({
      ac,
      roles: { owner, admin, member, finance },
    }),
    adminClient(),
  ],
});
