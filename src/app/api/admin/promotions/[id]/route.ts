import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { audit, forbidden, inputError, promotionInput, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { promotions } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const { id } = await params; const input = promotionInput.safeParse(await req.json()); if (!input.success) return inputError(input.error);
    const [exists] = await db.select({ id: promotions.id }).from(promotions).where(and(eq(promotions.code, input.data.code), ne(promotions.id, id))); if (exists) return NextResponse.json({ error: "Ce code existe déjà." }, { status: 409 });
    const updated = await db.update(promotions).set({ ...input.data, startsAt: input.data.startsAt ? new Date(input.data.startsAt) : null, endsAt: input.data.endsAt ? new Date(input.data.endsAt) : null }).where(eq(promotions.id, id)).returning({ id: promotions.id }); if (!updated.length) return NextResponse.json({ error: "Promotion introuvable." }, { status: 404 }); await audit(admin.id, "promotion.update", id, input.data.code); return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const { id } = await params; const updated = await db.update(promotions).set({ isActive: false }).where(eq(promotions.id, id)).returning({ id: promotions.id }); if (!updated.length) return NextResponse.json({ error: "Promotion introuvable." }, { status: 404 }); await audit(admin.id, "promotion.archive", id); return NextResponse.json({ ok: true }); } catch (e) { return serverError(e); }
}
