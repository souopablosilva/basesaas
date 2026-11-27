import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { organizations, users } from "./auth-schema";

export * from "./auth-schema";

export const notes = pgTable(
  "notes",
  {
    id: uuid("id").default(sql`pg_catalog.gen_random_uuid()`).primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id),
    title: varchar("title", { length: 120 }).notNull(),
    body: text("body").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("notes_org_created_idx").on(table.organizationId, table.createdAt)],
);

export const planDefinitions = pgTable("plan_definitions", {
  key: varchar("key", { length: 32 }).primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("active"),
});

export const planVersions = pgTable(
  "plan_versions",
  {
    id: uuid("id").default(sql`pg_catalog.gen_random_uuid()`).primaryKey(),
    planKey: varchar("plan_key", { length: 32 })
      .notNull()
      .references(() => planDefinitions.key),
    version: integer("version").notNull(),
    priceCents: integer("price_cents").notNull(),
    currency: varchar("currency", { length: 8 }).notNull().default("BRL"),
    interval: varchar("interval", { length: 16 }).notNull().default("month"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("plan_versions_key_version_uidx").on(table.planKey, table.version)],
);

export const planEntitlements = pgTable(
  "plan_entitlements",
  {
    id: uuid("id").default(sql`pg_catalog.gen_random_uuid()`).primaryKey(),
    planVersionId: uuid("plan_version_id")
      .notNull()
      .references(() => planVersions.id, { onDelete: "cascade" }),
    featureKey: varchar("feature_key", { length: 64 }).notNull(),
    value: varchar("value", { length: 64 }).notNull(),
  },
  (table) => [uniqueIndex("plan_entitlements_version_key_uidx").on(table.planVersionId, table.featureKey)],
);

export const organizationBilling = pgTable(
  "organization_billing",
  {
    organizationId: uuid("organization_id")
      .primaryKey()
      .references(() => organizations.id, { onDelete: "restrict" }),
    status: varchar("status", { length: 16 }).notNull().default("trial"),
    planKey: varchar("plan_key", { length: 32 })
      .notNull()
      .default("starter")
      .references(() => planDefinitions.key),
    planVersionId: uuid("plan_version_id")
      .notNull()
      .references(() => planVersions.id),
    stripeCustomerId: varchar("stripe_customer_id", { length: 64 }),
    stripeSubscriptionId: varchar("stripe_subscription_id", { length: 64 }),
    trialEndsAt: timestamp("trial_ends_at"),
    currentPeriodEndsAt: timestamp("current_period_ends_at"),
    timezone: varchar("timezone", { length: 64 }).notNull().default("America/Sao_Paulo"),
    legalName: varchar("legal_name", { length: 200 }),
    taxId: varchar("tax_id", { length: 18 }),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    index("org_billing_status_idx").on(table.status, table.planKey),
    uniqueIndex("org_billing_stripe_customer_uidx").on(table.stripeCustomerId),
    uniqueIndex("org_billing_stripe_subscription_uidx").on(table.stripeSubscriptionId),
  ],
);

export const entitlementOverrides = pgTable(
  "entitlement_overrides",
  {
    id: uuid("id").default(sql`pg_catalog.gen_random_uuid()`).primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    featureKey: varchar("feature_key", { length: 64 }).notNull(),
    value: varchar("value", { length: 64 }).notNull(),
    reason: varchar("reason", { length: 500 }).notNull(),
    grantedByUserId: uuid("granted_by_user_id").references(() => users.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at"),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("entitlement_overrides_org_key_idx").on(table.organizationId, table.featureKey)],
);

export const usageCounters = pgTable(
  "usage_counters",
  {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    featureKey: varchar("feature_key", { length: 64 }).notNull(),
    periodKey: varchar("period_key", { length: 7 }).notNull(),
    count: integer("count").notNull().default(0),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.organizationId, table.featureKey, table.periodKey] })],
);

/** One row, id = default. Operational switches for this clone. Secrets stay in env. */
export const platformSettings = pgTable("platform_settings", {
  id: varchar("id", { length: 16 }).primaryKey().default("default"),
  signupEnabled: boolean("signup_enabled").notNull().default(true),
  supportEmail: varchar("support_email", { length: 200 }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  updatedByUserId: uuid("updated_by_user_id").references(() => users.id, { onDelete: "set null" }),
});

/** Non-secret provider ids chosen in /admin. Several rows per capability (payments). Secrets stay in env. */
export const platformIntegrationSelections = pgTable(
  "platform_integration_selections",
  {
    capability: varchar("capability", { length: 64 }).notNull(),
    providerId: varchar("provider_id", { length: 64 }).notNull(),
    enabled: boolean("enabled").notNull().default(true),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    updatedByUserId: uuid("updated_by_user_id").references(() => users.id, { onDelete: "set null" }),
  },
  (table) => [primaryKey({ columns: [table.capability, table.providerId] })],
);

export const billingEvents = pgTable(
  "billing_events",
  {
    id: uuid("id").default(sql`pg_catalog.gen_random_uuid()`).primaryKey(),
    organizationId: uuid("organization_id").references(() => organizations.id),
    provider: varchar("provider", { length: 32 }).notNull(),
    providerEventId: varchar("provider_event_id", { length: 128 }).notNull(),
    type: varchar("type", { length: 80 }).notNull(),
    status: varchar("status", { length: 16 }).notNull(),
    payloadHash: varchar("payload_hash", { length: 64 }).notNull(),
    lastError: varchar("last_error", { length: 500 }),
    attemptCount: integer("attempt_count").notNull().default(0),
    receivedAt: timestamp("received_at").defaultNow().notNull(),
    processedAt: timestamp("processed_at"),
  },
  (table) => [
    uniqueIndex("billing_events_provider_event_uidx").on(table.provider, table.providerEventId),
    index("billing_events_org_time_idx").on(table.organizationId, table.receivedAt),
    index("billing_events_status_idx").on(table.status, table.receivedAt),
  ],
);

export const supportSessions = pgTable(
  "support_sessions",
  {
    id: uuid("id").default(sql`pg_catalog.gen_random_uuid()`).primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    platformUserId: uuid("platform_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reason: varchar("reason", { length: 500 }).notNull(),
    mode: varchar("mode", { length: 16 }).notNull().default("read_only"),
    expiresAt: timestamp("expires_at").notNull(),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("support_sessions_org_idx").on(table.organizationId, table.createdAt)],
);

export const consents = pgTable(
  "consents",
  {
    id: uuid("id").default(sql`pg_catalog.gen_random_uuid()`).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 32 }).notNull(),
    grantedAt: timestamp("granted_at").defaultNow().notNull(),
    ipHash: varchar("ip_hash", { length: 64 }),
  },
  (table) => [index("consents_user_kind_idx").on(table.userId, table.kind)],
);
