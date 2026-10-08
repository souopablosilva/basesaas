import { createAuthClient } from "better-auth/react";
import { adminClient, magicLinkClient, organizationClient, twoFactorClient } from "better-auth/client/plugins";
import { ac, admin, member, owner } from "./permissions";

export const authClient = createAuthClient({
  plugins: [
    twoFactorClient(),
    magicLinkClient(),
    organizationClient({
      ac,
      roles: { owner, admin, member },
    }),
    adminClient(),
  ],
});
