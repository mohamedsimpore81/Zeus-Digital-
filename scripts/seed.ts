import "dotenv/config";
import { closeDb, db } from "../src/lib/db";
import { categories, products, settings, promotions } from "../src/lib/schema";
import { eq } from "drizzle-orm";

import { categoryData, entries, defaults } from "./demo-catalog";

async function main() {
  for (const category of categoryData) await db.insert(categories).values(category).onConflictDoNothing();
  const allCats = await db.select().from(categories);
  for (const entry of entries) {
    const { category, features, ...data } = entry;
    const cat = allCats.find((c) => c.slug === category);
    if (!cat) throw new Error(`Catégorie introuvable : ${category}`);
    await db.insert(products).values({ ...data, categoryId: cat.id, features: JSON.stringify(features) }).onConflictDoNothing();
  }
  for (const setting of defaults) await db.insert(settings).values(setting).onConflictDoNothing();
  // Code d'exemple visible dans le panier. Aucun paiement n'est activé.
  const [promo] = await db.select().from(promotions).where(eq(promotions.code, "BIENVENUE10"));
  if (!promo) await db.insert(promotions).values({ code: "BIENVENUE10", description: "10 % de bienvenue sur votre commande", discountType: "PERCENT", discountValue: 10 });
  console.log(`${entries.length} produits de démonstration et ${categoryData.length} catégories prêts. Aucun administrateur ni paiement n'a été activé.`);
}
main().catch((err) => { console.error(err); process.exitCode = 1; }).finally(closeDb);
