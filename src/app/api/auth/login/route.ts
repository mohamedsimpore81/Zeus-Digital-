import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { createSession, normalizeEmail, verifyPassword } from "@/lib/auth";
import { clientIp, csrfError, rateLimit, sameOrigin, serverError, tooMany } from "@/lib/security";
const schema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(200).refine((value) => Buffer.byteLength(value, "utf8") <= 72) });
const DUMMY = "$2b$12$H43rgzR/0pxRJjKARHbGauMbHZPTIETjD3UqOJXu7R6eA5HZSDIEO";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const input = schema.safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Adresse email ou mot de passe incorrect." }, { status: 400 });
    const email = normalizeEmail(input.data.email);
    if (!await rateLimit(`login-ip:${clientIp(req)}`, 20, 15 * 60 * 1000) || !await rateLimit(`login-email:${email}`, 8, 15 * 60 * 1000)) return tooMany();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const valid = await verifyPassword(input.data.password, user?.passwordHash || DUMMY);
    if (!user || !valid || !user.isActive) return NextResponse.json({ error: "Adresse email ou mot de passe incorrect." }, { status: 401 });
    await createSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
