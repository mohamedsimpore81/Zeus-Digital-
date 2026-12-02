/** Teste la sérialisation S3 localement, sans contacter Supabase. */
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { s3ClientOptions } from "../src/lib/s3-client";

async function main() {
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: "test", S3_BUCKET: "zeus-private", S3_REGION: "eu-west-1", S3_FORCE_PATH_STYLE: "true",
    S3_ENDPOINT: "https://example-project.supabase.co/storage/v1/s3",
    S3_ACCESS_KEY_ID: "local-test-key", S3_SECRET_ACCESS_KEY: "local-test-secret",
  };
  const cfg = s3ClientOptions(env);
  assert.equal(cfg.forcePathStyle, true);
  assert.equal(cfg.requestChecksumCalculation, "WHEN_REQUIRED");
  assert.equal(cfg.responseChecksumValidation, "WHEN_REQUIRED");
  assert.equal(s3ClientOptions({ ...env, S3_ENDPOINT: "https://s3.example.test" }).requestChecksumCalculation, undefined);
  assert.throws(() => s3ClientOptions({ ...env, S3_ENDPOINT: "http://remote.example.test" }), /HTTPS/);
  assert.throws(() => s3ClientOptions({ ...env, S3_ENDPOINT: "https://user:password@remote.example.test" }), /sans identifiants/);
  assert.throws(() => s3ClientOptions({ NODE_ENV: "test", S3_BUCKET: env.S3_BUCKET }), /non configuré/);

  const stored = new Map<string, Buffer>();
  const requests: { method: string; path: string }[] = [];
  const client = new S3Client({ ...cfg, requestHandler: {
    async handle(req: { method: string; hostname: string; path: string; headers: Record<string, string>; body?: unknown }) {
      assert.equal(req.hostname, "example-project.supabase.co");
      assert(req.headers.authorization?.startsWith("AWS4-HMAC-SHA256 "));
      assert.equal(req.headers["x-amz-checksum-crc32"], undefined);
      requests.push({ method: req.method, path: req.path });
      if (req.method === "PUT") {
        assert(Buffer.isBuffer(req.body));
        stored.set(req.path, req.body);
        return { response: { statusCode: 200, headers: { etag: '"local"' } } };
      }
      const bytes = stored.get(req.path);
      assert(bytes);
      return { response: { statusCode: 200, headers: { "content-length": String(bytes.length) }, body: Readable.from([bytes]) } };
    },
  } });
  try {
    const key = "files/00000000-0000-4000-8000-000000000000/test.txt";
    const body = Buffer.from("contenu privé de test");
    await client.send(new PutObjectCommand({ Bucket: env.S3_BUCKET!, Key: key, Body: body, ContentType: "application/octet-stream" }));
    const result = await client.send(new GetObjectCommand({ Bucket: env.S3_BUCKET!, Key: key }));
    assert(result.Body);
    assert.deepEqual(Buffer.from(await result.Body.transformToByteArray()), body);
    assert.deepEqual(requests, [
      { method: "PUT", path: `/storage/v1/s3/zeus-private/${key}` },
      { method: "GET", path: `/storage/v1/s3/zeus-private/${key}` },
    ]);
    console.log("✓ Requêtes S3 signées, chemin Supabase et lecture/écriture simulées (aucun service distant contacté).");
  } finally { client.destroy(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
