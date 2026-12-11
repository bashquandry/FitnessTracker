/**
 * Applies pending migrations to DATABASE_URL.
 *
 * Neon URLs go over HTTPS with Neon's serverless driver, so this works from a Vercel
 * build step and from environments that only allow HTTPS. Other Postgres URLs use a
 * normal connection.
 */
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { migrate as migrateNeon } from "drizzle-orm/neon-http/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { isNeon } from "./db-url";

const migrationsFolder = new URL("../migrations", import.meta.url).pathname;

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  if (isNeon(url)) {
    await migrateNeon(drizzleNeon({ client: neon(url) }), { migrationsFolder });
  } else {
    const client = postgres(url, { max: 1 });
    await migratePostgres(drizzlePostgres({ client }), { migrationsFolder });
    await client.end();
  }
  console.log("✓ migrations applied");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
