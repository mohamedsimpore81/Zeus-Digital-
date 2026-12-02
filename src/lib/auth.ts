import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { sessions, users } from "./schema";
import { digest } from "./security";
import { clientIpFromHeaders } from "./request-ip";

const COOKIE = process.env.NODE_ENV === "production" ? "__Host-zeus_session" : "zeus_session";
const SESSION_MS = 1000 * 60 * 60 * 24 * 30;
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export function validPassword(password: string) { return password.length >= 10 && Buffer.byteLength(password, "utf8") <= 72; }
export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

// L'aperçu Arena est intégré dans une iframe HTTPS intersite. Un cookie partitionné
// y reste utilisable sans affaiblir le SameSite=Lax utilisé sur un domaine normal.
function sessionCookieOptions(h: Pick<Headers, "get">) {
  const host = (h.get("x-forwarded-host") || h.get("host") || "").split(",")[0].trim().toLowerCase().split(":")[0];
  const preview = host.endsWith(".e2b.app");
  return { httpOnly: true, secure: process.env.NODE_ENV === "production" || preview, sameSite: preview ? "none" as const : "lax" as const, partitioned: preview, path: "/" as const };
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_MS);
  const h = await headers();
  const ip = clientIpFromHeaders(h);
  await db.insert(sessions).values({ userId, tokenHash: digest(token), expiresAt, userAgent: h.get("user-agent")?.slice(0, 255) || null, ipAddress: ip === "unknown" ? null : ip });
  (await cookies()).set(COOKIE, token, { ...sessionCookieOptions(h), expires: expiresAt });
}
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 128) return null;
  const [row] = await db.select({ id: users.id, name: users.name, email: users.email, phone: users.phone, country: users.country, city: users.city, role: users.role, createdAt: users.createdAt }).from(sessions).innerJoin(users, eq(sessions.userId, users.id)).where(and(eq(sessions.tokenHash, digest(token)), gt(sessions.expiresAt, new Date()), eq(users.isActive, true))).limit(1);
  return row || null;
});
export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, digest(token)));
  // Conserver Secure/Partitioned lors de la suppression (notamment pour __Host-).
  jar.set(COOKIE, "", { ...sessionCookieOptions(await headers()), expires: new Date(0), maxAge: 0 });
}

/** Les layouts et leurs pages sont rendus en parallèle : chaque page sensible appelle aussi ce garde avant toute requête. */
export async function requirePageUser(next = "/compte") {
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return user;
}
export async function requirePageAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?next=%2Fadmin");
  if (user.role !== "ADMIN") notFound();
  return user;
}
