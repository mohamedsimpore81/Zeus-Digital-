import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const user = await getCurrentUser(); if (!user) return NextResponse.json({ error: "Connectez-vous." }, { status: 401 });
    const { id } = await params;
    const updated = await db.update(orders).set({ status: "CANCELLED", updatedAt: new Date() }).where(and(eq(orders.id, id), eq(orders.userId, user.id), eq(orders.status, "PENDING_PAYMENT"))).returning({ id: orders.id });
    if (!updated.length) return NextResponse.json({ error: "Cette commande ne peut pas être annulée." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
