/** Variables réservées disponibles au build et/ou dans les fonctions Netlify. */
export function isNetlify() {
  return process.env.NETLIFY === "true" || Boolean(process.env.SITE_ID);
}
export function isEphemeralServerless() {
  return isNetlify() || process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
}
/** Sous Netlify/Vercel, les requêtes binaires passent par une limite de payload. */
export function uploadLimits() {
  return isEphemeralServerless() ? { imageMb: 4, fileMb: 4 } : { imageMb: 5, fileMb: 20 };
}
