import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { audit, forbidden, inputError, productInput, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const admin = await requireAdmin(); if (!admin) return forbidden();
    const { id } = await params; const input = productInput.safeParse(await req.json()); if (!input.success) return inputError(input.error);
    const [cat] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, input.data.categoryId));
    const [duplicate] = await db.select({ id: products.id }).from(products).where(and(eq(products.slug, input.data.slug), ne(products.id, id)));
    if (!cat || duplicate) return NextResponse.json({ error: duplicate ? "Cette URL de produit existe déjà." : "Catégorie introuvable." }, { status: 400 });
    const updated = await db.update(products).set({ ...input.data, features: JSON.stringify(input.data.features), updatedAt: new Date() }).where(eq(products.id, id)).returning({ id: products.id });
    if (!updated.length) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    await audit(admin.id, "product.update", id, input.data.name); return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
// Désactivation plutôt que suppression physique : préserver l'historique des commandes et les accès.
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const { id } = await params; const result = await db.update(products).set({ isActive: false }).where(eq(products.id, id)).returning({ id: products.id }); if (!result.length) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 }); await audit(admin.id, "product.archive", id); return NextResponse.json({ ok: true }); } catch (e) { return serverError(e); }
}
