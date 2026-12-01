import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const user = await getCurrentUser(); if (!user) return NextResponse.json({ error: "Connectez-vous." }, { status: 401 });
    const input = z.object({ name: z.string().trim().min(2).max(100), phone: z.string().trim().max(30), country: z.string().trim().max(80), city: z.string().trim().max(80) }).safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Vérifiez les informations saisies." }, { status: 400 });
    await db.update(users).set({ ...input.data, updatedAt: new Date() }).where(eq(users.id, user.id));
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
