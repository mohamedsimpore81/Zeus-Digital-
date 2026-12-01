import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "./db";
import { downloadAccesses, orderItems, orders, payments, products, promotions } from "./schema";

/**
 * Point d'intégration serveur uniquement. Aucun prestataire n'est activé par défaut.
 * L'adaptateur futur doit authentifier le webhook ET vérifier le statut auprès de l'API du
 * prestataire, puis construire ce résultat à partir de la réponse serveur vérifiée, pas du navigateur.
 */
export interface VerifiedProviderPayment {
  orderId: string;
  provider: string;
  transactionId: string;
  amount: number;
  currency: string;
  isLive: true;
}
export interface PaymentProvider {
  name: string;
  initiate(orderId: string): Promise<{ redirectUrl: string }>;
  verifyWebhook(request: Request): Promise<VerifiedProviderPayment>;
}
export const paymentProviders: Record<string, PaymentProvider> = {}; // Ajouter un adaptateur audité ici, jamais une simple variable d'environnement.

/** Idempotent. À appeler seulement après vérification serveur-à-serveur par un adaptateur réel. */
export async function settleVerifiedPayment(result: VerifiedProviderPayment) {
  if (result.isLive !== true || !result.transactionId || !result.provider) throw new Error("Paiement réel vérifié requis.");
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, result.orderId)).limit(1);
    if (!order || order.isTest || order.total !== result.amount || order.currency !== result.currency || order.paymentProvider !== result.provider) throw new Error("Montant, devise ou commande incorrects.");
    if (order.status === "PAID") {
      const [existing] = await tx.select().from(payments).where(and(eq(payments.orderId, order.id), eq(payments.providerRef, result.transactionId), eq(payments.status, "SUCCESS"))).limit(1);
      if (existing) return order;
      throw new Error("Commande déjà payée avec une autre transaction.");
    }
    if (order.status !== "PENDING_PAYMENT") throw new Error("Commande non payable.");
    const [payment] = await tx.select().from(payments).where(and(eq(payments.orderId, order.id), eq(payments.provider, result.provider), eq(payments.status, "INITIATED"))).limit(1);
    if (!payment || payment.amount !== result.amount || payment.currency !== result.currency) throw new Error("Transaction initiée introuvable ou incohérente.");
    const now = new Date();
    await tx.update(payments).set({ status: "SUCCESS", providerRef: result.transactionId, updatedAt: now }).where(eq(payments.id, payment.id));
    await tx.update(orders).set({ status: "PAID", paidAt: now, updatedAt: now }).where(eq(orders.id, order.id));
    const items = await tx.select({ item: orderItems, product: products }).from(orderItems).innerJoin(products, eq(orderItems.productId, products.id)).where(eq(orderItems.orderId, order.id));
    for (const { item, product } of items) {
      await tx.insert(downloadAccesses).values({ userId: order.userId, productId: product.id, orderItemId: item.id, downloadLimit: product.downloadLimit }).onConflictDoNothing();
      await tx.update(products).set({ salesCount: sql`${products.salesCount} + ${item.quantity}` }).where(eq(products.id, product.id));
    }
    if (order.couponCode) await tx.update(promotions).set({ usedCount: sql`${promotions.usedCount} + 1` }).where(eq(promotions.code, order.couponCode));
    return { ...order, status: "PAID" as const, paidAt: now };
  });
}
