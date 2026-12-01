import { z } from "zod";
import { getCartProducts, getValidPromotion } from "./catalog";
export const cartSchema = z.array(z.object({ id: z.string().uuid(), quantity: z.number().int().min(1).max(10) })).min(1).max(50).refine((items) => new Set(items.map((i) => i.id)).size === items.length, "Produits en double.");
export async function quoteCart(items: z.infer<typeof cartSchema>, promoCode = "") {
  const available = await getCartProducts(items.map((i) => i.id));
  if (available.length !== items.length) throw new Error("Un produit n'est plus disponible. Actualisez votre panier.");
  const lines = items.map((item) => {
    const product = available.find((p) => p.id === item.id)!;
    if (item.quantity > product.maxQuantity) throw new Error(`La quantité maximale pour « ${product.name} » est ${product.maxQuantity}.`);
    return { product, quantity: item.quantity, lineTotal: product.price * item.quantity };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const promo = await getValidPromotion(promoCode, subtotal);
  if (promo.error) throw new Error(promo.error);
  return { lines, subtotal, discount: promo.discount, code: promo.code, total: subtotal - promo.discount };
}
