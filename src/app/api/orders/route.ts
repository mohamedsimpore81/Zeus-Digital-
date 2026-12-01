import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { cartSchema, quoteCart } from "@/lib/checkout";
import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/schema";
import { clientIp, csrfError, rateLimit, sameOrigin, serverError, tooMany } from "@/lib/security";
const schema = z.object({ items: cartSchema, promoCode: z.string().max(50).optional().default(""), name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254), phone: z.string().trim().min(6).max(30), country: z.string().trim().min(2).max(80), notes: z.string().trim().max(1000).optional(), paymentMethod: z.enum(["MOBILE_MONEY", "CARD"]), acceptTerms: z.literal(true) });
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const user = await getCurrentUser(); if (!user) return NextResponse.json({ error: "Connectez-vous pour passer commande." }, { status: 401 });
    if (!await rateLimit(`order:${user.id}:${clientIp(req)}`, 15, 3600000)) return tooMany();
    const input = schema.safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Vérifiez les champs obligatoires de la commande." }, { status: 400 });
    let quote;
    try { quote = await quoteCart(input.data.items, input.data.promoCode); } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Panier invalide." }, { status: 400 }); }
    const orderNumber = `ZD-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
    const [order] = await db.transaction(async (tx) => {
      const inserted = await tx.insert(orders).values({ orderNumber, userId: user.id, status: "PENDING_PAYMENT", subtotal: quote.subtotal, discountAmount: quote.discount, total: quote.total, couponCode: quote.code, customerName: input.data.name, customerEmail: input.data.email.toLowerCase(), customerPhone: input.data.phone, customerCountry: input.data.country, notes: input.data.notes || null, paymentMethod: input.data.paymentMethod }).returning({ id: orders.id, orderNumber: orders.orderNumber });
      await tx.insert(orderItems).values(quote.lines.map(({ product, quantity, lineTotal }) => ({ orderId: inserted[0].id, productId: product.id, productName: product.name, productSlug: product.slug, productImage: product.image, unitPrice: product.price, quantity, lineTotal })));
      return inserted;
    });
    return NextResponse.json({ ok: true, orderNumber: order.orderNumber, id: order.id, paymentActive: false });
  } catch (e) { return serverError(e); }
}
