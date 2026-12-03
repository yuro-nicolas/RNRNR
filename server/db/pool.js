import pg from "pg";

// One shared pool. Tests swap it for an in-memory database with setPool().
let pool = null;

function getPool() {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL isn't set (see .env.example)");
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

export function setPool(p) {
  pool = p;
}

export const query = (text, params) => getPool().query(text, params);

export async function closePool() {
  if (pool) await pool.end();
  pool = null;
}
