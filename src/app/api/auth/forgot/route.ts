import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { passwordResetTokens, users } from "@/lib/schema";
import { normalizeEmail } from "@/lib/auth";
import { mailConfigured, sendResetMail } from "@/lib/mail";
import { clientIp, csrfError, digest, rateLimit, sameOrigin, serverError, tooMany } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    if (!await rateLimit(`forgot:${clientIp(req)}`, 5, 3600000)) return tooMany();
    const input = z.object({ email: z.string().email().max(254) }).safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Veuillez saisir une adresse email valide." }, { status: 400 });
    if (!mailConfigured()) return NextResponse.json({ ok: true, configured: false });
    const [user] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.email, normalizeEmail(input.data.email))).limit(1);
    if (user) {
      const token = randomBytes(32).toString("base64url");
      await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));
      await db.insert(passwordResetTokens).values({ userId: user.id, tokenHash: digest(token), expiresAt: new Date(Date.now() + 30 * 60 * 1000) });
      try { await sendResetMail(user.email, token); } catch (e) { console.error("Échec de l'envoi de l'email de réinitialisation", e); }
    }
    return NextResponse.json({ ok: true, configured: true });
  } catch (e) { return serverError(e); }
}
