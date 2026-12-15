import { spawnSync } from 'node:child_process';
import pg from 'pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const client = new pg.Client({ connectionString: databaseUrl });

for (let attempt = 1; attempt <= 30; attempt += 1) {
  try {
    await client.connect();
    break;
  } catch (error) {
    if (attempt === 30) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

let status = 0;
try {
  console.log('waiting for the migration lock');
  await client.query('SELECT pg_advisory_lock(319001)');
  console.log('applying migrations');
  const result = spawnSync(
    'node',
    ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
    { stdio: 'inherit' },
  );
  if (result.error) throw result.error;
  status = result.status ?? 1;
} finally {
  await client
    .query('SELECT pg_advisory_unlock(319001)')
    .catch(() => undefined);
  await client.end().catch(() => undefined);
}

if (status !== 0) process.exit(status);
