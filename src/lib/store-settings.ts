import { db } from "./db";
import { settings } from "./schema";
export async function getSettings() {
  const rows = await db.select().from(settings);
  return Object.fromEntries(rows.map((s) => [s.key, s.value]));
}
