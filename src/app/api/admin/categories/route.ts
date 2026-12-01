import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { audit, categoryInput, forbidden, inputError, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { categories } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const input = categoryInput.safeParse(await req.json()); if (!input.success) return inputError(input.error);
    const [exists] = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, input.data.slug)); if (exists) return NextResponse.json({ error: "Cette URL de catégorie existe déjà." }, { status: 409 });
    const [row] = await db.insert(categories).values(input.data).returning({ id: categories.id }); await audit(admin.id, "category.create", row.id, input.data.name); return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
