import { pgSchema, text, integer, real, boolean, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";
import { randomUUID } from "node:crypto";

// Les montants sont des entiers en FCFA (XOF). Les fichiers sont stockés hors du webroot.
export const zeus = pgSchema("zeus");
const id = () => text("id").primaryKey().$defaultFn(() => randomUUID());
const createdAt = () => timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().$defaultFn(() => new Date());
const updatedAt = () => timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().$defaultFn(() => new Date()).$onUpdate(() => new Date());

export const users = zeus.table("users", {
  id: id(), name: text("name").notNull(), email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(), phone: text("phone"), country: text("country"), city: text("city"),
  role: text("role", { enum: ["CUSTOMER", "ADMIN"] }).notNull().default("CUSTOMER"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("users_role_idx").on(t.role), index("users_created_idx").on(t.createdAt)]).enableRLS();

export const sessions = zeus.table("sessions", {
  id: id(), userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(), userAgent: text("user_agent"), ipAddress: text("ip_address"),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(), createdAt: createdAt(),
}, (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expiry_idx").on(t.expiresAt)]).enableRLS();

export const passwordResetTokens = zeus.table("password_reset_tokens", {
  id: id(), userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(), expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true, mode: "date" }), createdAt: createdAt(),
}, (t) => [index("reset_user_idx").on(t.userId)]).enableRLS();

export const categories = zeus.table("categories", {
  id: id(), name: text("name").notNull(), slug: text("slug").notNull().unique(), description: text("description"),
  icon: text("icon").notNull().default("Sparkles"), image: text("image"), sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("categories_sort_idx").on(t.sortOrder)]).enableRLS();

export const products = zeus.table("products", {
  id: id(), name: text("name").notNull(), slug: text("slug").notNull().unique(), shortDescription: text("short_description").notNull(),
  description: text("description").notNull(), features: text("features").notNull().default("[]"),
  price: integer("price").notNull(), compareAtPrice: integer("compare_at_price"), image: text("image").notNull(),
  gallery: text("gallery").notNull().default("[]"), categoryId: text("category_id").notNull().references(() => categories.id),
  fileKey: text("file_key"), fileName: text("file_name"), fileSize: integer("file_size"), fileMime: text("file_mime"),
  downloadLimit: integer("download_limit").notNull().default(5), maxQuantity: integer("max_quantity").notNull().default(1),
  isFeatured: boolean("is_featured").notNull().default(false),
  isNew: boolean("is_new").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  salesCount: integer("sales_count").notNull().default(0), ratingAvg: real("rating_avg").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("products_category_idx").on(t.categoryId), index("products_active_created_idx").on(t.isActive, t.createdAt), index("products_sales_idx").on(t.salesCount)]).enableRLS();

export const orders = zeus.table("orders", {
  id: id(), orderNumber: text("order_number").notNull().unique(), userId: text("user_id").notNull().references(() => users.id),
  status: text("status", { enum: ["PENDING_PAYMENT", "PAID", "FAILED", "CANCELLED", "REFUNDED"] }).notNull().default("PENDING_PAYMENT"),
  subtotal: integer("subtotal").notNull(), discountAmount: integer("discount_amount").notNull().default(0), total: integer("total").notNull(),
  currency: text("currency").notNull().default("XOF"), couponCode: text("coupon_code"),
  customerName: text("customer_name").notNull(), customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone").notNull(), customerCountry: text("customer_country").notNull(), notes: text("notes"),
  paymentMethod: text("payment_method"), paymentProvider: text("payment_provider"),
  isTest: boolean("is_test").notNull().default(false), paidAt: timestamp("paid_at", { withTimezone: true, mode: "date" }),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("orders_user_created_idx").on(t.userId, t.createdAt), index("orders_status_idx").on(t.status, t.createdAt)]).enableRLS();

export const orderItems = zeus.table("order_items", {
  id: id(), orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id), productName: text("product_name").notNull(),
  productSlug: text("product_slug").notNull(), productImage: text("product_image"), unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull().default(1), lineTotal: integer("line_total").notNull(),
}, (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_product_idx").on(t.productId)]).enableRLS();

export const payments = zeus.table("payments", {
  id: id(), orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), method: text("method").notNull(), amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("XOF"),
  status: text("status", { enum: ["PENDING", "INITIATED", "SUCCESS", "FAILED", "CANCELLED", "REFUNDED"] }).notNull().default("PENDING"),
  providerRef: text("provider_ref").unique(), externalId: text("external_id"), rawPayload: text("raw_payload"), note: text("note"),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("payments_order_idx").on(t.orderId), index("payments_status_idx").on(t.status)]).enableRLS();

// Uniquement après une confirmation serveur-à-serveur d'un paiement réel et valide.
export const downloadAccesses = zeus.table("download_accesses", {
  id: id(), userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id),
  orderItemId: text("order_item_id").notNull().unique().references(() => orderItems.id, { onDelete: "cascade" }),
  downloadsUsed: integer("downloads_used").notNull().default(0), downloadLimit: integer("download_limit").notNull().default(5),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }), lastDownloadAt: timestamp("last_download_at", { withTimezone: true, mode: "date" }),
  createdAt: createdAt(),
}, (t) => [index("downloads_user_idx").on(t.userId, t.createdAt)]).enableRLS();

export const reviews = zeus.table("reviews", {
  id: id(), productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(), title: text("title"), comment: text("comment").notNull(),
  isVerifiedPurchase: boolean("is_verified_purchase").notNull().default(false),
  isApproved: boolean("is_approved").notNull().default(true), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [uniqueIndex("reviews_product_user_idx").on(t.productId, t.userId), index("reviews_product_idx").on(t.productId, t.createdAt)]).enableRLS();

export const promotions = zeus.table("promotions", {
  id: id(), code: text("code").notNull().unique(), description: text("description").notNull(),
  discountType: text("discount_type", { enum: ["PERCENT", "FIXED"] }).notNull().default("PERCENT"),
  discountValue: integer("discount_value").notNull(), minOrderAmount: integer("min_order_amount").notNull().default(0),
  maxUses: integer("max_uses"), usedCount: integer("used_count").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true, mode: "date" }), endsAt: timestamp("ends_at", { withTimezone: true, mode: "date" }),
  isActive: boolean("is_active").notNull().default(true), createdAt: createdAt(), updatedAt: updatedAt(),
}, (t) => [index("promotions_active_idx").on(t.isActive)]).enableRLS();

export const settings = zeus.table("settings", { key: text("key").primaryKey(), value: text("value").notNull(), updatedAt: updatedAt() }).enableRLS();
export const contactMessages = zeus.table("contact_messages", {
  id: id(), name: text("name").notNull(), email: text("email").notNull(), phone: text("phone"), subject: text("subject").notNull(),
  message: text("message").notNull(), status: text("status", { enum: ["NEW", "READ", "REPLIED"] }).notNull().default("NEW"), createdAt: createdAt(),
}, (t) => [index("messages_status_idx").on(t.status, t.createdAt)]).enableRLS();
export const newsletterSubscribers = zeus.table("newsletter_subscribers", {
  id: id(), email: text("email").notNull().unique(), isActive: boolean("is_active").notNull().default(true), createdAt: createdAt(),
}).enableRLS();
export const rateLimits = zeus.table("rate_limits", { key: text("key").primaryKey(), count: integer("count").notNull().default(0), resetAt: timestamp("reset_at", { withTimezone: true, mode: "date" }).notNull(), updatedAt: updatedAt() }).enableRLS();
export const auditLogs = zeus.table("audit_logs", { id: id(), actorId: text("actor_id").notNull(), action: text("action").notNull(), target: text("target"), details: text("details"), createdAt: createdAt() }, (t) => [index("audit_actor_idx").on(t.actorId, t.createdAt)]).enableRLS();

export type Product = typeof products.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type User = typeof users.$inferSelect;
export type Order = typeof orders.$inferSelect;
