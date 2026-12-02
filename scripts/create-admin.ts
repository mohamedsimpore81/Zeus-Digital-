import "dotenv/config";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { closeDb, db } from "../src/lib/db";
import { users } from "../src/lib/schema";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Administrateur";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Définissez ADMIN_EMAIL et un ADMIN_PASSWORD de 12 à 72 octets dans .env. Aucun compte par défaut n'est créé.");
  }
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) throw new Error("Cette adresse possède déjà un compte. Utilisez une nouvelle adresse pour créer l'administrateur.");
  const passwordHash = await bcrypt.hash(password, 12);
  await db.insert(users).values({ name, email, passwordHash, role: "ADMIN" });
  console.log(`Compte administrateur créé pour ${email}. Supprimez ensuite ADMIN_PASSWORD du fichier .env.`);
}
main().catch((err) => { console.error(err.message); process.exitCode = 1; }).finally(closeDb);
