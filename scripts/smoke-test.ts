/** Tests d'intégration locaux. Démarrez d'abord le serveur et utilisez exclusivement une base locale. */
import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { closeDb, db } from "../src/lib/db";
import { auditLogs, categories, contactMessages, downloadAccesses, newsletterSubscribers, orderItems, orders, passwordResetTokens, payments, products, promotions, rateLimits, reviews, sessions, users } from "../src/lib/schema";
import { createHash } from "node:crypto";

const base = process.env.SMOKE_URL || "http://localhost:3000";
const parsed = new URL(base);
const databaseUrl = process.env.DATABASE_URL || "";
let disposablePostgres = false;
if (process.env.SMOKE_ALLOW_DISPOSABLE_POSTGRES === "true" && /^postgres(?:ql)?:\/\//.test(databaseUrl)) {
  const dbUrl = new URL(databaseUrl);
  disposablePostgres = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(dbUrl.hostname) && process.env.DATABASE_SSL === "disable";
}
if (!["localhost", "127.0.0.1"].includes(parsed.hostname) || !(databaseUrl.startsWith("file:") || disposablePostgres) || (process.env.STORAGE_DRIVER && process.env.STORAGE_DRIVER !== "local") || process.env.NODE_ENV === "production") throw new Error("Ce test destructif exige une base jetable locale, un serveur et un stockage locaux de développement.");
const suffix = randomBytes(5).toString("hex");
const customerEmail = `smoke-${suffix}@example.test`, adminEmail = `admin-${suffix}@example.test`, previewEmail = `preview-${suffix}@example.test`, password = `Test-${randomBytes(15).toString("hex")}`;
const ip = "127.0.0.99";
const cleanup = { users: [] as string[], orders: [] as string[], products: [] as string[], categories: [] as string[], promotions: [] as string[], files: [] as string[] };
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
async function request(url: string, method = "GET", body?: unknown, cookie?: string, origin = base, extraHeaders: Record<string, string> = {}) {
  const headers: Record<string, string> = { "Origin": origin, "X-Real-IP": ip, ...extraHeaders };
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch(`${base}${url}`, { method, headers, body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body), redirect: "manual" });
  const text = await response.text(); let data: Record<string, unknown> = {};
  try { data = JSON.parse(text); } catch { /* HTML */ }
  return { response, data, text, cookie: response.headers.get("set-cookie")?.split(";")[0] || "" };
}
async function main() {
  const [seedProduct] = await db.select().from(products).where(eq(products.isActive, true)).limit(1);
  const [category] = await db.select().from(categories).where(eq(categories.isActive, true)).limit(1);
  assert(seedProduct && category, "Exécutez npm run db:setup avant les tests.");
  const cross = await request("/api/auth/register", "POST", {}, undefined, "https://evil.example"); assert.equal(cross.response.status, 403);
  // L'aperçu HTTPS peut être intégré dans une iframe : cookie partitionné et supprimé avec les mêmes attributs.
  const previewOrigin = "https://3000-test.e2b.app", previewHeaders = { "X-Forwarded-Host": "3000-test.e2b.app" };
  const previewSignup = await request("/api/auth/register", "POST", { name: "Test aperçu", email: previewEmail, password, acceptTerms: true }, undefined, previewOrigin, previewHeaders);
  assert.equal(previewSignup.response.status, 200, previewSignup.text);
  const [previewUser] = await db.select().from(users).where(eq(users.email, previewEmail)); assert(previewUser); cleanup.users.push(previewUser.id);
  const previewSetCookie = previewSignup.response.headers.get("set-cookie") || "";
  assert.match(previewSetCookie, /Secure/i); assert.match(previewSetCookie, /HttpOnly/i); assert.match(previewSetCookie, /SameSite=None/i); assert.match(previewSetCookie, /Partitioned/i);
  const previewLogout = await request("/api/auth/logout", "POST", undefined, previewSignup.cookie, previewOrigin, previewHeaders);
  assert.equal(previewLogout.response.status, 200); assert.match(previewLogout.response.headers.get("set-cookie") || "", /Partitioned/i); assert.match(previewLogout.response.headers.get("set-cookie") || "", /Max-Age=0/i);
  const anonAdmin = await request("/api/admin/products", "POST", {}); assert.equal(anonAdmin.response.status, 403);
  const signup = await request("/api/auth/register", "POST", { name: "Test client", email: customerEmail, password, acceptTerms: true, role: "ADMIN" }); assert.equal(signup.response.status, 200, signup.text); assert(signup.cookie.includes("zeus_session="));
  let customerCookie = signup.cookie;
  const [customer] = await db.select().from(users).where(eq(users.email, customerEmail)); assert(customer); cleanup.users.push(customer.id); assert.equal(customer.role, "CUSTOMER"); assert.notEqual(customer.passwordHash, password);
  const forbidden = await request("/api/admin/products", "POST", {}, customerCookie); assert.equal(forbidden.response.status, 403);
  const adminPage = await request("/admin/clients", "GET", undefined, customerCookie); assert.equal(adminPage.response.status, 404);
  const cart = await request(`/api/cart?ids=${seedProduct.id}`); assert.equal(cart.response.status, 200); const cartProduct = (cart.data.products as Record<string, unknown>[])[0]; assert.equal(cartProduct.price, seedProduct.price); assert(!("fileKey" in cartProduct));
  const badQuantity = await request("/api/quote", "POST", { items: [{ id: seedProduct.id, quantity: 2 }] }, customerCookie); assert.equal(badQuantity.response.status, 400);
  const quote = await request("/api/quote", "POST", { items: [{ id: seedProduct.id, quantity: 1, price: 1 }], promoCode: "BIENVENUE10" }, customerCookie); assert.equal(quote.response.status, 200, quote.text); assert.equal(quote.data.subtotal, seedProduct.price); assert.equal(quote.data.discount, Math.floor(seedProduct.price / 10));
  const profile = await request("/api/account", "PATCH", { name: "Test client modifié", phone: "+22670000000", country: "Burkina Faso", city: "Ouagadougou" }, customerCookie); assert.equal(profile.response.status, 200, profile.text);
  const review = await request("/api/reviews", "POST", { productId: seedProduct.id, rating: 5, comment: "Un avis sans achat ne doit pas passer." }, customerCookie); assert.equal(review.response.status, 403);
  const reset = await request("/api/auth/forgot", "POST", { email: customerEmail }); assert.equal(reset.response.status, 200); if (!process.env.SMTP_HOST) assert.equal(reset.data.configured, false);
  // Vérifie l'usage unique du lien et l'invalidation des sessions, indépendamment de SMTP.
  const resetToken = randomBytes(32).toString("base64url"), newPassword = `New-${randomBytes(15).toString("hex")}`;
  await db.insert(passwordResetTokens).values({ userId: customer.id, tokenHash: sha(resetToken), expiresAt: new Date(Date.now() + 300000) });
  const resetDone = await request("/api/auth/reset", "POST", { token: resetToken, password: newPassword }); assert.equal(resetDone.response.status, 200, resetDone.text);
  const resetReplay = await request("/api/auth/reset", "POST", { token: resetToken, password: newPassword }); assert.equal(resetReplay.response.status, 400);
  const oldSession = await request("/api/account", "PATCH", { name: "Test client", phone: "", country: "", city: "" }, customerCookie); assert.equal(oldSession.response.status, 401);
  const relogin = await request("/api/auth/login", "POST", { email: customerEmail, password: newPassword }); assert.equal(relogin.response.status, 200, relogin.text); customerCookie = relogin.cookie;
  const contact = await request("/api/contact", "POST", { name: "Test client", email: customerEmail, phone: "", subject: `Test ${suffix}`, message: "Message temporaire de vérification." }); assert.equal(contact.response.status, 200, contact.text);
  const newsletter = await request("/api/newsletter", "POST", { email: customerEmail, consent: true }); assert.equal(newsletter.response.status, 200, newsletter.text);
  console.log("✓ Inscription, sessions, limites de privilèges, catalogue, panier, profil et formulaires.");

  const [admin] = await db.insert(users).values({ name: "Admin test temporaire", email: adminEmail, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN" }).returning(); cleanup.users.push(admin.id);
  const login = await request("/api/auth/login", "POST", { email: adminEmail, password }); assert.equal(login.response.status, 200, login.text); assert(login.cookie);
  const authorized = await request("/admin/produits", "GET", undefined, login.cookie); assert.equal(authorized.response.status, 200);
  const digital = new FormData(); digital.set("kind", "digital"); digital.set("file", new File(["fichier privé de test"], "test-zeus.txt", { type: "text/plain" }));
  const upload = await request("/api/admin/files", "POST", digital, login.cookie); assert.equal(upload.response.status, 200, upload.text); const file = upload.data.file as { key: string; name: string; size: number; mime: string }; assert(file.key.startsWith("files/")); cleanup.files.push(file.key);
  const mediaForm = new FormData(); mediaForm.set("kind", "image"); mediaForm.set("file", new File([await readFile("public/images/product-design.jpg")], "image.jpg", { type: "image/jpeg" }));
  const media = await request("/api/admin/files", "POST", mediaForm, login.cookie); assert.equal(media.response.status, 200, media.text); const mediaUrl = media.data.url as string; cleanup.files.push(`media/${mediaUrl.split("/").pop()}`);
  const mediaGet = await request(mediaUrl); assert.equal(mediaGet.response.status, 200); assert.equal(mediaGet.response.headers.get("content-type"), "image/webp");
  const productPayload = { name: `Produit test ${suffix}`, slug: `produit-test-${suffix}`, shortDescription: "Produit de test temporaire.", description: "Description de test suffisamment longue.", features: ["Caractéristique de test"], price: 7800, compareAtPrice: 9000, categoryId: category.id, image: mediaUrl, fileKey: file.key, fileName: file.name, fileSize: file.size, fileMime: file.mime, downloadLimit: 5, maxQuantity: 1, isFeatured: false, isNew: false, isActive: true };
  const created = await request("/api/admin/products", "POST", productPayload, login.cookie); assert.equal(created.response.status, 200, created.text); const testProductId = created.data.id as string; cleanup.products.push(testProductId);
  const update = await request(`/api/admin/products/${testProductId}`, "PATCH", { ...productPayload, price: 7900 }, login.cookie); assert.equal(update.response.status, 200, update.text);
  const categoryCreated = await request("/api/admin/categories", "POST", { name: `Catégorie ${suffix}`, slug: `categorie-${suffix}`, description: "Test", icon: "Sparkles", sortOrder: 50, isActive: true }, login.cookie); assert.equal(categoryCreated.response.status, 200, categoryCreated.text); const [testCategory] = await db.select().from(categories).where(eq(categories.slug, `categorie-${suffix}`)); cleanup.categories.push(testCategory.id);
  const promoCreated = await request("/api/admin/promotions", "POST", { code: `TEST${suffix.toUpperCase()}`, description: "Promotion de test", discountType: "PERCENT", discountValue: 5, minOrderAmount: 0, maxUses: null, startsAt: null, endsAt: null, isActive: true }, login.cookie); assert.equal(promoCreated.response.status, 200, promoCreated.text); const [testPromo] = await db.select().from(promotions).where(eq(promotions.code, `TEST${suffix.toUpperCase()}`)); cleanup.promotions.push(testPromo.id);
  console.log("✓ Accès administrateur, téléversements privés/publics, création et modification de produits, catégories et promotions.");

  const order = await request("/api/orders", "POST", { items: [{ id: testProductId, quantity: 1, price: 1 }], name: "Test client", email: customerEmail, phone: "+22670000000", country: "Burkina Faso", paymentMethod: "MOBILE_MONEY", acceptTerms: true }, customerCookie); assert.equal(order.response.status, 200, order.text); assert.equal(order.data.paymentActive, false); const orderId = order.data.id as string; cleanup.orders.push(orderId);
  const [saved] = await db.select().from(orders).where(eq(orders.id, orderId)); assert.equal(saved.status, "PENDING_PAYMENT"); assert.equal(saved.total, 7900); assert.equal((await db.select().from(payments).where(eq(payments.orderId, orderId))).length, 0);
  const [item] = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId)); assert(item);
  assert.equal((await db.select().from(downloadAccesses).where(eq(downloadAccesses.orderItemId, item.id))).length, 0);
  // Défense en profondeur : même un droit inséré accidentellement ne donne aucun fichier sans paiement.
  const [access] = await db.insert(downloadAccesses).values({ userId: customer.id, productId: testProductId, orderItemId: item.id }).returning();
  const pendingDownload = await request(`/api/download/${access.id}`, "GET", undefined, customerCookie); assert.equal(pendingDownload.response.status, 404);
  await db.update(orders).set({ status: "PAID" }).where(eq(orders.id, orderId));
  const unverifiedDownload = await request(`/api/download/${access.id}`, "GET", undefined, customerCookie); assert.equal(unverifiedDownload.response.status, 404);
  // Uniquement en base jetable locale : exerce les requêtes de téléchargement et
  // d'avis avec une ligne de paiement de test insérée directement, pas une passerelle.
  const [localPayment] = await db.insert(payments).values({ orderId, provider: "LOCAL_TEST_ONLY", method: "TEST", amount: 7900, currency: "XOF", status: "SUCCESS" }).returning({ id: payments.id });
  const verifiedDownload = await request(`/api/download/${access.id}`, "GET", undefined, customerCookie); assert.equal(verifiedDownload.response.status, 200, verifiedDownload.text);
  const [used] = await db.select().from(downloadAccesses).where(eq(downloadAccesses.id, access.id)); assert.equal(used.downloadsUsed, 1);
  const verifiedReview = await request("/api/reviews", "POST", { productId: testProductId, rating: 5, comment: "Avis temporaire pour test local." }, customerCookie); assert.equal(verifiedReview.response.status, 200, verifiedReview.text);
  await db.update(orders).set({ isTest: true }).where(eq(orders.id, orderId));
  const testDownload = await request(`/api/download/${access.id}`, "GET", undefined, customerCookie); assert.equal(testDownload.response.status, 404);
  await db.delete(payments).where(eq(payments.id, localPayment.id));
  await db.update(orders).set({ status: "PENDING_PAYMENT", isTest: false }).where(eq(orders.id, orderId));
  const forgedPayment = await request(`/api/admin/orders/${orderId}`, "PATCH", { status: "PAID" }, login.cookie); assert.equal(forgedPayment.response.status, 400);
  const cancelled = await request(`/api/admin/orders/${orderId}`, "PATCH", { status: "CANCELLED" }, login.cookie); assert.equal(cancelled.response.status, 200, cancelled.text);
  const webhook = await request("/api/payments/unknown/webhook", "POST", {}); assert.equal(webhook.response.status, 503);
  const logout = await request("/api/auth/logout", "POST", undefined, customerCookie); assert.equal(logout.response.status, 200);
  const afterLogout = await request("/api/account", "PATCH", { name: "x", phone: "", country: "", city: "" }, customerCookie); assert.equal(afterLogout.response.status, 401);
  console.log("✓ Commande recalculée, paiement désactivé, fichiers inaccessibles sans paiement vérifié, annulation et déconnexion.");
}
async function clean() {
  if (cleanup.orders.length) { await db.delete(downloadAccesses).where(inArray(downloadAccesses.userId, cleanup.users)); await db.delete(orderItems).where(inArray(orderItems.orderId, cleanup.orders)); await db.delete(payments).where(inArray(payments.orderId, cleanup.orders)); await db.delete(orders).where(inArray(orders.id, cleanup.orders)); }
  if (cleanup.users.length) { await db.delete(reviews).where(inArray(reviews.userId, cleanup.users)); await db.delete(passwordResetTokens).where(inArray(passwordResetTokens.userId, cleanup.users)); await db.delete(sessions).where(inArray(sessions.userId, cleanup.users)); await db.delete(auditLogs).where(inArray(auditLogs.actorId, cleanup.users)); await db.delete(users).where(inArray(users.id, cleanup.users)); }
  if (cleanup.products.length) await db.delete(products).where(inArray(products.id, cleanup.products));
  if (cleanup.categories.length) await db.delete(categories).where(inArray(categories.id, cleanup.categories));
  if (cleanup.promotions.length) await db.delete(promotions).where(inArray(promotions.id, cleanup.promotions));
  await db.delete(contactMessages).where(eq(contactMessages.email, customerEmail)); await db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.email, customerEmail));
  const keys = [`register:${ip}`, `login-ip:${ip}`, `login-email:${adminEmail}`, `login-email:${customerEmail}`, `forgot:${ip}`, `reset:${ip}`, `contact:${ip}`, `newsletter:${ip}`, ...cleanup.users.map((id) => `order:${id}:${ip}`)].map(sha);
  await db.delete(rateLimits).where(inArray(rateLimits.key, keys));
  for (const file of cleanup.files) { if (/^(files|media)\/[a-zA-Z0-9/._-]+$/.test(file)) await unlink(path.join(path.resolve(process.env.PRIVATE_STORAGE_PATH || "./private-uploads"), file)).catch(() => {}); }
}
main().catch((error) => { console.error("Échec du test :", error); process.exitCode = 1; }).finally(async () => { try { await clean(); console.log("Données temporaires supprimées."); } finally { await closeDb(); } });
