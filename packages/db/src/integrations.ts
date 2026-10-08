import { and, eq, ne } from "drizzle-orm";
import { getDb } from "./client";
import { platformIntegrationSelections } from "./schema";

export async function listIntegrationSelections(capability: string) {
  return getDb()
    .select()
    .from(platformIntegrationSelections)
    .where(eq(platformIntegrationSelections.capability, capability));
}

/** Enabled row for exclusive capabilities (email). */
export async function getIntegrationSelection(capability: string) {
  const [row] = await getDb()
    .select()
    .from(platformIntegrationSelections)
    .where(
      and(eq(platformIntegrationSelections.capability, capability), eq(platformIntegrationSelections.enabled, true)),
    )
    .limit(1);
  return row ?? null;
}

export async function setIntegrationEnabled(input: {
  capability: string;
  providerId: string;
  enabled: boolean;
  exclusive?: boolean;
  updatedByUserId: string;
}) {
  const db = getDb();
  if (input.exclusive && input.enabled) {
    await db
      .update(platformIntegrationSelections)
      .set({
        enabled: false,
        updatedAt: new Date(),
        updatedByUserId: input.updatedByUserId,
      })
      .where(
        and(
          eq(platformIntegrationSelections.capability, input.capability),
          ne(platformIntegrationSelections.providerId, input.providerId),
        ),
      );
  }

  const [row] = await db
    .insert(platformIntegrationSelections)
    .values({
      capability: input.capability,
      providerId: input.providerId,
      enabled: input.enabled,
      updatedByUserId: input.updatedByUserId,
    })
    .onConflictDoUpdate({
      target: [platformIntegrationSelections.capability, platformIntegrationSelections.providerId],
      set: {
        enabled: input.enabled,
        updatedByUserId: input.updatedByUserId,
        updatedAt: new Date(),
      },
    })
    .returning();
  return row;
}
