import { hashPassword } from "./password";
import { SCHEMA } from "./schema";

type Row = Record<string, unknown>;

/** The small part of a Postgres client the app relies on. */
export interface Queryable {
  query<T = Row>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}
interface Database extends Queryable {
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
  exec(sql: string): Promise<unknown>;
}

/** Thrown when the deployment is missing an environment variable. Safe to show. */
export class ConfigError extends Error {}

/** Hosted Postgres, used whenever a connection string is set. */
async function connectPostgres(url: string): Promise<Database> {
  const { Pool } = await import("pg");
  // Each serverless instance keeps its own pool, so keep it small.
  const pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
  pool.on("error", (err) => console.error("Idle database connection failed", err));
  return {
    query: (sql, params) => pool.query(sql, params) as never,
    exec: (sql) => pool.query(sql),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn(client as never);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
  };
}

/** Embedded Postgres for local development, stored in ./.data */
async function connectEmbedded(): Promise<Database> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdir } = await import("node:fs/promises");
  await mkdir(".data", { recursive: true });
  return (await PGlite.create(".data/pg")) as unknown as Database;
}

async function open(): Promise<Database> {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NETLIFY_DB_URL ||
    process.env.NETLIFY_DATABASE_URL;
  const production = process.env.NODE_ENV === "production";

  if (!url && production) {
    throw new ConfigError("DATABASE_URL is not set. Add a Postgres connection string and redeploy.");
  }
  const db = url ? await connectPostgres(url) : await connectEmbedded();

  // The lock stops two instances that start together from racing on setup.
  await db.exec(`BEGIN; SELECT pg_advisory_xact_lock(7001); ${SCHEMA} COMMIT;`);

  const { rows } = await db.query("SELECT 1 FROM users WHERE role = 'santa'");
  if (rows.length === 0) {
    const password = process.env.SANTA_PASSWORD || (production ? "" : "northpole");
    if (!password) {
      throw new ConfigError("SANTA_PASSWORD is not set. Choose Santa's password and redeploy.");
    }
    await db.query(
      `INSERT INTO users (username, password_hash, role) VALUES ('Santa', $1, 'santa')
       ON CONFLICT DO NOTHING`,
      [await hashPassword(password)],
    );
  }
  return db;
}

// Kept on globalThis so hot reloads in development reuse the open connection.
const store = globalThis as typeof globalThis & { __santaDb?: Promise<Database> };

export function getDb(): Promise<Database> {
  store.__santaDb ??= open().catch((err) => {
    store.__santaDb = undefined; // let the next request try again
    throw err;
  });
  return store.__santaDb;
}

export async function query<T = Row>(sql: string, params?: unknown[]): Promise<T[]> {
  return (await (await getDb()).query<T>(sql, params)).rows;
}
