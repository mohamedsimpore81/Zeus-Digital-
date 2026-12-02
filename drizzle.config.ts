import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/schema.sqlite.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: {
    url: process.env.DATABASE_URL || "file:./zeus.db",
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  },
  strict: true,
  verbose: true,
});
