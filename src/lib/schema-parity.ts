/** Contrat statique : même modèle lu et inséré avec les deux dialectes. */
import type * as sqlite from "./schema.sqlite";
import type * as pg from "./schema.pg";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends
  (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;

type Keys = "users" | "sessions" | "passwordResetTokens" | "categories" | "products" |
  "orders" | "orderItems" | "payments" | "downloadAccesses" | "reviews" | "promotions" |
  "settings" | "contactMessages" | "newsletterSubscribers" | "rateLimits" | "auditLogs";
type SQLiteTables = typeof sqlite;
type PostgresTables = typeof pg;
type SelectDifferences = { [K in Keys]: Equal<SQLiteTables[K]["$inferSelect"], PostgresTables[K]["$inferSelect"]> }[Keys];
type InsertDifferences = { [K in Keys]: Equal<SQLiteTables[K]["$inferInsert"], PostgresTables[K]["$inferInsert"]> }[Keys];
export type SameSelectModels = Assert<Equal<SelectDifferences, true>>;
export type SameInsertModels = Assert<Equal<InsertDifferences, true>>;
