/** Génère un bootstrap atomique pour un projet Supabase vierge, sans secret. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { categoryData, defaults, entries } from "./demo-catalog";

type Journal = { entries: { idx: number; tag: string; when: number }[] };
const quote = (value: string) => `'${value.replace(/'/g, "''")}'`;
const maybeNumber = (value: number | null) => value === null ? "NULL" : String(value);

export function generateBootstrap() {
  const journal = JSON.parse(readFileSync("drizzle-pg/meta/_journal.json", "utf8")) as Journal;
  if (journal.entries.length !== 1 || journal.entries[0].idx !== 0) throw new Error("Le bootstrap initial ne doit être généré que pour la première migration.");
  const entry = journal.entries[0];
  const migration = readFileSync(`drizzle-pg/${entry.tag}.sql`, "utf8");
  const hash = createHash("sha256").update(migration).digest("hex");
  const statements = migration.split("--> statement-breakpoint").map((s) => s.trim()).filter(Boolean);
  if (statements.some((statement) => statement.includes("$ZEUS_DDL$"))) throw new Error("Délimiteur SQL réservé détecté.");
  const lines = [
    "-- ZEUS DIGITAL : installation initiale, uniquement dans un projet Supabase vierge.",
    "-- Ne contient aucun secret, utilisateur, administrateur ni vrai paiement.",
    "-- Opération atomique ; refuse de modifier une base qui contient déjà le schéma.",
    "DO $ZEUS_INIT$", "BEGIN",
    "  IF to_regnamespace('zeus') IS NOT NULL OR to_regnamespace('drizzle') IS NOT NULL THEN",
    "    RAISE EXCEPTION 'Un schéma zeus ou drizzle existe déjà. Installation interrompue, aucune donnée modifiée.';",
    "  END IF;",
    ...statements.map((statement) => `  EXECUTE $ZEUS_DDL$${statement}$ZEUS_DDL$;`),
    '  CREATE SCHEMA "drizzle";',
    '  CREATE TABLE "drizzle"."__drizzle_migrations" (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint);',
    `  INSERT INTO "drizzle"."__drizzle_migrations" (hash, created_at) VALUES (${quote(hash)}, ${entry.when});`,
  ];
  for (const c of categoryData) {
    lines.push(`  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, ${quote(c.name)}, ${quote(c.slug)}, ${quote(c.description)}, ${quote(c.icon)}, ${c.sortOrder}, now(), now());`);
  }
  for (const p of entries) {
    lines.push(`  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, ${quote(p.name)}, ${quote(p.slug)}, ${quote(p.shortDescription)}, ${quote(p.description)}, ${quote(JSON.stringify(p.features))}, ${p.price}, ${maybeNumber(p.compareAtPrice)}, ${quote(p.image)}, c.id, ${p.isFeatured}, ${p.isNew}, now(), now() FROM "zeus"."categories" c WHERE c.slug = ${quote(p.category)};`);
  }
  for (const s of defaults) lines.push(`  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES (${quote(s.key)}, ${quote(s.value)}, now());`);
  lines.push('  INSERT INTO "zeus"."promotions" (id, code, description, discount_type, discount_value, created_at, updated_at) VALUES (gen_random_uuid()::text, \'BIENVENUE10\', \'10 % de bienvenue sur votre commande\', \'PERCENT\', 10, now(), now());');
  lines.push("END", "$ZEUS_INIT$;", "");
  return lines.join("\n");
}

if (process.argv[1]?.endsWith("generate-supabase-bootstrap.ts")) {
  mkdirSync("supabase", { recursive: true });
  writeFileSync("supabase/bootstrap.sql", generateBootstrap());
  console.log("supabase/bootstrap.sql généré pour une installation vierge.");
}
