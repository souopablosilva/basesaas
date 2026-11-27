ALTER TABLE "organization_billing" DROP CONSTRAINT "organization_billing_organization_id_organizations_id_fk";
--> statement-breakpoint
UPDATE "organization_billing" AS ob
SET "plan_version_id" = pv.id
FROM "plan_versions" AS pv
WHERE ob.plan_version_id IS NULL
  AND pv.plan_key = ob.plan_key
  AND pv.version = 1;
--> statement-breakpoint
ALTER TABLE "organization_billing" ALTER COLUMN "plan_version_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organization_billing" ADD CONSTRAINT "organization_billing_plan_key_plan_definitions_key_fk" FOREIGN KEY ("plan_key") REFERENCES "public"."plan_definitions"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_billing" ADD CONSTRAINT "organization_billing_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "org_billing_stripe_customer_uidx" ON "organization_billing" USING btree ("stripe_customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "org_billing_stripe_subscription_uidx" ON "organization_billing" USING btree ("stripe_subscription_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invitations_pending_org_email_uidx" ON "invitations" USING btree ("organization_id",lower("email")) WHERE "invitations"."status" = 'pending';--> statement-breakpoint
CREATE UNIQUE INDEX "members_org_user_uidx" ON "members" USING btree ("organization_id","user_id");