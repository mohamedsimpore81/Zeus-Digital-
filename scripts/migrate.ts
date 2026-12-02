import "dotenv/config";
import { closeDb, db } from "../src/lib/db";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

async function main() {
  if (/^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL || "")) {
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(db as unknown as NodePgDatabase, { migrationsFolder: "./drizzle-pg" });
  } else {
    const { migrate } = await import("drizzle-orm/libsql/migrator");
    await migrate(db, { migrationsFolder: "./drizzle" });
  }
  console.log("Base de données à jour.");
}
main().catch((err) => { console.error(err); process.exitCode = 1; }).finally(closeDb);
