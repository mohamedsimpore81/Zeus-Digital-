import "dotenv/config";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "../src/lib/db";

async function main() {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Base de données à jour.");
}
main().catch((err) => { console.error(err); process.exit(1); });
