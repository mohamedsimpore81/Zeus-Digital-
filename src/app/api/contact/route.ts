import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/schema";
import { clientIp, csrfError, rateLimit, sameOrigin, serverError, tooMany } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    if (!await rateLimit(`contact:${clientIp(req)}`, 5, 3600000)) return tooMany();
    const input = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254), phone: z.string().trim().max(30).optional(), subject: z.string().trim().min(3).max(150), message: z.string().trim().min(10).max(5000), website: z.string().max(0).optional() }).safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Vérifiez vos informations et saisissez un message d'au moins 10 caractères." }, { status: 400 });
    const { website: _website, ...data } = input.data; void _website;
    await db.insert(contactMessages).values({ ...data, email: data.email.toLowerCase() });
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
