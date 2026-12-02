import { and, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { downloadAccesses, orderItems, orders, payments, products } from "@/lib/schema";
import { isPrivateFileKey, readStored } from "@/lib/storage";
import { serverError } from "@/lib/security";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(); if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
    const { id } = await params;
    const [row] = await db.select({ access: downloadAccesses, product: products }).from(downloadAccesses).innerJoin(products, eq(downloadAccesses.productId, products.id)).innerJoin(orderItems, eq(downloadAccesses.orderItemId, orderItems.id)).innerJoin(orders, eq(orderItems.orderId, orders.id)).innerJoin(payments, and(eq(payments.orderId, orders.id), eq(payments.status, "SUCCESS"))).where(and(eq(downloadAccesses.id, id), eq(downloadAccesses.userId, user.id), eq(orders.userId, user.id), eq(orders.status, "PAID"), eq(orders.isTest, false), or(isNull(downloadAccesses.expiresAt), gt(downloadAccesses.expiresAt, new Date())), lt(downloadAccesses.downloadsUsed, downloadAccesses.downloadLimit))).limit(1);
    if (!row || !row.product.fileKey || !isPrivateFileKey(row.product.fileKey)) return NextResponse.json({ error: "Fichier indisponible ou accès non autorisé." }, { status: 404 });
    let bytes: Buffer;
    try { bytes = await readStored(row.product.fileKey); } catch { return NextResponse.json({ error: "Le fichier n'est pas disponible. Contactez l'assistance." }, { status: 404 }); }
    // La limite est incrémentée atomiquement, même en cas de téléchargements simultanés.
    const updated = await db.update(downloadAccesses).set({ downloadsUsed: sql`${downloadAccesses.downloadsUsed} + 1`, lastDownloadAt: new Date() }).where(and(eq(downloadAccesses.id, id), eq(downloadAccesses.userId, user.id), lt(downloadAccesses.downloadsUsed, downloadAccesses.downloadLimit), or(isNull(downloadAccesses.expiresAt), gt(downloadAccesses.expiresAt, new Date())), sql`EXISTS (SELECT 1 FROM ${orderItems} oi JOIN ${orders} o ON o.id = oi.order_id JOIN ${payments} p ON p.order_id = o.id WHERE oi.id = ${downloadAccesses.orderItemId} AND o.user_id = ${user.id} AND o.status = 'PAID' AND o.is_test = ${sql.param(false, orders.isTest)} AND p.status = 'SUCCESS')`)).returning({ id: downloadAccesses.id });
    if (!updated.length) return NextResponse.json({ error: "Limite de téléchargement atteinte ou accès expiré." }, { status: 403 });
    const filename = (row.product.fileName || "telechargement").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    return new NextResponse(new Uint8Array(bytes), { headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${filename}"`, "Content-Length": String(bytes.length), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (e) { return serverError(e); }
}
