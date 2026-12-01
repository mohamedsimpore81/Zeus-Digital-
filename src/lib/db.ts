import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { zeusDb?: ReturnType<typeof makeDb> };
function makeDb() {
  const client = createClient({
    url: process.env.DATABASE_URL || "file:./zeus.db",
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });
  return drizzle(client, { schema });
}
export const db = globalForDb.zeusDb ?? makeDb();
if (process.env.NODE_ENV !== "production") globalForDb.zeusDb = db;
