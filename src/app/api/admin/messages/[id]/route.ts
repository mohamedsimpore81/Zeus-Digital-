import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, forbidden, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const { id } = await params; const input = z.object({ status: z.enum(["NEW", "READ", "REPLIED"]) }).safeParse(await req.json()); if (!input.success) return NextResponse.json({ error: "Statut invalide." }, { status: 400 }); const result = await db.update(contactMessages).set({ status: input.data.status }).where(eq(contactMessages.id, id)).returning({ id: contactMessages.id }); if (!result.length) return NextResponse.json({ error: "Message introuvable." }, { status: 404 }); await audit(admin.id, "message.update", id, input.data.status); return NextResponse.json({ ok: true }); } catch (e) { return serverError(e); }
}
