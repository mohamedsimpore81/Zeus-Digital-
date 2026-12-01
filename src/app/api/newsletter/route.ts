import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/schema";
import { clientIp, csrfError, rateLimit, sameOrigin, serverError, tooMany } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    if (!await rateLimit(`newsletter:${clientIp(req)}`, 8, 3600000)) return tooMany();
    const input = z.object({ email: z.string().trim().email().max(254), consent: z.literal(true) }).safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Saisissez une adresse email valide et acceptez de recevoir la newsletter." }, { status: 400 });
    await db.insert(newsletterSubscribers).values({ email: input.data.email.toLowerCase() }).onConflictDoUpdate({ target: newsletterSubscribers.email, set: { isActive: true } });
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
