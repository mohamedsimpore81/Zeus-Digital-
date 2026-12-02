import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "./db";
import { rateLimits } from "./schema";
import { clientIpFromHeaders } from "./request-ip";

export { sameOrigin } from "./request-origin";
export function csrfError() { return NextResponse.json({ error: "Requête refusée. Actualisez la page et réessayez." }, { status: 403 }); }
export function clientIp(request: Request) { return clientIpFromHeaders(request.headers); }
export function digest(value: string) { return createHash("sha256").update(value).digest("hex"); }
/** Compteur atomique en base ; les limites sont partagées entre instances si la base l'est aussi. */
export async function rateLimit(key: string, max: number, windowMs: number) {
  const now = new Date(), expires = new Date(now.getTime() + windowMs);
  const [row] = await db.insert(rateLimits).values({ key: digest(key), count: 1, resetAt: expires }).onConflictDoUpdate({
    target: rateLimits.key,
    set: {
      count: sql`CASE WHEN ${rateLimits.resetAt} <= ${sql.param(now, rateLimits.resetAt)} THEN 1 ELSE ${rateLimits.count} + 1 END`,
      resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= ${sql.param(now, rateLimits.resetAt)} THEN ${sql.param(expires, rateLimits.resetAt)} ELSE ${rateLimits.resetAt} END`,
      updatedAt: new Date(),
    },
  }).returning({ count: rateLimits.count });
  return row.count <= max;
}
export function tooMany() { return NextResponse.json({ error: "Trop de tentatives. Veuillez réessayer plus tard." }, { status: 429 }); }
export function serverError(error: unknown) { console.error("ZEUS request error:", error); return NextResponse.json({ error: "Une erreur est survenue. Veuillez réessayer." }, { status: 500 }); }
