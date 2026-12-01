import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, forbidden, inputError, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { settings } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
const safeUrl = z.string().max(500).refine((v) => !v || /^https:\/\//i.test(v), "Les liens doivent commencer par https://.");
const schema = z.object({ store_name: z.string().trim().min(2).max(100), store_email: z.string().trim().max(254).refine((v) => !v || z.string().email().safeParse(v).success, "Adresse email invalide."), store_phone: z.string().trim().max(30), store_location: z.string().trim().max(120), instagram_url: safeUrl, facebook_url: safeUrl, whatsapp_url: safeUrl, catalog_demo: z.enum(["true", "false"]) });
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden(); const input = schema.safeParse(await req.json()); if (!input.success) return inputError(input.error);
    await db.transaction(async (tx) => { for (const [key, value] of Object.entries(input.data)) await tx.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } }); });
    await audit(admin.id, "settings.update"); return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
