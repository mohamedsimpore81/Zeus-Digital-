import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { createSession, hashPassword, normalizeEmail, validPassword } from "@/lib/auth";
import { clientIp, csrfError, rateLimit, sameOrigin, serverError, tooMany } from "@/lib/security";
const schema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254), password: z.string().refine(validPassword), acceptTerms: z.literal(true) });
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    if (!await rateLimit(`register:${clientIp(req)}`, 8, 3600000)) return tooMany();
    const input = schema.safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Vérifiez vos informations. Le mot de passe doit contenir au moins 10 caractères et 72 octets maximum." }, { status: 400 });
    const email = normalizeEmail(input.data.email);
    if ((await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)).length) return NextResponse.json({ error: "Cette adresse email est déjà utilisée. Connectez-vous ou réinitialisez votre mot de passe." }, { status: 409 });
    const passwordHash = await hashPassword(input.data.password);
    const [user] = await db.insert(users).values({ name: input.data.name, email, passwordHash }).returning({ id: users.id });
    await createSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
