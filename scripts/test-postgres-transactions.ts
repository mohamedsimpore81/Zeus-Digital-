/** Réservations de connexion, transactions concurrentes et rollback, en PostgreSQL local jetable. */
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { postgresConnection } from "../src/lib/postgres-connection";

async function main() {
  const pg = new PGlite();
  const socket = new PGLiteSocketServer({ db: pg, port: 0, host: "127.0.0.1", maxConnections: 2 });
  let pool: Pool | undefined;
  try {
    await pg.exec("CREATE TABLE isolated_writes (owner text NOT NULL, seq integer NOT NULL, PRIMARY KEY (owner, seq));");
    await socket.start();
    const cfg = postgresConnection(`postgresql://postgres:postgres@${socket.getServerConn()}/postgres`, { NODE_ENV: "development", DATABASE_SSL: "disable" });
    pool = new Pool({ connectionString: cfg.url, ...cfg.options });
    const client = await pool.connect();
    assert.equal(client.pipeline, false, "Le pooler transaction ne doit pas recevoir de requêtes pipelinées.");
    client.release();
    const db = drizzle(pool);
    const events: string[] = [];
    let firstReady!: () => void, releaseFirst!: () => void;
    const firstStarted = new Promise<void>((resolve) => { firstReady = resolve; });
    const gate = new Promise<void>((resolve) => { releaseFirst = resolve; });
    const first = db.transaction(async (tx) => {
      events.push("first:start");
      await tx.execute(sql`INSERT INTO isolated_writes VALUES ('first', 1)`);
      firstReady();
      await gate;
      await tx.execute(sql`INSERT INTO isolated_writes VALUES ('first', 2)`);
      events.push("first:end");
    });
    await Promise.race([firstStarted, first]);
    const rolledBack = db.transaction(async (tx) => {
      events.push("rollback:start");
      await tx.execute(sql`INSERT INTO isolated_writes VALUES ('rollback', 1)`);
      events.push("rollback:end");
      throw new Error("rollback volontaire");
    });
    // Brancher immédiatement le rejet pour éviter une erreur non gérée.
    const rolledBackResult = assert.rejects(rolledBack, /rollback volontaire/);
    const last = db.transaction(async (tx) => {
      events.push("last:start");
      await tx.execute(sql`INSERT INTO isolated_writes VALUES ('last', 1)`);
      events.push("last:end");
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    const whileFirstOpen = [...events];
    releaseFirst();
    await Promise.all([first, rolledBackResult, last]);
    assert.deepEqual(whileFirstOpen, ["first:start"], "Une autre transaction a utilisé la connexion réservée.");
    assert.deepEqual(events, ["first:start", "first:end", "rollback:start", "rollback:end", "last:start", "last:end"]);
    const rows = (await pool.query("SELECT owner, seq FROM isolated_writes ORDER BY owner, seq")).rows;
    assert.deepEqual(rows, [{ owner: "first", seq: 1 }, { owner: "first", seq: 2 }, { owner: "last", seq: 1 }]);
    console.log("✓ PostgreSQL local : connexion réservée, transactions concurrentes et rollback isolé.");
  } finally {
    await pool?.end();
    await socket.stop();
    await pg.close();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
