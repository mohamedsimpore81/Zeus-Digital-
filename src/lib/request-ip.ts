import { isIP } from "node:net";
import { isNetlify } from "./deployment";

/** Sur Netlify, ne pas déduire l'IP d'en-têtes fournis par le navigateur. */
export function clientIpFromHeaders(headers: Pick<Headers, "get">) {
  if (isNetlify()) {
    try {
      // Contexte renseigné par la plateforme pour la requête courante (égal à
      // getContext().ip). En son absence, utiliser une limite commune plutôt
      // qu'un en-tête potentiellement falsifiable. À vérifier après déploiement.
      const runtime = globalThis as typeof globalThis & { Netlify?: { context?: { ip?: unknown } | null } };
      const ip = runtime.Netlify?.context?.ip;
      return typeof ip === "string" && isIP(ip.trim()) ? ip.trim() : "unknown";
    } catch { return "unknown"; }
  }
  // Sur les autres hôtes, un proxy de confiance doit remplacer ces en-têtes.
  return (headers.get("x-real-ip") || headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown").slice(0, 100);
}
