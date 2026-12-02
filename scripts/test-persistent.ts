// Tests locaux sous Linux : /dev/shm sert uniquement à simuler un point de montage.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@libsql/client";

async function main() {
  assert.equal(process.platform, "linux", "Ce test exige Linux et un point de montage /dev/shm.");
  const mounts = await readFile("/proc/self/mountinfo", "utf8");
  assert(mounts.split("\n").some((line) => line.split(" ")[4] === "/dev/shm"), "Le point de montage /dev/shm est requis pour le test.");
  const dir = await mkdtemp("/dev/shm/zeus-persistent-test-");
  const dbFile = path.join(dir, "zeus.db");
  const env = { ...process.env, DATABASE_URL: `file:${dbFile}`, DATABASE_AUTH_TOKEN: "", PERSISTENT_DATA_DIR: "/dev/shm", STORAGE_DRIVER: "local", PRIVATE_STORAGE_PATH: path.join(dir, "private") };
  const run = (script: string, overrides: Record<string, string> = {}) => execFileSync("npm", ["run", script], { env: { ...env, ...overrides }, stdio: "pipe" });
  try {
    run("db:prepare-persistent");
    let client = createClient({ url: env.DATABASE_URL });
    const [products, categories, marker, users] = await Promise.all([
      client.execute("SELECT COUNT(*) AS n FROM products"), client.execute("SELECT COUNT(*) AS n FROM categories"),
      client.execute("SELECT value FROM settings WHERE key = '__initial_catalogue'"), client.execute("SELECT COUNT(*) AS n FROM users"),
    ]);
    assert.equal(products.rows[0].n, 12); assert.equal(categories.rows[0].n, 8); assert.equal(marker.rows[0].value, "complete"); assert.equal(users.rows[0].n, 0);
    await client.execute("UPDATE products SET slug = 'modifie-test' WHERE slug = 'pack-createur-de-contenu'");
    await client.execute("DELETE FROM promotions WHERE code = 'BIENVENUE10'");
    await client.execute({ sql: "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)", args: ["verification_persistance", "conservee", Date.now()] });
    client.close();

    run("db:prepare-persistent");
    client = createClient({ url: env.DATABASE_URL });
    const [preservedProducts, preservedSetting] = await Promise.all([
      client.execute("SELECT COUNT(*) AS n FROM products"), client.execute("SELECT value FROM settings WHERE key = 'verification_persistance'"),
    ]);
    assert.equal(preservedProducts.rows[0].n, 12); assert.equal(preservedSetting.rows[0].value, "conservee");
    assert.equal((await client.execute("SELECT COUNT(*) AS n FROM products WHERE slug = 'pack-createur-de-contenu'")).rows[0].n, 0);
    assert.equal((await client.execute("SELECT COUNT(*) AS n FROM promotions WHERE code = 'BIENVENUE10'")).rows[0].n, 0);
    client.close();

    // Une base déjà utilisée n'est jamais remplie avec les produits d'exemple.
    const existingUrl = `file:${path.join(dir, "existing.db")}`;
    run("db:migrate", { DATABASE_URL: existingUrl });
    client = createClient({ url: existingUrl });
    await client.execute({ sql: "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)", args: ["store_name", "Boutique existante", Date.now()] });
    client.close();
    run("db:prepare-persistent", { DATABASE_URL: existingUrl });
    client = createClient({ url: existingUrl });
    assert.equal((await client.execute("SELECT COUNT(*) AS n FROM products")).rows[0].n, 0);
    assert.equal((await client.execute("SELECT value FROM settings WHERE key = '__initial_catalogue'")).rows[0].value, "existing");
    client.close();

    // Une installation interrompue reprend et devient complète.
    const interruptedUrl = `file:${path.join(dir, "interrupted.db")}`;
    run("db:migrate", { DATABASE_URL: interruptedUrl });
    client = createClient({ url: interruptedUrl });
    await client.execute({ sql: "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)", args: ["__initial_catalogue", "in_progress", Date.now()] });
    client.close();
    run("db:prepare-persistent", { DATABASE_URL: interruptedUrl });
    client = createClient({ url: interruptedUrl });
    assert.equal((await client.execute("SELECT COUNT(*) AS n FROM products")).rows[0].n, 12);
    assert.equal((await client.execute("SELECT value FROM settings WHERE key = '__initial_catalogue'")).rows[0].value, "complete");
    client.close();

    // Pas de disque monté : aucun fichier de base ne doit être créé.
    const rejectedDb = path.join(dir, "rejected.db");
    const rejected = spawnSync("npm", ["run", "db:prepare-persistent"], { env: { ...env, PERSISTENT_DATA_DIR: dir, DATABASE_URL: `file:${rejectedDb}` }, encoding: "utf8" });
    assert.notEqual(rejected.status, 0); assert.match(rejected.stderr, /n'est pas monté/);
    await assert.rejects(stat(rejectedDb), { code: "ENOENT" });
    const outside = spawnSync("npm", ["run", "db:prepare-persistent"], { env: { ...env, DATABASE_URL: `file:/tmp/zeus-outside-${path.basename(dir)}.db` }, encoding: "utf8" });
    assert.notEqual(outside.status, 0); assert.match(outside.stderr, /situés sur le disque persistant/);
    console.log("✓ Initialisation unique, conservation des modifications, reprise après interruption et refus sans disque monté.");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
main().catch((error) => { console.error("Échec du test de persistance :", error); process.exitCode = 1; });
