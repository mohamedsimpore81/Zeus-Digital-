import { and, asc, count, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "./db";
import { categories, products, promotions, reviews, users } from "./schema";
import type { Category, Product } from "./schema";

export type CatalogProduct = Product & { category: Category };
export async function getCategories(includeInactive = false) {
  return db.select().from(categories).where(includeInactive ? undefined : eq(categories.isActive, true)).orderBy(asc(categories.sortOrder), asc(categories.name));
}
export async function getProducts(options: { category?: string; search?: string; sort?: string; page?: number; pageSize?: number; featured?: boolean; fresh?: boolean; sale?: boolean; excludeId?: string } = {}) {
  const { category, search, sort, page = 1, pageSize = 12, featured, fresh, sale, excludeId } = options;
  const conditions = [eq(products.isActive, true), eq(categories.isActive, true)];
  if (category) conditions.push(eq(categories.slug, category));
  if (search?.trim()) {
    const q = `%${search.trim().slice(0, 100)}%`;
    conditions.push(or(sql`lower(${products.name}) like lower(${q})`, sql`lower(${products.shortDescription}) like lower(${q})`, sql`lower(${categories.name}) like lower(${q})`)!);
  }
  if (featured) conditions.push(eq(products.isFeatured, true));
  if (fresh) conditions.push(eq(products.isNew, true));
  if (sale) conditions.push(sql`${products.compareAtPrice} > ${products.price}`);
  if (excludeId) conditions.push(sql`${products.id} != ${excludeId}`);
  const where = and(...conditions);
  const order = sort === "price-asc" ? [asc(products.price), asc(products.name)] : sort === "price-desc" ? [desc(products.price), asc(products.name)] : sort === "popular" ? [desc(products.salesCount), desc(products.createdAt)] : [desc(products.createdAt), asc(products.name)];
  const safePage = Math.max(1, Math.min(10000, Math.floor(page) || 1));
  const safeSize = Math.min(48, Math.max(1, pageSize));
  const [rows, totals] = await Promise.all([
    db.select({ product: products, category: categories }).from(products).innerJoin(categories, eq(products.categoryId, categories.id)).where(where).orderBy(...order).limit(safeSize).offset((safePage - 1) * safeSize),
    db.select({ total: count() }).from(products).innerJoin(categories, eq(products.categoryId, categories.id)).where(where),
  ]);
  return { items: rows.map(({ product, category }) => ({ ...product, category })), total: totals[0]?.total ?? 0, page: safePage, pageSize: safeSize };
}
export async function getProduct(slug: string) {
  const [row] = await db.select({ product: products, category: categories }).from(products).innerJoin(categories, eq(products.categoryId, categories.id)).where(and(eq(products.slug, slug), eq(products.isActive, true), eq(categories.isActive, true))).limit(1);
  return row ? { ...row.product, category: row.category } : null;
}
export async function getCartProducts(ids: string[]) {
  if (!ids.length) return [];
  const rows = await db.select({ product: products, category: categories }).from(products).innerJoin(categories, eq(products.categoryId, categories.id)).where(and(inArray(products.id, ids.slice(0, 50)), eq(products.isActive, true), eq(categories.isActive, true)));
  return rows.map(({ product, category }) => ({ ...product, category }));
}
export async function getProductReviews(productId: string) {
  return db.select({ id: reviews.id, rating: reviews.rating, title: reviews.title, comment: reviews.comment, createdAt: reviews.createdAt, name: users.name, isVerifiedPurchase: reviews.isVerifiedPurchase }).from(reviews).innerJoin(users, eq(reviews.userId, users.id)).where(and(eq(reviews.productId, productId), eq(reviews.isApproved, true))).orderBy(desc(reviews.createdAt));
}
export async function getValidPromotion(code: string, subtotal: number) {
  if (!code.trim()) return { discount: 0, code: null as string | null, error: null as string | null };
  const [promo] = await db.select().from(promotions).where(eq(promotions.code, code.trim().toUpperCase())).limit(1);
  const now = Date.now();
  if (!promo || !promo.isActive || (promo.startsAt && promo.startsAt.getTime() > now) || (promo.endsAt && promo.endsAt.getTime() < now) || (promo.maxUses !== null && promo.usedCount >= promo.maxUses)) return { discount: 0, code: null, error: "Ce code promotionnel est invalide ou expiré." };
  if (subtotal < promo.minOrderAmount) return { discount: 0, code: null, error: `Le minimum de commande pour ce code est de ${promo.minOrderAmount.toLocaleString("fr-FR")} FCFA.` };
  const discount = Math.min(subtotal, promo.discountType === "PERCENT" ? Math.floor(subtotal * promo.discountValue / 100) : promo.discountValue);
  return { discount, code: promo.code, error: null };
}
