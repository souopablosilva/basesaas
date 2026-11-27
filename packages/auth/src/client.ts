import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  emailOTPClient,
  magicLinkClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { ac, admin, finance, member, owner } from "./permissions";

export const authClient = createAuthClient({
  plugins: [
    twoFactorClient({ twoFactorPage: "/two-factor" }),
    emailOTPClient(),
    magicLinkClient(),
    organizationClient({
      ac,
      roles: { owner, admin, member, finance },
    }),
    adminClient(),
  ],
});
