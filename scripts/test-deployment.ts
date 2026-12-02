/** Tests de configuration purs : pas de compte ni de ressource cloud. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { Pool } from "pg";
import { postgresConnection } from "../src/lib/postgres-connection";
import { clientIpFromHeaders } from "../src/lib/request-ip";
import { sameOrigin } from "../src/lib/request-origin";
import { uploadLimits } from "../src/lib/deployment";

async function main() {
  // Aucun fichier ne doit être créé si une configuration serverless tenterait
  // d'utiliser SQLite local par erreur.
  const guard = spawnSync(process.execPath, ["--import", "tsx", "-e", 'require("./src/lib/db.ts")'], {
    cwd: process.cwd(), encoding: "utf8", env: { ...process.env, NODE_ENV: "production", SITE_ID: "local-guard-test", DATABASE_URL: "file::memory:" },
  });
  assert.notEqual(guard.status, 0);
  assert.match(guard.stderr, /base distante persistante/);
  const prod: NodeJS.ProcessEnv = { NODE_ENV: "production" };
  assert.throws(() => postgresConnection("postgres://user:do-not-print@invalid host/db", prod), (error: unknown) => error instanceof Error && /invalide/.test(error.message) && !String(error).includes("do-not-print"));
  const cfg = postgresConnection("postgresql://user:password@db.example.test:6543/postgres?sslmode=disable&host=other.example&sslnegotiation=direct", prod);
  assert(!cfg.url.includes("sslmode") && !cfg.url.includes("host=") && !cfg.url.includes("sslnegotiation"));
  assert.equal(cfg.options.max, 1);
  assert.equal(cfg.options.pipeline, false);
  assert.equal(cfg.options.sslnegotiation, "postgres");
  assert(typeof cfg.options.ssl === "object" && cfg.options.ssl.rejectUnauthorized === true);
  const pool = new Pool({ connectionString: cfg.url, ...cfg.options });
  assert.equal(pool.options.max, 1);
  await pool.end();
  assert.throws(() => postgresConnection("postgres://u:p@remote.test/db", { ...prod, DATABASE_SSL: "disable" }), /TLS/);
  assert.throws(() => postgresConnection("postgres://u:p@127.0.0.1/db", { ...prod, DATABASE_SSL: "disable" }), /TLS/);
  assert.equal(postgresConnection("postgres://u:p@127.0.0.1/db", { NODE_ENV: "development", DATABASE_SSL: "disable" }).options.ssl, false);
  assert.throws(() => postgresConnection("postgres://u:p@remote.test/db", { ...prod, DATABASE_CA_CERT: "not a certificate" }), /PEM/);
  const fakeCert = "-----BEGIN CERTIFICATE-----\\nTEST\\n-----END CERTIFICATE-----";
  const custom = postgresConnection("postgres://u:p@remote.test/db", { ...prod, DATABASE_CA_CERT: fakeCert });
  assert(typeof custom.options.ssl === "object" && custom.options.ssl.ca?.includes(fakeCert.replace(/\\n/g, "\n")));

  const saved = { site: process.env.SITE_ID, netlify: process.env.NETLIFY, canonical: process.env.NEXT_PUBLIC_SITE_URL, url: process.env.URL };
  const originalNetlify = Object.getOwnPropertyDescriptor(globalThis, "Netlify");
  try {
    process.env.SITE_ID = "local-configuration-test";
    process.env.NEXT_PUBLIC_SITE_URL = "https://store.example";
    assert.deepEqual(uploadLimits(), { imageMb: 4, fileMb: 4 });
    const spoofed = new Headers({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "1.2.3.4", "x-nf-client-connection-ip": "203.0.113.1" });
    Reflect.deleteProperty(globalThis, "Netlify");
    assert.equal(clientIpFromHeaders(spoofed), "unknown");
    Object.defineProperty(globalThis, "Netlify", { configurable: true, value: { context: { ip: "198.51.100.8" } } });
    assert.equal(clientIpFromHeaders(spoofed), "198.51.100.8");
    Object.defineProperty(globalThis, "Netlify", { configurable: true, value: { context: { ip: "not-an-ip" } } });
    assert.equal(clientIpFromHeaders(spoofed), "unknown");
    Object.defineProperty(globalThis, "Netlify", { configurable: true, get: () => { throw new Error("hors requête"); } });
    assert.equal(clientIpFromHeaders(spoofed), "unknown");
    const request = (origin: string | undefined, forwardedHost?: string) => new Request("http://localhost:3000/api", { headers: { ...(origin ? { origin } : {}), ...(forwardedHost ? { "x-forwarded-host": forwardedHost } : {}) } });
    assert.equal(sameOrigin(request("https://store.example")), true);
    assert.equal(sameOrigin(request("https://evil.example", "evil.example")), false);
    assert.equal(sameOrigin(request(undefined)), false);
    delete process.env.NEXT_PUBLIC_SITE_URL;
    process.env.URL = "https://canonical.netlify.app";
    assert.equal(sameOrigin(request("https://canonical.netlify.app")), true);
    process.env.URL = "http://canonical.netlify.app";
    assert.equal(sameOrigin(request("http://canonical.netlify.app")), false);
  } finally {
    if (originalNetlify) Object.defineProperty(globalThis, "Netlify", originalNetlify);
    else Reflect.deleteProperty(globalThis, "Netlify");
    for (const [key, value] of Object.entries({ SITE_ID: saved.site, NETLIFY: saved.netlify, NEXT_PUBLIC_SITE_URL: saved.canonical, URL: saved.url })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
  console.log("✓ Configuration TLS, pooler, IP Netlify, origine et tailles serverless.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
