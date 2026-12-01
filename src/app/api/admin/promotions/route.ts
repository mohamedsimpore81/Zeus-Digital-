import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { audit, forbidden, inputError, promotionInput, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { promotions } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const input = promotionInput.safeParse(await req.json()); if (!input.success) return inputError(input.error);
    const [exists] = await db.select({ id: promotions.id }).from(promotions).where(eq(promotions.code, input.data.code)); if (exists) return NextResponse.json({ error: "Ce code existe déjà." }, { status: 409 });
    const [row] = await db.insert(promotions).values({ ...input.data, startsAt: input.data.startsAt ? new Date(input.data.startsAt) : null, endsAt: input.data.endsAt ? new Date(input.data.endsAt) : null }).returning({ id: promotions.id }); await audit(admin.id, "promotion.create", row.id, input.data.code); return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
