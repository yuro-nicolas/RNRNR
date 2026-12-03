// Run a .sql file against DATABASE_URL:  npm run db:setup
import { readFileSync } from "node:fs";
import { query, closePool } from "./pool.js";

const file = process.argv[2];
if (!file) {
  console.error("usage: node --env-file=.env server/db/run.js <file.sql>");
  process.exit(1);
}

try {
  await query(readFileSync(file, "utf8"));
  console.log(`ran ${file}`);
} catch (error) {
  console.error(`failed on ${file}: ${error.message}`);
  process.exitCode = 1;
} finally {
  await closePool();
}
