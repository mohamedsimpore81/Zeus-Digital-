import { createClient } from "@libsql/client";
import { drizzle as sqliteDrizzle } from "drizzle-orm/libsql";
import { drizzle as postgresDrizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { isEphemeralServerless } from "./deployment";
import { postgresConnection } from "./postgres-connection";

function makeSqliteDb(url: string) {
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  return sqliteDrizzle(client, { schema });
}

type CompatibleDb = ReturnType<typeof makeSqliteDb>;
let pgPool: Pool | undefined;
const globalForDb = globalThis as unknown as { zeusDb?: CompatibleDb };
function makeDb(): CompatibleDb {
  const configured = process.env.DATABASE_URL;
  const serverless = isEphemeralServerless();
  if (serverless && (!configured || configured.startsWith("file:"))) {
    throw new Error("DATABASE_URL doit désigner une base distante persistante sur cet hébergeur.");
  }
  const url = configured || "file:./zeus.db";
  if (!/^postgres(?:ql)?:\/\//i.test(url)) return makeSqliteDb(url);

  // Pooler en mode transaction : TLS vérifié, sans préparation ni pipelining,
  // une connexion par instance. La CA Supabase est à ajouter si nécessaire.
  const connection = postgresConnection(url);
  const pool = new Pool({ connectionString: connection.url, ...connection.options });
  // Une coupure d'une connexion inactive ne doit pas provoquer une exception
  // non gérée ; le pool retirera cette connexion et en ouvrira une nouvelle.
  pool.on("error", (error) => console.error("Connexion PostgreSQL inactive interrompue :", error.message));
  pgPool = pool;
  // Les deux API Drizzle utilisées ici ont la même surface (select, insert,
  // update, delete et transaction). Les colonnes sont celles du dialecte actif.
  return postgresDrizzle(pool, { schema }) as unknown as CompatibleDb;
}
export const db = globalForDb.zeusDb ?? makeDb();
if (process.env.NODE_ENV !== "production") globalForDb.zeusDb = db;

/** Ferme la connexion à la fin des scripts CLI, pas dans le serveur web. */
export async function closeDb() { await pgPool?.end(); }
