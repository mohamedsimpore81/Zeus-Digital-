import { isNetlify } from "./deployment";

/** Les mutations navigateur doivent provenir du même hôte. Ne jamais accepter un Origin absent ou "null". */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;
  try {
    const parsed = new URL(origin);
    if (!["http:", "https:"].includes(parsed.protocol)) return false;
    // Netlify fournit URL à l'exécution : ne pas faire confiance à un
    // X-Forwarded-Host pouvant désigner un alias ou être fourni par un client.
    if (isNetlify()) {
      const canonical = process.env.NEXT_PUBLIC_SITE_URL || process.env.URL;
      if (!canonical) return false;
      const expected = new URL(canonical);
      return expected.protocol === "https:" && parsed.origin === expected.origin;
    }
    const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || new URL(request.url).host).split(",")[0].trim().toLowerCase();
    return parsed.host.toLowerCase() === host;
  } catch { return false; }
}
