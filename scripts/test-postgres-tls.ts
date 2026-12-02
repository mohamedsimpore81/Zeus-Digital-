/** Vérifie la négociation TLS PostgreSQL localement, avec un certificat jetable. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import dns from "node:dns";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { postgresConnection } from "../src/lib/postgres-connection";

async function main() {
  const dir = await mkdtemp(path.join(os.tmpdir(), "zeus-tls-test-"));
  const pg = new PGlite();
  const pgServer = new PGLiteSocketServer({ db: pg, port: 0, host: "127.0.0.1", maxConnections: 2 });
  const liveSockets = new Set<net.Socket>();
  const tlsServer = tls.createServer();
  const listener = net.createServer();
  try {
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost", "-keyout", path.join(dir, "key.pem"), "-out", path.join(dir, "cert.pem")], { stdio: "ignore" });
    const [key, cert] = await Promise.all([readFile(path.join(dir, "key.pem")), readFile(path.join(dir, "cert.pem"))]);
    tlsServer.setSecureContext({ key, cert });
    await pgServer.start();
    tlsServer.on("secureConnection", (socket) => {
      socket.on("error", () => {});
      const upstream = net.connect(Number(pgServer.getServerConn().split(":").at(-1)), "127.0.0.1");
      upstream.on("error", () => socket.destroy());
      socket.pipe(upstream); upstream.pipe(socket);
      socket.on("close", () => upstream.destroy());
    });
    tlsServer.on("tlsClientError", () => {});
    listener.on("connection", (socket) => {
      liveSockets.add(socket); socket.on("close", () => liveSockets.delete(socket)); socket.on("error", () => {});
      socket.once("data", (chunk) => {
        // Protocole PostgreSQL : SSLRequest précède le handshake TLS.
        if (chunk.length !== 8 || chunk.readInt32BE(0) !== 8 || chunk.readInt32BE(4) !== 80877103) { socket.destroy(); return; }
        socket.pause(); socket.write("S"); tlsServer.emit("connection", socket); socket.resume();
      });
    });
    await new Promise<void>((resolve, reject) => listener.once("error", reject).listen(0, "127.0.0.1", resolve));
    const address = listener.address(); assert(address && typeof address === "object");
    dns.setDefaultResultOrder("ipv4first");
    const env: NodeJS.ProcessEnv = { NODE_ENV: "production", DATABASE_CA_CERT: cert.toString("utf8") };
    const url = `postgresql://postgres:local-test@localhost:${address.port}/postgres?sslmode=disable`;
    const configured = postgresConnection(url, env);
    const good = new Pool({ connectionString: configured.url, ...configured.options });
    try { assert.equal((await good.query("SELECT 1 AS value")).rows[0].value, 1); } finally { await good.end(); }
    const badCa = postgresConnection(url, { NODE_ENV: "production" });
    const untrusted = new Pool({ connectionString: badCa.url, ...badCa.options });
    try { await assert.rejects(untrusted.query("SELECT 1")); } finally { await untrusted.end(); }
    const wrongName = postgresConnection(url.replace("@localhost:", "@127.0.0.1:"), env);
    const mismatched = new Pool({ connectionString: wrongName.url, ...wrongName.options });
    try { await assert.rejects(mismatched.query("SELECT 1")); } finally { await mismatched.end(); }
    console.log("✓ TLS PostgreSQL local : CA correcte acceptée ; CA inconnue et nom d'hôte incorrect refusés.");
  } finally {
    for (const socket of liveSockets) socket.destroy();
    if (listener.listening) await new Promise<void>((resolve) => listener.close(() => resolve()));
    await pgServer.stop(); await pg.close(); await rm(dir, { recursive: true, force: true });
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
