import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { audit, forbidden, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { orders } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const { id } = await params; const data = await req.json();
    // Il n'existe volontairement aucune action "marquer comme payée".
    if (data.status !== "CANCELLED") return NextResponse.json({ error: "Seule l'annulation d'une commande en attente est disponible. Le paiement doit être vérifié par un prestataire réel." }, { status: 400 });
    const updated = await db.update(orders).set({ status: "CANCELLED", updatedAt: new Date() }).where(and(eq(orders.id, id), eq(orders.status, "PENDING_PAYMENT"))).returning({ id: orders.id });
    if (!updated.length) return NextResponse.json({ error: "Cette commande ne peut pas être annulée." }, { status: 400 }); await audit(admin.id, "order.cancel", id); return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
