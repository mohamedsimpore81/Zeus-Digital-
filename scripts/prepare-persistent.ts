import "dotenv/config";
import { constants } from "node:fs";
import { access, mkdir, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import { categories, contactMessages, newsletterSubscribers, orders, products, promotions, settings, users } from "../src/lib/schema";

const INITIAL_CATALOGUE = "__initial_catalogue";

function inside(root: string, candidate: string, allowRoot = false) {
  const relative = path.relative(root, candidate);
  return (allowRoot || relative.length > 0) && relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

/** Évite de démarrer sur une base éphémère si le disque attendu n'est pas monté. */
async function checkPersistentPaths() {
  const dataDir = process.env.PERSISTENT_DATA_DIR;
  const database = process.env.DATABASE_URL;
  const storage = process.env.PRIVATE_STORAGE_PATH;
  if (!dataDir || !path.isAbsolute(dataDir) || path.resolve(dataDir) === path.parse(dataDir).root || !database || !storage || !path.isAbsolute(storage) || process.env.STORAGE_DRIVER !== "local") {
    throw new Error("Configurez un disque monté, DATABASE_URL (file:), PRIVATE_STORAGE_PATH absolu et STORAGE_DRIVER=local.");
  }
  const root = await realpath(dataDir);
  const mountInfo = await readFile("/proc/self/mountinfo", "utf8");
  const mountPoints = mountInfo.split("\n").map((line) => line.split(" ")[4]?.replace(/\\([0-7]{3})/g, (_, octal: string) => String.fromCharCode(parseInt(octal, 8))));
  if (!mountPoints.includes(root)) throw new Error(`Le disque attendu n'est pas monté sur ${root}. Démarrage interrompu pour éviter une perte de données.`);
  await access(root, constants.R_OK | constants.W_OK);

  const dbUrl = new URL(database);
  if (dbUrl.protocol !== "file:" || dbUrl.host || dbUrl.search || dbUrl.hash) throw new Error("DATABASE_URL doit désigner un fichier SQLite local sans paramètres.");
  const dbFile = fileURLToPath(dbUrl);
  const storageDir = path.resolve(storage);
  if (!inside(root, dbFile) || !inside(root, storageDir)) throw new Error("La base et les fichiers privés doivent être situés sur le disque persistant.");
  await mkdir(path.dirname(dbFile), { recursive: true });
  await mkdir(storageDir, { recursive: true });
  if (!inside(root, await realpath(path.dirname(dbFile)), true) || !inside(root, await realpath(storageDir))) throw new Error("Un chemin résolu sort du disque persistant.");
  // Refuse une base existante qui serait un lien symbolique vers un autre volume.
  try {
    if (!inside(root, await realpath(dbFile))) throw new Error("La base résolue sort du disque persistant.");
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  return root;
}

async function main() {
  const root = await checkPersistentPaths();
  // Import après validation : ne jamais créer accidentellement une base sur un disque éphémère.
  const { db } = await import("../src/lib/db");
  await migrate(db, { migrationsFolder: "./drizzle" });

  let [marker] = await db.select().from(settings).where(eq(settings.key, INITIAL_CATALOGUE)).limit(1);
  if (!marker) {
    // Ne pas modifier une base déjà utilisée ou importée. Le catalogue d'exemple
    // ne s'installe automatiquement que sur une base vierge.
    const existing = await Promise.all([
      db.select({ id: users.id }).from(users).limit(1),
      db.select({ id: categories.id }).from(categories).limit(1),
      db.select({ id: products.id }).from(products).limit(1),
      db.select({ id: orders.id }).from(orders).limit(1),
      db.select({ key: settings.key }).from(settings).limit(1),
      db.select({ id: contactMessages.id }).from(contactMessages).limit(1),
      db.select({ id: newsletterSubscribers.id }).from(newsletterSubscribers).limit(1),
      db.select({ id: promotions.id }).from(promotions).limit(1),
    ]);
    await db.insert(settings).values({ key: INITIAL_CATALOGUE, value: existing.some((rows) => rows.length > 0) ? "existing" : "in_progress" }).onConflictDoNothing();
    [marker] = await db.select().from(settings).where(eq(settings.key, INITIAL_CATALOGUE)).limit(1);
  }
  if (marker.value === "in_progress") {
    // Si l'initialisation est interrompue, le seed idempotent reprend au prochain démarrage.
    execFileSync("npm", ["run", "db:seed"], { stdio: "inherit" });
    await db.update(settings).set({ value: "complete" }).where(eq(settings.key, INITIAL_CATALOGUE));
    console.log("Catalogue de démonstration initialisé une seule fois.");
  } else {
    console.log("Catalogue existant conservé sans réinitialisation.");
  }
  console.log(`Base et fichiers privés configurés sur le disque monté ${root}.`);
}
main().catch((error) => { console.error("Initialisation du stockage persistant impossible :", error instanceof Error ? error.message : error); process.exitCode = 1; });
