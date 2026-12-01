import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { audit, categoryInput, forbidden, inputError, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { categories } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const { id } = await params; const input = categoryInput.safeParse(await req.json()); if (!input.success) return inputError(input.error);
    const [exists] = await db.select({ id: categories.id }).from(categories).where(and(eq(categories.slug, input.data.slug), ne(categories.id, id))); if (exists) return NextResponse.json({ error: "Cette URL existe déjà." }, { status: 409 });
    const updated = await db.update(categories).set(input.data).where(eq(categories.id, id)).returning({ id: categories.id }); if (!updated.length) return NextResponse.json({ error: "Catégorie introuvable." }, { status: 404 }); await audit(admin.id, "category.update", id, input.data.name); return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const { id } = await params; const updated = await db.update(categories).set({ isActive: false }).where(eq(categories.id, id)).returning({ id: categories.id }); if (!updated.length) return NextResponse.json({ error: "Catégorie introuvable." }, { status: 404 }); await audit(admin.id, "category.archive", id); return NextResponse.json({ ok: true }); } catch (e) { return serverError(e); }
}
