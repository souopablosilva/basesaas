ALTER TABLE "platform_integration_selections" ADD COLUMN "enabled" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "platform_integration_selections" DROP CONSTRAINT "platform_integration_selections_pkey";
--> statement-breakpoint
ALTER TABLE "platform_integration_selections" ADD CONSTRAINT "platform_integration_selections_capability_provider_id_pk" PRIMARY KEY("capability","provider_id");
