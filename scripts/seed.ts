import "dotenv/config";
import { db } from "../src/lib/db";
import { categories, products, settings, promotions } from "../src/lib/schema";
import { eq } from "drizzle-orm";

const categoryData = [
  { name: "E-books", slug: "ebooks", icon: "BookOpen", description: "Des guides pour apprendre à votre rythme.", sortOrder: 1 },
  { name: "Formations numériques", slug: "formations-numeriques", icon: "GraduationCap", description: "Développez de nouvelles compétences.", sortOrder: 2 },
  { name: "Templates et modèles", slug: "templates-modeles", icon: "LayoutTemplate", description: "Des modèles prêts à personnaliser.", sortOrder: 3 },
  { name: "Graphisme et affiches", slug: "graphisme-affiches", icon: "Palette", description: "Donnez vie à vos idées créatives.", sortOrder: 4 },
  { name: "Outils numériques", slug: "outils-numeriques", icon: "WandSparkles", description: "Des outils pour gagner du temps.", sortOrder: 5 },
  { name: "Applications et logiciels", slug: "applications-logiciels", icon: "AppWindow", description: "La technologie au service de vos projets.", sortOrder: 6 },
  { name: "Packs numériques", slug: "packs-numeriques", icon: "Package", description: "Tout ce qu'il vous faut, en un pack.", sortOrder: 7 },
  { name: "Autres produits", slug: "autres-produits", icon: "Shapes", description: "Découvrez encore plus de ressources.", sortOrder: 8 },
];
const entries = [
  { name: "Pack créateur de contenu", slug: "pack-createur-de-contenu", category: "packs-numeriques", image: "/images/product-design.jpg", price: 6500, compareAtPrice: 8500, isFeatured: true, isNew: false, shortDescription: "Tout pour créer du contenu qui se démarque.", description: "Donnez une nouvelle dimension à votre présence en ligne avec ce pack pensé pour les créateurs. Une sélection de ressources numériques pour imaginer, organiser et partager vos idées avec style.\n\nFiche de démonstration : remplacez ce contenu et ajoutez votre propre fichier depuis l’administration avant toute mise en vente.", features: ["Ressources numériques à personnaliser", "Adapté aux créateurs et entrepreneurs", "Utilisable sur ordinateur et mobile", "Accès après paiement confirmé"] },
  { name: "Le guide du business digital", slug: "guide-business-digital", category: "ebooks", image: "/images/product-business.jpg", price: 3500, compareAtPrice: 5000, isFeatured: true, isNew: false, shortDescription: "Les clés pour lancer votre activité en ligne.", description: "Un guide pratique pour poser les bases de votre projet digital, identifier votre audience et construire une stratégie à votre image.\n\nProduit de démonstration à remplacer par votre propre contenu avant la mise en vente.", features: ["Guide au format numérique", "Conseils pratiques et accessibles", "Pour débutants et entrepreneurs", "Lecture sur tous vos appareils"] },
  { name: "Templates Instagram Premium", slug: "templates-instagram-premium", category: "templates-modeles", image: "/images/product-social.jpg", price: 4500, compareAtPrice: 6000, isFeatured: true, isNew: true, shortDescription: "Une identité visuelle qui attire le regard.", description: "Simplifiez votre création de contenu avec une collection de modèles modernes pour vos publications et stories. Personnalisez-les aux couleurs de votre marque.\n\nProduit de démonstration à remplacer par votre propre contenu avant la mise en vente.", features: ["Modèles de publications et stories", "Designs modernes et personnalisables", "Pour créateurs et petites entreprises", "Ressources numériques"] },
  { name: "Maîtriser le marketing digital", slug: "maitriser-marketing-digital", category: "formations-numeriques", image: "/images/product-creative.jpg", price: 9500, compareAtPrice: 12000, isFeatured: true, isNew: false, shortDescription: "Développez votre visibilité et votre audience.", description: "Explorez les fondamentaux du marketing digital et construisez une présence en ligne cohérente grâce à une approche claire et progressive.\n\nProduit de démonstration à remplacer par votre propre contenu avant la mise en vente.", features: ["Apprentissage à votre rythme", "Approche pratique", "Pour entrepreneurs et créateurs", "Ressources numériques"] },
  { name: "Le kit de productivité", slug: "kit-de-productivite", category: "outils-numeriques", image: "/images/product-productivity.jpg", price: 5500, compareAtPrice: null, isFeatured: false, isNew: true, shortDescription: "Organisez vos projets avec simplicité.", description: "Un ensemble d'outils pour clarifier vos priorités et avancer sereinement sur vos projets, jour après jour.\n\nProduit de démonstration à remplacer par votre propre contenu avant la mise en vente.", features: ["Outils d'organisation", "Utilisation flexible", "Pour projets personnels et professionnels", "Format numérique"] },
  { name: "100 prompts IA essentiels", slug: "100-prompts-ia-essentiels", category: "outils-numeriques", image: "/images/product-ai.jpg", price: 4000, compareAtPrice: 5500, isFeatured: false, isNew: true, shortDescription: "Libérez votre créativité avec l'intelligence artificielle.", description: "Découvrez des idées de prompts pour accélérer vos recherches, développer vos idées et créer des contenus plus facilement.\n\nProduit de démonstration à remplacer par votre propre contenu avant la mise en vente.", features: ["Prompts classés par thématique", "Faciles à adapter", "Pour créateurs et entrepreneurs", "Guide numérique"] },
  { name: "Pack identité de marque", slug: "pack-identite-de-marque", category: "graphisme-affiches", image: "/images/product-creative.jpg", price: 7500, compareAtPrice: 10000, isFeatured: false, isNew: true, shortDescription: "Construisez une marque mémorable.", description: "Une base créative pour imaginer une identité visuelle cohérente et donner vie à votre marque.\n\nProduit de démonstration à remplacer par votre propre contenu avant la mise en vente.", features: ["Éléments graphiques personnalisables", "Univers visuel moderne", "Adapté aux projets créatifs", "Fichiers numériques"] },
  { name: "Lancer son business en ligne", slug: "lancer-business-en-ligne", category: "formations-numeriques", image: "/images/product-business.jpg", price: 6000, compareAtPrice: null, isFeatured: false, isNew: true, shortDescription: "Passez de l'idée à l'action, pas à pas.", description: "Une introduction accessible pour transformer une idée en projet digital. Avancez à votre rythme avec une méthode structurée.\n\nProduit de démonstration à remplacer par votre propre contenu avant la mise en vente.", features: ["Méthode étape par étape", "Idéal pour débuter", "Apprentissage flexible", "Ressources numériques"] },
  { name: "Modèles de présentation pro", slug: "modeles-presentation-pro", category: "templates-modeles", image: "/images/product-design.jpg", price: 5000, compareAtPrice: null, isFeatured: false, isNew: false, shortDescription: "Présentez vos idées avec impact.", description: "Des modèles de présentation pour mettre vos projets en valeur. Produit de démonstration à personnaliser avant mise en vente.", features: ["Modèles personnalisables", "Style professionnel", "Pour tous vos projets"] },
  { name: "Affiches créatives", slug: "affiches-creatives", category: "graphisme-affiches", image: "/images/product-social.jpg", price: 3000, compareAtPrice: 4000, isFeatured: false, isNew: false, shortDescription: "Des visuels pour donner vie à vos idées.", description: "Une sélection d'affiches à personnaliser. Produit de démonstration à remplacer avant mise en vente.", features: ["Créations personnalisables", "Format numérique", "Pour vos communications"] },
  { name: "Boîte à outils entrepreneur", slug: "boite-outils-entrepreneur", category: "packs-numeriques", image: "/images/product-productivity.jpg", price: 8500, compareAtPrice: null, isFeatured: false, isNew: false, shortDescription: "Les essentiels pour avancer plus loin.", description: "Des ressources pour accompagner votre projet entrepreneurial. Produit de démonstration à remplacer avant mise en vente.", features: ["Ressources complémentaires", "Adapté aux entrepreneurs", "Format numérique"] },
  { name: "Carnet d'idées digital", slug: "carnet-idees-digital", category: "ebooks", image: "/images/product-ai.jpg", price: 2500, compareAtPrice: null, isFeatured: false, isNew: false, shortDescription: "Capturez vos idées, où que vous soyez.", description: "Un carnet numérique pour noter et développer vos idées. Produit de démonstration à remplacer avant mise en vente.", features: ["Format numérique", "Facile à utiliser", "Pour tous vos appareils"] },
];
async function main() {
  for (const category of categoryData) await db.insert(categories).values(category).onConflictDoNothing();
  const allCats = await db.select().from(categories);
  for (const entry of entries) {
    const { category, features, ...data } = entry;
    const cat = allCats.find((c) => c.slug === category);
    if (!cat) throw new Error(`Catégorie introuvable : ${category}`);
    await db.insert(products).values({ ...data, categoryId: cat.id, features: JSON.stringify(features) }).onConflictDoNothing();
  }
  const defaults = [
    { key: "store_name", value: "ZEUS DIGITAL" },
    { key: "store_email", value: "" },
    { key: "store_phone", value: "" },
    { key: "store_location", value: "Burkina Faso" },
    { key: "instagram_url", value: "" },
    { key: "facebook_url", value: "" },
    { key: "whatsapp_url", value: "" },
    { key: "catalog_demo", value: "true" },
  ];
  for (const setting of defaults) await db.insert(settings).values(setting).onConflictDoNothing();
  // Code d'exemple visible dans le panier. Aucun paiement n'est activé.
  const [promo] = await db.select().from(promotions).where(eq(promotions.code, "BIENVENUE10"));
  if (!promo) await db.insert(promotions).values({ code: "BIENVENUE10", description: "10 % de bienvenue sur votre commande", discountType: "PERCENT", discountValue: 10 });
  console.log(`${entries.length} produits de démonstration et ${categoryData.length} catégories prêts. Aucun administrateur ni paiement n'a été activé.`);
}
main().catch((err) => { console.error(err); process.exit(1); });
