import { NextResponse } from "next/server";
import { getCartProducts } from "@/lib/catalog";
import { serverError } from "@/lib/security";
export async function GET(req: Request) {
  try {
    const ids = [...new Set((new URL(req.url).searchParams.get("ids") || "").split(",").filter((id) => /^[a-f0-9-]{36}$/.test(id)))].slice(0, 50);
    const products = await getCartProducts(ids);
    return NextResponse.json({ products: products.map((p) => ({ id: p.id, name: p.name, slug: p.slug, image: p.image, price: p.price, compareAtPrice: p.compareAtPrice, maxQuantity: p.maxQuantity, category: p.category.name })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return serverError(e); }
}
