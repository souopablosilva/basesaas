CREATE TABLE "entitlement_overrides" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"feature_key" varchar(64) NOT NULL,
	"value" varchar(64) NOT NULL,
	"reason" varchar(500) NOT NULL,
	"granted_by_user_id" uuid,
	"expires_at" timestamp,
	"revoked_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_billing" (
	"organization_id" uuid PRIMARY KEY NOT NULL,
	"status" varchar(16) DEFAULT 'trial' NOT NULL,
	"plan_key" varchar(32) DEFAULT 'starter' NOT NULL,
	"plan_version_id" uuid,
	"stripe_customer_id" varchar(64),
	"stripe_subscription_id" varchar(64),
	"trial_ends_at" timestamp,
	"current_period_ends_at" timestamp,
	"timezone" varchar(64) DEFAULT 'America/Sao_Paulo' NOT NULL,
	"legal_name" varchar(200),
	"tax_id" varchar(18),
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "plan_definitions" (
	"key" varchar(32) PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"status" varchar(16) DEFAULT 'active' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan_entitlements" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid() NOT NULL,
	"plan_version_id" uuid NOT NULL,
	"feature_key" varchar(64) NOT NULL,
	"value" varchar(64) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan_versions" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid() NOT NULL,
	"plan_key" varchar(32) NOT NULL,
	"version" integer NOT NULL,
	"price_cents" integer NOT NULL,
	"currency" varchar(8) DEFAULT 'BRL' NOT NULL,
	"interval" varchar(16) DEFAULT 'month' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usage_counters" (
	"organization_id" uuid NOT NULL,
	"feature_key" varchar(64) NOT NULL,
	"period_key" varchar(7) NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "usage_counters_organization_id_feature_key_period_key_pk" PRIMARY KEY("organization_id","feature_key","period_key")
);
--> statement-breakpoint
ALTER TABLE "entitlement_overrides" ADD CONSTRAINT "entitlement_overrides_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlement_overrides" ADD CONSTRAINT "entitlement_overrides_granted_by_user_id_users_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_billing" ADD CONSTRAINT "organization_billing_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_billing" ADD CONSTRAINT "organization_billing_plan_version_id_plan_versions_id_fk" FOREIGN KEY ("plan_version_id") REFERENCES "public"."plan_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_entitlements" ADD CONSTRAINT "plan_entitlements_plan_version_id_plan_versions_id_fk" FOREIGN KEY ("plan_version_id") REFERENCES "public"."plan_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_versions" ADD CONSTRAINT "plan_versions_plan_key_plan_definitions_key_fk" FOREIGN KEY ("plan_key") REFERENCES "public"."plan_definitions"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_counters" ADD CONSTRAINT "usage_counters_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entitlement_overrides_org_key_idx" ON "entitlement_overrides" USING btree ("organization_id","feature_key");--> statement-breakpoint
CREATE INDEX "org_billing_status_idx" ON "organization_billing" USING btree ("status","plan_key");--> statement-breakpoint
CREATE UNIQUE INDEX "plan_entitlements_version_key_uidx" ON "plan_entitlements" USING btree ("plan_version_id","feature_key");--> statement-breakpoint
CREATE UNIQUE INDEX "plan_versions_key_version_uidx" ON "plan_versions" USING btree ("plan_key","version");