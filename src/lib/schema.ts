/**
 * Les deux schémas décrivent les mêmes champs applicatifs. La sélection est
 * effectuée côté serveur à partir de DATABASE_URL, avant la création du client.
 * Ne jamais importer ce module comme valeur dans un composant navigateur.
 * Les tests vérifient les deux dialectes ; les types publics restent communs.
 */
import * as sqlite from "./schema.sqlite";
import * as postgres from "./schema.pg";

const isPostgres = /^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL || "");
// Drizzle utilise des classes de colonnes différentes pour chaque dialecte.
// Les champs exposés et leurs types TS sont contrôlés dans schema-parity.ts.
const schema = (isPostgres ? postgres : sqlite) as unknown as typeof sqlite;

export const users = schema.users;
export const sessions = schema.sessions;
export const passwordResetTokens = schema.passwordResetTokens;
export const categories = schema.categories;
export const products = schema.products;
export const orders = schema.orders;
export const orderItems = schema.orderItems;
export const payments = schema.payments;
export const downloadAccesses = schema.downloadAccesses;
export const reviews = schema.reviews;
export const promotions = schema.promotions;
export const settings = schema.settings;
export const contactMessages = schema.contactMessages;
export const newsletterSubscribers = schema.newsletterSubscribers;
export const rateLimits = schema.rateLimits;
export const auditLogs = schema.auditLogs;

export type Product = typeof sqlite.products.$inferSelect;
export type Category = typeof sqlite.categories.$inferSelect;
export type User = typeof sqlite.users.$inferSelect;
export type Order = typeof sqlite.orders.$inferSelect;
