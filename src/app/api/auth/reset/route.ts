import { and, eq, gt, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { passwordResetTokens, sessions, users } from "@/lib/schema";
import { hashPassword, validPassword } from "@/lib/auth";
import { clientIp, csrfError, digest, rateLimit, sameOrigin, serverError, tooMany } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    if (!await rateLimit(`reset:${clientIp(req)}`, 10, 3600000)) return tooMany();
    const input = z.object({ token: z.string().min(30).max(128), password: z.string().refine(validPassword) }).safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Lien ou mot de passe invalide (10 caractères minimum)." }, { status: 400 });
    const hash = await hashPassword(input.data.password), now = new Date();
    const updated = await db.transaction(async (tx) => {
      const [used] = await tx.update(passwordResetTokens).set({ usedAt: now }).where(and(eq(passwordResetTokens.tokenHash, digest(input.data.token)), isNull(passwordResetTokens.usedAt), gt(passwordResetTokens.expiresAt, now))).returning({ userId: passwordResetTokens.userId });
      if (!used) return false;
      await tx.update(users).set({ passwordHash: hash, updatedAt: now }).where(eq(users.id, used.userId));
      await tx.delete(sessions).where(eq(sessions.userId, used.userId));
      return true;
    });
    if (!updated) return NextResponse.json({ error: "Ce lien est invalide, expiré ou déjà utilisé." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
