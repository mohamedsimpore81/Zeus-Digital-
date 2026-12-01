import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { audit, forbidden, inputError, productInput, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const admin = await requireAdmin(); if (!admin) return forbidden();
    const input = productInput.safeParse(await req.json()); if (!input.success) return inputError(input.error);
    const [cat] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, input.data.categoryId));
    if (!cat) return NextResponse.json({ error: "Catégorie introuvable." }, { status: 400 });
    const [existing] = await db.select({ id: products.id }).from(products).where(eq(products.slug, input.data.slug));
    if (existing) return NextResponse.json({ error: "Cette URL de produit existe déjà." }, { status: 409 });
    const [product] = await db.insert(products).values({ ...input.data, features: JSON.stringify(input.data.features) }).returning({ id: products.id });
    await audit(admin.id, "product.create", product.id, input.data.name);
    return NextResponse.json({ ok: true, id: product.id });
  } catch (e) { return serverError(e); }
}
