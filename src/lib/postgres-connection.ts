import { checkServerIdentity, rootCertificates, type PeerCertificate } from "node:tls";

/** Options compatibles avec le pooler partagé Supabase et TLS vérifié. */
export function postgresConnection(url: string, env: NodeJS.ProcessEnv = process.env) {
  let parsed: URL;
  // Ne pas laisser l'URL (qui peut contenir un mot de passe) dans une erreur.
  try { parsed = new URL(url); } catch { throw new Error("DATABASE_URL PostgreSQL invalide."); }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol) || !parsed.hostname) throw new Error("DATABASE_URL PostgreSQL invalide.");
  const insecureLocal = env.DATABASE_SSL === "disable" &&
    ["localhost", "127.0.0.1", "::1", "[::1]"].includes(parsed.hostname) && env.NODE_ENV !== "production";
  if (env.DATABASE_SSL === "disable" && !insecureLocal) {
    throw new Error("TLS ne peut être désactivé que pour un test local hors production.");
  }
  // pg autorise ?host= à remplacer l'hôte de l'URI. L'enlever pour que l'hôte
  // réellement joint soit aussi celui utilisé pour la vérification du certificat
  // (et pour empêcher qu'un test local sans TLS ne cible un serveur distant).
  // Les paramètres TLS de l'URI ne doivent pas non plus affaiblir nos options.
  for (const key of ["host", "ssl", "sslmode", "sslrootcert", "sslcert", "sslkey", "sslnegotiation"]) parsed.searchParams.delete(key);
  const certificate = env.DATABASE_CA_CERT?.replace(/\\n/g, "\n").trim();
  if (certificate && (!certificate.includes("-----BEGIN CERTIFICATE-----") || !certificate.includes("-----END CERTIFICATE-----"))) {
    throw new Error("DATABASE_CA_CERT doit contenir le certificat PEM complet du fournisseur.");
  }
  // node-postgres sérialise les requêtes d'une connexion sans pipelining ;
  // Drizzle n'utilise pas de requêtes préparées nommées ici. Le pool transaction
  // Supabase peut donc rendre chaque connexion après sa transaction.
  const hostname = parsed.hostname.replace(/^\[|\]$/g, "");
  const options = {
    max: 1, pipeline: false, sslnegotiation: "postgres" as const,
    idleTimeoutMillis: 20_000, connectionTimeoutMillis: 10_000,
    ssl: insecureLocal ? false : {
      rejectUnauthorized: true,
      // Le pilote n'envoie pas de SNI pour une adresse IP : vérifier malgré
      // tout que le certificat correspond à l'hôte exact de l'URI.
      checkServerIdentity: (_server: string, cert: PeerCertificate) => checkServerIdentity(hostname, cert),
      ...(certificate ? { ca: [...rootCertificates, certificate] } : {}),
    },
  };
  return { url: parsed.toString(), options };
}
