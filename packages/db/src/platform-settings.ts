import { eq } from "drizzle-orm";
import { getDb } from "./client";
import { platformSettings } from "./schema";

const DEFAULTS = { signupEnabled: true, supportEmail: "" };

export async function getPlatformSettings() {
  try {
    const [row] = await getDb()
      .select({
        signupEnabled: platformSettings.signupEnabled,
        supportEmail: platformSettings.supportEmail,
      })
      .from(platformSettings)
      .where(eq(platformSettings.id, "default"))
      .limit(1);
    if (!row) return DEFAULTS;
    return { signupEnabled: row.signupEnabled, supportEmail: row.supportEmail ?? "" };
  } catch {
    return DEFAULTS;
  }
}

export async function savePlatformSettings(input: {
  signupEnabled: boolean;
  supportEmail: string | null;
  updatedByUserId: string | null;
}) {
  await getDb()
    .insert(platformSettings)
    .values({
      id: "default",
      signupEnabled: input.signupEnabled,
      supportEmail: input.supportEmail,
      updatedByUserId: input.updatedByUserId,
    })
    .onConflictDoUpdate({
      target: platformSettings.id,
      set: {
        signupEnabled: input.signupEnabled,
        supportEmail: input.supportEmail,
        updatedByUserId: input.updatedByUserId,
        updatedAt: new Date(),
      },
    });
}
