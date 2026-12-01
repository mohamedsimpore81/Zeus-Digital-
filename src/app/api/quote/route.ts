import { NextResponse } from "next/server";
import { z } from "zod";
import { cartSchema, quoteCart } from "@/lib/checkout";
import { csrfError, sameOrigin } from "@/lib/security";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return csrfError();
  try {
    const input = z.object({ items: cartSchema, promoCode: z.string().max(50).optional().default("") }).safeParse(await req.json());
    if (!input.success) return NextResponse.json({ error: "Panier invalide." }, { status: 400 });
    const q = await quoteCart(input.data.items, input.data.promoCode);
    return NextResponse.json({ subtotal: q.subtotal, discount: q.discount, code: q.code, total: q.total });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Impossible de calculer le panier." }, { status: 400 }); }
}
