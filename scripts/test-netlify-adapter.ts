/**
 * Test local de l'artefact OpenNext généré par `netlify build --offline`.
 * PostgreSQL/TLS et S3 sont simulés sur loopback ; aucun compte cloud n'est contacté.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import dns from "node:dns";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const origin = "https://example.netlify.app"; // Utiliser la même valeur lors du build local.

async function main() {
  const root = process.cwd();
  const handlerPath = path.join(root, ".netlify/functions-internal/___netlify-server-handler/___netlify-server-handler.mjs");
  const bootstrap = await readFile(path.join(root, "supabase/bootstrap.sql"), "utf8");
  const image = await readFile(path.join(root, "public/images/product-design.jpg"));
  const dir = await mkdtemp(path.join(os.tmpdir(), "zeus-netlify-test-"));
  const pg = new PGlite();
  const pgServer = new PGLiteSocketServer({ db: pg, port: 0, host: "127.0.0.1", maxConnections: 2 });
  const sockets = new Set<net.Socket>();
  const tlsServer = tls.createServer();
  const listener = net.createServer();
  const stored = new Map<string, Buffer>();
  const s3 = http.createServer(async (req, res) => {
    const name = new URL(req.url || "/", "http://localhost").pathname;
    // Le runtime Next initialise Netlify Blobs même pour des pages dynamiques.
    // Réponse locale vide : ce test n'utilise pas de cache distant.
    if (name.startsWith("/api/v1/blobs/")) { res.writeHead(404).end(); return; }
    if (!req.headers.authorization?.startsWith("AWS4-HMAC-SHA256 ")) { res.writeHead(403).end(); return; }
    if (req.method === "PUT") {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      stored.set(name, Buffer.concat(chunks));
      res.writeHead(200, { etag: '"local"' }).end();
    } else if (req.method === "GET" && stored.has(name)) {
      const bytes = stored.get(name)!;
      res.writeHead(200, { "content-length": String(bytes.length) }).end(bytes);
    } else res.writeHead(404).end();
  });
  try {
    await pg.exec("CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;");
    await pg.exec(bootstrap);
    await pgServer.start();
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost", "-keyout", path.join(dir, "key.pem"), "-out", path.join(dir, "cert.pem")], { stdio: "ignore" });
    const [key, cert] = await Promise.all([readFile(path.join(dir, "key.pem")), readFile(path.join(dir, "cert.pem"))]);
    tlsServer.setSecureContext({ key, cert });
    tlsServer.on("secureConnection", (socket) => {
      socket.on("error", () => {});
      const upstream = net.connect(Number(pgServer.getServerConn().split(":").at(-1)), "127.0.0.1");
      upstream.on("error", () => socket.destroy());
      socket.pipe(upstream); upstream.pipe(socket);
      socket.on("close", () => upstream.destroy());
    });
    tlsServer.on("tlsClientError", () => {});
    listener.on("connection", (socket) => {
      sockets.add(socket); socket.on("close", () => sockets.delete(socket)); socket.on("error", () => {});
      socket.once("data", (chunk) => {
        if (chunk.length !== 8 || chunk.readInt32BE(0) !== 8 || chunk.readInt32BE(4) !== 80877103) { socket.destroy(); return; }
        socket.pause(); socket.write("S"); tlsServer.emit("connection", socket); socket.resume();
      });
    });
    await new Promise<void>((resolve, reject) => listener.once("error", reject).listen(0, "127.0.0.1", resolve));
    await new Promise<void>((resolve, reject) => s3.once("error", reject).listen(0, "127.0.0.1", resolve));
    const dbAddr = listener.address(), s3Addr = s3.address();
    assert(dbAddr && typeof dbAddr === "object" && s3Addr && typeof s3Addr === "object");
    dns.setDefaultResultOrder("ipv4first");
    Object.assign(process.env, {
      NODE_ENV: "production", NETLIFY: "true", SITE_ID: "test-local-only", URL: origin,
      NEXT_PUBLIC_SITE_URL: origin, DATABASE_URL: `postgresql://postgres:local-test@localhost:${dbAddr.port}/postgres`,
      DATABASE_CA_CERT: cert.toString("utf8"), STORAGE_DRIVER: "s3", S3_FORCE_PATH_STYLE: "true", S3_REGION: "auto",
      S3_ENDPOINT: `http://127.0.0.1:${s3Addr.port}`, S3_BUCKET: "zeus-private",
      S3_ACCESS_KEY_ID: "local-test-key", S3_SECRET_ACCESS_KEY: "local-test-secret", NETLIFY_DEV: "true",
      NETLIFY_BLOBS_CONTEXT: Buffer.from(JSON.stringify({ deployID: "test", siteID: "test", token: "test", apiURL: `http://127.0.0.1:${s3Addr.port}` })).toString("base64"),
    });
    delete process.env.DATABASE_SSL;
    const context = { account: { id: "test" }, deploy: { id: "test", context: "production", published: true }, site: { id: "test", name: "example", url: origin }, ip: "198.51.100.10", requestId: "test", waitUntil: () => {} };
    Object.defineProperty(globalThis, "Netlify", { configurable: true, value: { context } });
    process.chdir(path.dirname(handlerPath));
    const { default: handler } = await import(pathToFileURL(handlerPath).href) as { default: (request: Request, ctx: typeof context) => Promise<Response> };
    const call = (route: string, init: RequestInit = {}) => handler(new Request(`${origin}${route}`, init), context);
    const page = await call("/"); assert.equal(page.status, 200); assert.match(await page.text(), /ZEUS DIGITAL/);
    const data = { name: "Compte test", email: "test-local@example.test", password: "mot-de-passe-de-test-local", acceptTerms: true };
    const bad = await call("/api/auth/register", { method: "POST", headers: { origin: "https://malicious.example", "content-type": "application/json" }, body: JSON.stringify(data) });
    assert.equal(bad.status, 403);
    const register = await call("/api/auth/register", { method: "POST", headers: { origin, "content-type": "application/json", "x-nf-client-connection-ip": "203.0.113.40" }, body: JSON.stringify(data) });
    assert.equal(register.status, 200, await register.clone().text());
    const setCookie = register.headers.get("set-cookie"); assert(setCookie);
    assert(setCookie.includes("__Host-zeus_session=") && setCookie.includes("Secure"));
    const cookie = setCookie.split(";")[0];
    const ipKey = createHash("sha256").update(`register:${context.ip}`).digest("hex");
    assert.equal((await pg.query<{ count: number }>("SELECT count FROM zeus.rate_limits WHERE key = $1", [ipKey])).rows[0]?.count, 1);
    await pg.query("UPDATE zeus.users SET role = 'ADMIN' WHERE email = $1", [data.email]);
    const admin = await call("/admin/produits", { headers: { cookie } }); assert.equal(admin.status, 200);
    const file = new FormData(); file.set("kind", "digital"); file.set("file", new File(["contenu privé local"], "test.txt"));
    const upload = await call("/api/admin/files", { method: "POST", headers: { origin, cookie }, body: file });
    const uploadBody = await upload.json() as { file?: { key: string } };
    assert.equal(upload.status, 200, JSON.stringify(uploadBody));
    assert(uploadBody.file); assert(uploadBody.file.key.startsWith("files/"));
    assert.equal(stored.get(`/zeus-private/${uploadBody.file.key}`)?.toString(), "contenu privé local");
    const mediaForm = new FormData(); mediaForm.set("kind", "image"); mediaForm.set("file", new File([image], "test.jpg", { type: "image/jpeg" }));
    const media = await call("/api/admin/files", { method: "POST", headers: { origin, cookie }, body: mediaForm });
    const mediaBody = await media.json() as { url?: string };
    assert.equal(media.status, 200, JSON.stringify(mediaBody)); assert(mediaBody.url); assert(mediaBody.url.startsWith("/api/media/"));
    const imageResponse = await call(mediaBody.url); assert.equal(imageResponse.status, 200); assert.equal(imageResponse.headers.get("content-type"), "image/webp");
    const large = new FormData(); large.set("kind", "digital"); large.set("file", new File([new Uint8Array(4 * 1024 * 1024 + 1)], "large.bin"));
    const rejected = await call("/api/admin/files", { method: "POST", headers: { origin, cookie }, body: large });
    assert.equal(rejected.status, 400);
    process.env.STORAGE_DRIVER = "local";
    const local = new FormData(); local.set("kind", "digital"); local.set("file", new File(["refusé"], "local.txt"));
    const storageGuard = await call("/api/admin/files", { method: "POST", headers: { origin, cookie }, body: local });
    assert.equal(storageGuard.status, 400);
    assert.match(await storageGuard.text(), /stockage privé distant/i);
    console.log("✓ Adaptateur Netlify local : SSR, PostgreSQL TLS, sessions, origine, IP simulée, S3 simulé, limite de 4 Mo et refus du stockage local.");
  } finally {
    process.chdir(root);
    Reflect.deleteProperty(globalThis, "Netlify");
    for (const socket of sockets) socket.destroy();
    if (listener.listening) await new Promise<void>((resolve) => listener.close(() => resolve()));
    if (s3.listening) await new Promise<void>((resolve) => s3.close(() => resolve()));
    await pgServer.stop(); await pg.close(); await rm(dir, { recursive: true, force: true });
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
