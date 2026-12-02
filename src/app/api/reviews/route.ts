import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { downloadAccesses, orderItems, orders, payments, products, reviews } from "@/lib/schema";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const user = await getCurrentUser(); if (!user) return NextResponse.json({ error: "Connectez-vous." }, { status: 401 });
    const input = z.object({ productId: z.string().uuid(), rating: z.number().int().min(1).max(5), title: z.string().trim().max(100).optional(), comment: z.string().trim().min(10).max(2000) }).safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Ajoutez une note et un avis d'au moins 10 caractères." }, { status: 400 });
    const [access] = await db.select({ id: downloadAccesses.id }).from(downloadAccesses).innerJoin(orderItems, eq(downloadAccesses.orderItemId, orderItems.id)).innerJoin(orders, eq(orderItems.orderId, orders.id)).innerJoin(payments, and(eq(payments.orderId, orders.id), eq(payments.status, "SUCCESS"))).where(and(eq(downloadAccesses.userId, user.id), eq(downloadAccesses.productId, input.data.productId), eq(orders.status, "PAID"), eq(orders.isTest, false))).limit(1);
    if (!access) return NextResponse.json({ error: "Seuls les clients ayant acheté ce produit peuvent publier un avis." }, { status: 403 });
    await db.transaction(async (tx) => {
      await tx.insert(reviews).values({ userId: user.id, productId: input.data.productId, rating: input.data.rating, title: input.data.title || null, comment: input.data.comment, isVerifiedPurchase: true }).onConflictDoUpdate({ target: [reviews.productId, reviews.userId], set: { rating: input.data.rating, title: input.data.title || null, comment: input.data.comment, updatedAt: new Date() } });
      await tx.update(products).set({ ratingAvg: sql`(SELECT COALESCE(AVG(rating), 0) FROM ${reviews} WHERE product_id = ${input.data.productId} AND is_approved = ${sql.param(true, reviews.isApproved)})`, ratingCount: sql`(SELECT COUNT(*) FROM ${reviews} WHERE product_id = ${input.data.productId} AND is_approved = ${sql.param(true, reviews.isApproved)})` }).where(eq(products.id, input.data.productId));
    });
    return NextResponse.json({ ok: true });
  } catch (e) { return serverError(e); }
}
