import { NextResponse } from "next/server";
import { audit, forbidden, requireAdmin } from "@/lib/admin";
import { saveImage, savePrivateFile } from "@/lib/storage";
import { csrfError, sameOrigin } from "@/lib/security";
import { uploadLimits } from "@/lib/deployment";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try { const admin = await requireAdmin(); if (!admin) return forbidden();
    const maxMb = Math.max(uploadLimits().fileMb, uploadLimits().imageMb);
    const length = Number(req.headers.get("content-length") || 0); if (length > (maxMb + 1) * 1024 * 1024) return NextResponse.json({ error: `Fichier trop volumineux (${maxMb} Mo maximum).` }, { status: 413 });
    const form = await req.formData(); const file = form.get("file"), kind = form.get("kind");
    if (!(file instanceof File) || !["image", "digital"].includes(String(kind))) return NextResponse.json({ error: "Fichier invalide." }, { status: 400 });
    if (kind === "image") { const url = await saveImage(file); await audit(admin.id, "media.upload", url); return NextResponse.json({ ok: true, url }); }
    const result = await savePrivateFile(file); await audit(admin.id, "file.upload", result.key); return NextResponse.json({ ok: true, file: result });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Impossible de téléverser le fichier." }, { status: 400 }); }
}
