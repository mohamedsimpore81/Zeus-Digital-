import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, hashPassword, validPassword, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { sessions, users } from "@/lib/schema";
import { clientIp, csrfError, rateLimit, sameOrigin, serverError, tooMany } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const user = await getCurrentUser(); if (!user) return NextResponse.json({ error: "Connectez-vous." }, { status: 401 });
    if (!await rateLimit(`password:${user.id}:${clientIp(req)}`, 8, 3600000)) return tooMany();
    const input = z.object({ currentPassword: z.string().min(1).max(200).refine((value) => Buffer.byteLength(value, "utf8") <= 72), password: z.string().refine(validPassword) }).safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Le nouveau mot de passe doit contenir au moins 10 caractères." }, { status: 400 });
    const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    if (!row || !await verifyPassword(input.data.currentPassword, row.passwordHash)) return NextResponse.json({ error: "Mot de passe actuel incorrect." }, { status: 400 });
    const hash = await hashPassword(input.data.password);
    await db.transaction(async (tx) => { await tx.update(users).set({ passwordHash: hash }).where(eq(users.id, user.id)); await tx.delete(sessions).where(eq(sessions.userId, user.id)); });
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
