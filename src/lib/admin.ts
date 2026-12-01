import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "./auth";
import { db } from "./db";
import { auditLogs } from "./schema";
import { isPrivateFileKey } from "./storage";
export async function requireAdmin() { const user = await getCurrentUser(); return user?.role === "ADMIN" ? user : null; }
export const forbidden = () => NextResponse.json({ error: "Accès administrateur requis." }, { status: 403 });
export async function audit(actorId: string, action: string, target?: string, details?: string) { await db.insert(auditLogs).values({ actorId, action, target: target || null, details: details?.slice(0, 1000) || null }); }
const image = z.string().max(1000).refine((url) => /^https:\/\//i.test(url) || /^\/(images|api\/media)\/[a-zA-Z0-9._/-]+$/.test(url), "Utilisez une URL HTTPS ou téléversez une image.");
export const productInput = z.object({
  name: z.string().trim().min(3).max(150), slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  shortDescription: z.string().trim().min(5).max(250), description: z.string().trim().min(10).max(15000),
  features: z.array(z.string().trim().min(1).max(300)).max(30), price: z.number().int().min(1).max(100000000),
  compareAtPrice: z.number().int().min(1).max(100000000).nullable(), image, categoryId: z.string().uuid(),
  fileKey: z.string().nullable().refine((v) => !v || isPrivateFileKey(v)), fileName: z.string().max(120).nullable(),
  fileSize: z.number().int().min(0).max(20 * 1024 * 1024).nullable(), fileMime: z.string().max(100).nullable(),
  downloadLimit: z.number().int().min(1).max(100), maxQuantity: z.number().int().min(1).max(10),
  isFeatured: z.boolean(), isNew: z.boolean(), isActive: z.boolean(),
}).refine((v) => v.compareAtPrice === null || v.compareAtPrice > v.price, { message: "Le prix barré doit être supérieur au prix actuel." });
export const categoryInput = z.object({ name: z.string().trim().min(2).max(100), slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), description: z.string().trim().max(250), icon: z.enum(["BookOpen", "GraduationCap", "LayoutTemplate", "Palette", "WandSparkles", "AppWindow", "Package", "Shapes", "Sparkles"]), sortOrder: z.number().int().min(0).max(1000), isActive: z.boolean() });
export const promotionInput = z.object({ code: z.string().trim().toUpperCase().min(3).max(30).regex(/^[A-Z0-9_-]+$/), description: z.string().trim().min(3).max(200), discountType: z.enum(["PERCENT", "FIXED"]), discountValue: z.number().int().min(1).max(100000000), minOrderAmount: z.number().int().min(0).max(100000000), maxUses: z.number().int().min(1).max(1000000).nullable(), startsAt: z.string().datetime().nullable(), endsAt: z.string().datetime().nullable(), isActive: z.boolean() }).refine((v) => v.discountType !== "PERCENT" || v.discountValue <= 100, { message: "Le pourcentage ne peut pas dépasser 100 %." }).refine((v) => !v.startsAt || !v.endsAt || new Date(v.startsAt) < new Date(v.endsAt), { message: "La date de fin doit être après la date de début." });
export function inputError(error: z.ZodError) { return NextResponse.json({ error: error.issues[0]?.message || "Données invalides." }, { status: 400 }); }
