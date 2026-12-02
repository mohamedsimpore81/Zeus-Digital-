import type { S3ClientConfig } from "@aws-sdk/client-s3";

/** Configuration serveur ; les clés ne doivent jamais être envoyées au navigateur. */
export function s3ClientOptions(env: NodeJS.ProcessEnv = process.env): S3ClientConfig {
  if (!env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) throw new Error("Stockage S3 non configuré.");
  const endpoint = env.S3_ENDPOINT || undefined;
  let isSupabase = false;
  if (endpoint) {
    let parsed: URL;
    try { parsed = new URL(endpoint); } catch { throw new Error("S3_ENDPOINT doit être une URL valide."); }
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (parsed.username || parsed.password || (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && local))) {
      throw new Error("S3_ENDPOINT doit utiliser HTTPS sans identifiants intégrés (HTTP est réservé aux tests locaux).");
    }
    isSupabase = parsed.hostname.endsWith(".supabase.co");
  }
  return {
    region: env.S3_REGION || "auto", endpoint,
    forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
    // Supabase ne prend pas en charge tous les nouveaux en-têtes de checksum
    // automatiques du SDK. Conserver les défauts pour AWS.
    requestChecksumCalculation: isSupabase ? "WHEN_REQUIRED" : undefined,
    responseChecksumValidation: isSupabase ? "WHEN_REQUIRED" : undefined,
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
  };
}
