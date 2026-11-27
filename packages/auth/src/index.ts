import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { nextCookies } from "better-auth/next-js";
import { adminAc, defaultRoles } from "better-auth/plugins/admin/access";
import { admin as adminPlugin, emailOTP, magicLink, organization, twoFactor } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { eq } from "drizzle-orm";
import { APIError } from "better-auth/api";
import {
  countMembersAndPendingInvites,
  isEntitlementError,
  provisionOrganization,
  requireWithinLimit,
} from "@saas/billing";
import { getDb, getPlatformSettings } from "@saas/db";
import { members } from "@saas/db/schema";
import * as schema from "@saas/db/schema";
import { captureEvent, captureException, sessionCookieOptions, usesSecureCookies } from "@saas/security";
import { deliverEmail } from "./deliver-email";
import { ac, admin, finance, member, owner } from "./permissions";

async function assertMemberSeat(organizationId: string) {
  try {
    await requireWithinLimit(organizationId, "limit.members", async () => (await countMembersAndPendingInvites(organizationId)) + 1);
  } catch (error) {
    if (isEntitlementError(error)) {
      throw APIError.from("FORBIDDEN", { code: "PLAN_LIMIT_REACHED", message: error.message });
    }
    throw error;
  }
}

const appName = process.env.APP_NAME ?? "BaseSaaS";
const appUrl = process.env.BETTER_AUTH_URL ?? process.env.APP_URL ?? "http://localhost:3000";
const appHostname = new URL(appUrl).hostname;
// WebAuthn rejeita IP literal como rpID; em dev local o acesso é via localhost.
const passkeyRpId = /^\d+\.\d+\.\d+\.\d+$/.test(appHostname) || appHostname === "::1" ? "localhost" : appHostname;
const passkeyOrigins = [
  appUrl,
  appUrl.replace("localhost", "127.0.0.1"),
  appUrl.replace("127.0.0.1", "localhost"),
].filter((value, index, all) => all.indexOf(value) === index);
const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const isProd = process.env.NODE_ENV === "production";
const secureCookies = usesSecureCookies(appUrl);

export const auth = betterAuth({
  appName,
  baseURL: appUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [
    appUrl,
    appUrl.replace("localhost", "127.0.0.1"),
    appUrl.replace("127.0.0.1", "localhost"),
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ].filter((value, index, all): value is string => Boolean(value) && all.indexOf(value) === index),
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema,
    usePlural: true,
  }),
  advanced: {
    database: { joins: true, generateId: "uuid" },
    useSecureCookies: secureCookies,
    defaultCookieAttributes: sessionCookieOptions({ secure: secureCookies }),
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    requireEmailVerification: secureCookies,
    sendResetPassword: async ({ user, url }) => {
      await deliverEmail({ template: "password-reset", to: user.email, url });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      await deliverEmail({ template: "verify-email", to: user.email, url });
    },
  },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: isProd ? 10 : 100,
    storage: "database",
    customRules: isProd
      ? undefined
      : {
          "/sign-up/*": { window: 60, max: 50 },
          "/sign-in/*": { window: 60, max: 50 },
          "/send-verification-email": { window: 60, max: 50 },
          "/request-password-reset": { window: 60, max: 50 },
          "/email-otp/*": { window: 60, max: 50 },
          "/two-factor/*": { window: 60, max: 50 },
        },
  },
  plugins: [
    twoFactor({ issuer: appName }),
    passkey({
      rpID: passkeyRpId,
      rpName: appName,
      origin: passkeyOrigins,
    }),
    emailOTP({
      otpLength: 6,
      expiresIn: 60 * 5,
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "sign-in") return;
        try {
          await deliverEmail({ template: "email-otp", to: email, code: otp });
        } catch (error) {
          captureException(error, { template: "email-otp" });
        }
      },
    }),
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        await deliverEmail({ template: "magic-link", to: email, url });
      },
    }),
    organization({
      ac,
      roles: { owner, admin, member, finance },
      requireEmailVerificationOnInvitation: secureCookies,
      allowUserToCreateOrganization: true,
      organizationLimit: 5,
      membershipLimit: 50,
      organizationHooks: {
        afterCreateOrganization: async ({ organization }) => {
          await provisionOrganization(organization.id);
          captureEvent("org_created");
        },
        beforeCreateInvitation: async ({ organization }) => {
          await assertMemberSeat(organization.id);
        },
        beforeAddMember: async ({ organization }) => {
          await assertMemberSeat(organization.id);
        },
      },
      async sendInvitationEmail(data) {
        await deliverEmail({
          template: "org-invite",
          to: data.email,
          orgName: data.organization.name,
          inviterName: data.inviter.user.name,
          url: `${appUrl}/accept-invite/${data.id}`,
        });
      },
    }),
    adminPlugin({
      defaultRole: "user",
      adminRoles: ["super_admin"],
      bannedUserMessage: "Esta conta está bloqueada.",
      roles: {
        ...defaultRoles,
        super_admin: adminAc,
      },
    }),
    nextCookies(),
  ],
  databaseHooks: {
    user: {
      create: {
        before: async () => {
          const settings = await getPlatformSettings();
          if (!settings.signupEnabled) {
            throw APIError.from("FORBIDDEN", {
              code: "SIGNUP_CLOSED",
              message: "O cadastro de novas contas está fechado.",
            });
          }
        },
        after: async (user) => {
          if (!user.email) return;
          try {
            await deliverEmail({ template: "welcome", to: user.email, url: `${appUrl}/app` });
          } catch (error) {
            captureException(error, { template: "welcome" });
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const [membership] = await getDb()
            .select({ organizationId: members.organizationId })
            .from(members)
            .where(eq(members.userId, session.userId))
            .limit(1);
          return {
            data: {
              ...session,
              activeOrganizationId: membership?.organizationId ?? null,
            },
          };
        },
      },
    },
  },
});

export type Auth = typeof auth;
