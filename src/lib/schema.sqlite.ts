import { sqliteTable, text, integer, real, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { randomUUID } from "node:crypto";

// Les montants sont des entiers en FCFA (XOF). Les fichiers sont stockés hors du webroot.
const id = () => text("id").primaryKey().$defaultFn(() => randomUUID());
const createdAt = () => integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());
const updatedAt = () => integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()).$onUpdate(() => new Date());

export const users = sqliteTable("users", {
  id: id(), name: text("name").notNull(), email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(), phone: text("phone"), country: text("country"), city: text("city"),
  role: text("role", { enum: ["CUSTOMER", "ADMIN"] }).notNull().default("CUSTOMER"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("users_role_idx").on(t.role), index("users_created_idx").on(t.createdAt)]);

export const sessions = sqliteTable("sessions", {
  id: id(), userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(), userAgent: text("user_agent"), ipAddress: text("ip_address"),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(), createdAt: createdAt(),
}, (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expiry_idx").on(t.expiresAt)]);

export const passwordResetTokens = sqliteTable("password_reset_tokens", {
  id: id(), userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(), expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  usedAt: integer("used_at", { mode: "timestamp_ms" }), createdAt: createdAt(),
}, (t) => [index("reset_user_idx").on(t.userId)]);

export const categories = sqliteTable("categories", {
  id: id(), name: text("name").notNull(), slug: text("slug").notNull().unique(), description: text("description"),
  icon: text("icon").notNull().default("Sparkles"), image: text("image"), sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("categories_sort_idx").on(t.sortOrder)]);

export const products = sqliteTable("products", {
  id: id(), name: text("name").notNull(), slug: text("slug").notNull().unique(), shortDescription: text("short_description").notNull(),
  description: text("description").notNull(), features: text("features").notNull().default("[]"),
  price: integer("price").notNull(), compareAtPrice: integer("compare_at_price"), image: text("image").notNull(),
  gallery: text("gallery").notNull().default("[]"), categoryId: text("category_id").notNull().references(() => categories.id),
  fileKey: text("file_key"), fileName: text("file_name"), fileSize: integer("file_size"), fileMime: text("file_mime"),
  downloadLimit: integer("download_limit").notNull().default(5), maxQuantity: integer("max_quantity").notNull().default(1),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  isNew: integer("is_new", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  salesCount: integer("sales_count").notNull().default(0), ratingAvg: real("rating_avg").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("products_category_idx").on(t.categoryId), index("products_active_created_idx").on(t.isActive, t.createdAt), index("products_sales_idx").on(t.salesCount)]);

export const orders = sqliteTable("orders", {
  id: id(), orderNumber: text("order_number").notNull().unique(), userId: text("user_id").notNull().references(() => users.id),
  status: text("status", { enum: ["PENDING_PAYMENT", "PAID", "FAILED", "CANCELLED", "REFUNDED"] }).notNull().default("PENDING_PAYMENT"),
  subtotal: integer("subtotal").notNull(), discountAmount: integer("discount_amount").notNull().default(0), total: integer("total").notNull(),
  currency: text("currency").notNull().default("XOF"), couponCode: text("coupon_code"),
  customerName: text("customer_name").notNull(), customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone").notNull(), customerCountry: text("customer_country").notNull(), notes: text("notes"),
  paymentMethod: text("payment_method"), paymentProvider: text("payment_provider"),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false), paidAt: integer("paid_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("orders_user_created_idx").on(t.userId, t.createdAt), index("orders_status_idx").on(t.status, t.createdAt)]);

export const orderItems = sqliteTable("order_items", {
  id: id(), orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id), productName: text("product_name").notNull(),
  productSlug: text("product_slug").notNull(), productImage: text("product_image"), unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull().default(1), lineTotal: integer("line_total").notNull(),
}, (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_product_idx").on(t.productId)]);

export const payments = sqliteTable("payments", {
  id: id(), orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), method: text("method").notNull(), amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("XOF"),
  status: text("status", { enum: ["PENDING", "INITIATED", "SUCCESS", "FAILED", "CANCELLED", "REFUNDED"] }).notNull().default("PENDING"),
  providerRef: text("provider_ref").unique(), externalId: text("external_id"), rawPayload: text("raw_payload"), note: text("note"),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("payments_order_idx").on(t.orderId), index("payments_status_idx").on(t.status)]);

// Uniquement après une confirmation serveur-à-serveur d'un paiement réel et valide.
export const downloadAccesses = sqliteTable("download_accesses", {
  id: id(), userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id),
  orderItemId: text("order_item_id").notNull().unique().references(() => orderItems.id, { onDelete: "cascade" }),
  downloadsUsed: integer("downloads_used").notNull().default(0), downloadLimit: integer("download_limit").notNull().default(5),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }), lastDownloadAt: integer("last_download_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
}, (t) => [index("downloads_user_idx").on(t.userId, t.createdAt)]);

export const reviews = sqliteTable("reviews", {
  id: id(), productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(), title: text("title"), comment: text("comment").notNull(),
  isVerifiedPurchase: integer("is_verified_purchase", { mode: "boolean" }).notNull().default(false),
  isApproved: integer("is_approved", { mode: "boolean" }).notNull().default(true), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [uniqueIndex("reviews_product_user_idx").on(t.productId, t.userId), index("reviews_product_idx").on(t.productId, t.createdAt)]);

export const promotions = sqliteTable("promotions", {
  id: id(), code: text("code").notNull().unique(), description: text("description").notNull(),
  discountType: text("discount_type", { enum: ["PERCENT", "FIXED"] }).notNull().default("PERCENT"),
  discountValue: integer("discount_value").notNull(), minOrderAmount: integer("min_order_amount").notNull().default(0),
  maxUses: integer("max_uses"), usedCount: integer("used_count").notNull().default(0),
  startsAt: integer("starts_at", { mode: "timestamp_ms" }), endsAt: integer("ends_at", { mode: "timestamp_ms" }),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("promotions_active_idx").on(t.isActive)]);

export const settings = sqliteTable("settings", { key: text("key").primaryKey(), value: text("value").notNull(), updatedAt: updatedAt() });
export const contactMessages = sqliteTable("contact_messages", {
  id: id(), name: text("name").notNull(), email: text("email").notNull(), phone: text("phone"), subject: text("subject").notNull(),
  message: text("message").notNull(), status: text("status", { enum: ["NEW", "READ", "REPLIED"] }).notNull().default("NEW"), createdAt: createdAt(),
}, (t) => [index("messages_status_idx").on(t.status, t.createdAt)]);
export const newsletterSubscribers = sqliteTable("newsletter_subscribers", {
  id: id(), email: text("email").notNull().unique(), isActive: integer("is_active", { mode: "boolean" }).notNull().default(true), createdAt: createdAt(),
});
export const rateLimits = sqliteTable("rate_limits", { key: text("key").primaryKey(), count: integer("count").notNull().default(0), resetAt: integer("reset_at", { mode: "timestamp_ms" }).notNull(), updatedAt: updatedAt() });
export const auditLogs = sqliteTable("audit_logs", { id: id(), actorId: text("actor_id").notNull(), action: text("action").notNull(), target: text("target"), details: text("details"), createdAt: createdAt() }, (t) => [index("audit_actor_idx").on(t.actorId, t.createdAt)]);

export type Product = typeof products.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type User = typeof users.$inferSelect;
export type Order = typeof orders.$inferSelect;
