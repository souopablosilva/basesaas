import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { postgresPoolOptions } from "./pool";
import * as schema from "./schema";

function requireDatabaseUrl() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is required to open a database connection.");
  }
  return url;
}

type Schema = typeof schema;
type Database = ReturnType<typeof drizzle<Schema>>;

let queryClient: ReturnType<typeof postgres> | undefined;
let database: Database | undefined;

export function getDb(): Database {
  if (!database) {
    queryClient = postgres(requireDatabaseUrl(), postgresPoolOptions());
    database = drizzle(queryClient, { schema });
  }
  return database;
}

export async function closeDb() {
  if (queryClient) {
    await queryClient.end({ timeout: 5 });
    queryClient = undefined;
    database = undefined;
  }
}
