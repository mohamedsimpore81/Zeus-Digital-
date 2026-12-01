import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "./db";
import { rateLimits } from "./schema";

/** Les mutations navigateur doivent provenir du même hôte. Ne jamais accepter un Origin absent ou "null". */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;
  try {
    const parsed = new URL(origin);
    if (!["http:", "https:"].includes(parsed.protocol)) return false;
    const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || new URL(request.url).host).split(",")[0].trim().toLowerCase();
    return parsed.host.toLowerCase() === host;
  } catch { return false; }
}
export function csrfError() { return NextResponse.json({ error: "Requête refusée. Actualisez la page et réessayez." }, { status: 403 }); }
export function clientIp(request: Request) { return (request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown").slice(0, 100); }
export function digest(value: string) { return createHash("sha256").update(value).digest("hex"); }
/** Compteur atomique en base ; les limites sont partagées entre instances si la base l'est aussi. */
export async function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now(), expires = now + windowMs;
  const [row] = await db.insert(rateLimits).values({ key: digest(key), count: 1, resetAt: new Date(expires) }).onConflictDoUpdate({
    target: rateLimits.key,
    set: {
      count: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN 1 ELSE ${rateLimits.count} + 1 END`,
      resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN ${expires} ELSE ${rateLimits.resetAt} END`,
      updatedAt: new Date(),
    },
  }).returning({ count: rateLimits.count });
  return row.count <= max;
}
export function tooMany() { return NextResponse.json({ error: "Trop de tentatives. Veuillez réessayer plus tard." }, { status: 429 }); }
export function serverError(error: unknown) { console.error("ZEUS request error:", error); return NextResponse.json({ error: "Une erreur est survenue. Veuillez réessayer." }, { status: 500 }); }
