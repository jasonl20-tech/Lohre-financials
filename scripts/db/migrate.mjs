// Applies the migrations that have not run yet. Each one runs as a single transaction.
// Usage: npm run migrate
import { connect } from './connect.mjs';
import { migrations } from './migrations.mjs';

const db = connect();
await db.query('CREATE SCHEMA IF NOT EXISTS portal');
await db.query(`CREATE TABLE IF NOT EXISTS portal.schema_migrations (
  id text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
)`);
const done = new Set((await db.query('SELECT id FROM portal.schema_migrations')).map((row) => row.id));

let applied = 0;
for (const migration of migrations) {
  if (done.has(migration.id)) continue;
  await db.batch([
    ...migration.statements.map((statement) => [statement]),
    ['INSERT INTO portal.schema_migrations (id) VALUES ($1)', [migration.id]],
  ]);
  console.log(`applied ${migration.id}`);
  applied += 1;
}
console.log(applied ? `${applied} migration(s) applied` : 'nothing to apply');
