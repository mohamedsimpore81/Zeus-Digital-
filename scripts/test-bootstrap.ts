/** Test isolé en mémoire ; ne contacte aucun projet Supabase. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { generateBootstrap } from "./generate-supabase-bootstrap";

async function main() {
  const bootstrap = readFileSync("supabase/bootstrap.sql", "utf8");
  assert.equal(bootstrap, generateBootstrap(), "Régénérer supabase/bootstrap.sql après toute modification de la première migration ou du catalogue.");
  const pg = new PGlite();
  const socket = new PGLiteSocketServer({ db: pg, port: 0, host: "127.0.0.1", maxConnections: 2 });
  try {
    await pg.exec("CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;");
    await pg.exec(bootstrap);
    const get = async <T>(sql: string) => (await pg.query<T>(sql)).rows[0];
    const counts = await get<{ categories: number; products: number; users: number; orders: number; migrations: number }>(`SELECT (SELECT count(*)::int FROM zeus.categories) AS categories, (SELECT count(*)::int FROM zeus.products) AS products, (SELECT count(*)::int FROM zeus.users) AS users, (SELECT count(*)::int FROM zeus.orders) AS orders, (SELECT count(*)::int FROM drizzle.__drizzle_migrations) AS migrations`);
    assert.deepEqual(counts, { categories: 8, products: 12, users: 0, orders: 0, migrations: 1 });
    const rls = await get<{ total: number; protected: number }>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE relrowsecurity)::int AS protected FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='zeus' AND relkind='r'`);
    assert.deepEqual(rls, { total: 16, protected: 16 });
    const priv = await get<{ anon: boolean; authenticated: boolean }>("SELECT has_schema_privilege('anon','zeus','USAGE') AS anon, has_schema_privilege('authenticated','zeus','USAGE') AS authenticated");
    assert.deepEqual(priv, { anon: false, authenticated: false });
    await assert.rejects(pg.exec(bootstrap), /existe déjà/);
    assert.equal((await get<{ count: number }>("SELECT count(*)::int AS count FROM zeus.products")).count, 12);
    // Vérifie que le bootstrap enregistré est reconnu par Drizzle, et que db:setup
    // n'écrase pas les données existantes lors d'un redéploiement.
    await pg.exec("UPDATE zeus.products SET name = 'modification persistante' WHERE slug = 'pack-createur-de-contenu'");
    await socket.start();
    const env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: `postgresql://postgres:postgres@${socket.getServerConn()}/postgres`, DATABASE_SSL: "disable", NODE_ENV: "development" };
    // Processus asynchrone : le serveur PGlite utilise aussi cette boucle d'événements.
    const { stdout } = await promisify(execFile)("npm", ["run", "db:setup"], { env, timeout: 30000 });
    process.stdout.write(stdout);
    assert.equal((await get<{ name: string }>("SELECT name FROM zeus.products WHERE slug = 'pack-createur-de-contenu'")).name, "modification persistante");
    assert.equal((await get<{ count: number }>("SELECT count(*)::int AS count FROM drizzle.__drizzle_migrations")).count, 1);
    console.log("✓ Bootstrap atomique, RLS, révocations et compatibilité Drizzle vérifiés en PostgreSQL local jetable.");
  } finally {
    await socket.stop();
    await pg.close();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
