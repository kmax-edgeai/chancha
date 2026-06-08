// Minimal forward-only migration runner.
// Applies every .sql file in ./migrations in lexical order, tracking applied
// files in a `_migrations` table. Idempotent: already-applied files are skipped.
//
// Usage: DATABASE_URL=postgres://... node migrate.mjs

import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = join(__dirname, 'migrations');

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error('✗ DATABASE_URL is not set');
  process.exit(1);
}

const client = new pg.Client({ connectionString: DATABASE_URL });

async function main() {
  await client.connect();
  await client.query(`
    create table if not exists _migrations (
      name text primary key,
      applied_at timestamptz default now()
    )
  `);

  const applied = new Set(
    (await client.query('select name from _migrations')).rows.map((r) => r.name),
  );

  const files = (await readdir(MIGRATIONS_DIR))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`• skip   ${file}`);
      continue;
    }
    const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
    try {
      await client.query('begin');
      await client.query(sql);
      await client.query('insert into _migrations(name) values ($1)', [file]);
      await client.query('commit');
      console.log(`✓ apply  ${file}`);
    } catch (err) {
      await client.query('rollback');
      console.error(`✗ failed ${file}:`, err.message);
      throw err;
    }
  }
  console.log('Done.');
}

main()
  .catch(() => process.exit(1))
  .finally(() => client.end());
