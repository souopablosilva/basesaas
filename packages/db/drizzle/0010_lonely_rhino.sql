DROP TABLE "notes" CASCADE;--> statement-breakpoint
DELETE FROM "plan_entitlements" WHERE "feature_key" IN ('module.notes', 'limit.notes');--> statement-breakpoint
DELETE FROM "entitlement_overrides" WHERE "feature_key" IN ('module.notes', 'limit.notes');--> statement-breakpoint
DELETE FROM "usage_counters" WHERE "feature_key" IN ('module.notes', 'limit.notes');
