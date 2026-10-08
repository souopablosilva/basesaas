import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  countNotes,
  isEntitlementError,
  requireEntitlement,
  requireWithinLimit,
} from "@saas/billing";
import { getDb } from "@saas/db";
import { notes } from "@saas/db/schema";
import { router, tenantProcedure, tenantWriteProcedure } from "./trpc";

function rethrowEntitlement(error: unknown): never {
  if (isEntitlementError(error)) {
    throw new TRPCError({ code: "FORBIDDEN", message: error.message });
  }
  throw error;
}

const noteId = z.string().uuid();

export const notesRouter = router({
  list: tenantProcedure.query(async ({ ctx }) => {
    return getDb()
      .select()
      .from(notes)
      .where(eq(notes.organizationId, ctx.organizationId))
      .orderBy(desc(notes.createdAt));
  }),
  get: tenantProcedure.input(z.object({ id: noteId })).query(async ({ ctx, input }) => {
    const [note] = await getDb()
      .select()
      .from(notes)
      .where(and(eq(notes.id, input.id), eq(notes.organizationId, ctx.organizationId)))
      .limit(1);
    if (!note) throw new TRPCError({ code: "NOT_FOUND" });
    return note;
  }),
  create: tenantWriteProcedure
    .input(z.object({ title: z.string().trim().min(1).max(120), body: z.string().max(8000).default("") }))
    .mutation(async ({ ctx, input }) => {
      try {
        await requireEntitlement(ctx.organizationId, "module.notes");
        await requireWithinLimit(ctx.organizationId, "limit.notes", async () => (await countNotes(ctx.organizationId)) + 1);
      } catch (error) {
        rethrowEntitlement(error);
      }
      const [note] = await getDb()
        .insert(notes)
        .values({
          organizationId: ctx.organizationId,
          createdByUserId: ctx.user.id,
          title: input.title,
          body: input.body,
        })
        .returning();
      return note;
    }),
  update: tenantWriteProcedure
    .input(z.object({ id: noteId, title: z.string().trim().min(1).max(120), body: z.string().max(8000) }))
    .mutation(async ({ ctx, input }) => {
      const [note] = await getDb()
        .update(notes)
        .set({ title: input.title, body: input.body })
        .where(and(eq(notes.id, input.id), eq(notes.organizationId, ctx.organizationId)))
        .returning();
      if (!note) throw new TRPCError({ code: "NOT_FOUND" });
      return note;
    }),
  delete: tenantWriteProcedure.input(z.object({ id: noteId })).mutation(async ({ ctx, input }) => {
    const deleted = await getDb()
      .delete(notes)
      .where(and(eq(notes.id, input.id), eq(notes.organizationId, ctx.organizationId)))
      .returning({ id: notes.id });
    if (!deleted[0]) throw new TRPCError({ code: "NOT_FOUND" });
    return { ok: true as const };
  }),
});
