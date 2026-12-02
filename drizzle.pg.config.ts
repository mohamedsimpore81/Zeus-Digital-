import { defineConfig } from "drizzle-kit";

// Génération hors ligne, le secret ne doit pas figurer dans ce fichier.
export default defineConfig({
  schema: "./src/lib/schema.pg.ts",
  out: "./drizzle-pg",
  dialect: "postgresql",
  strict: true,
  verbose: true,
});
