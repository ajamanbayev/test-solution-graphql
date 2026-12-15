import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type SeedStatus = 'HELD' | 'COMPLETED' | 'FAILED';

export type SeedTransaction = {
  id: number;
  from: number | null;
  to: number | null;
  amount: string;
  status: SeedStatus;
  parentId: number | null;
  createdAt: Date;
};

export type SeedAccount = {
  id: number;
  userId: number;
  currency: string;
};

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function section(sql: string, table: string): string {
  const marker = `INSERT INTO "${table}"`;
  const start = sql.indexOf(marker);
  const next = sql.indexOf('\nINSERT INTO "', start + marker.length);
  return sql.slice(start, next === -1 ? undefined : next);
}

function parseTimestamp(raw: string): Date {
  const value = raw
    .replace(' ', 'T')
    .replace(/([+-])(\d{2})$/, '$1$2:00')
    .replace(/\+00:00$/, 'Z');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Bad seed timestamp ${raw}`);
  }
  return date;
}

export function loadSeed(): {
  users: Map<number, string>;
  accounts: SeedAccount[];
  transactions: SeedTransaction[];
} {
  const sql = readFileSync(
    join(root, 'prisma/migrations/20261201132417_data/migration.sql'),
    'utf8',
  );

  const users = new Map<number, string>();
  for (const match of section(sql, 'users').matchAll(
    /\((\d+),\s*'([^']+)'\)/g,
  )) {
    users.set(Number(match[1]), match[2]);
  }

  const accounts: SeedAccount[] = [];
  for (const match of section(sql, 'accounts').matchAll(
    /\((\d+),\s*(\d+),\s*'([A-Z]{3})'\)/g,
  )) {
    accounts.push({
      id: Number(match[1]),
      userId: Number(match[2]),
      currency: match[3],
    });
  }

  const transactions: SeedTransaction[] = [];
  for (const match of section(sql, 'transactions').matchAll(
    /\((\d+),\s*(\d+|NULL),\s*(\d+|NULL),\s*([0-9]+(?:\.[0-9]+)?),\s*'(HELD|COMPLETED|FAILED)',\s*(\d+|NULL),\s*'([^']+)'\)/g,
  )) {
    transactions.push({
      id: Number(match[1]),
      from: match[2] === 'NULL' ? null : Number(match[2]),
      to: match[3] === 'NULL' ? null : Number(match[3]),
      amount: match[4],
      status: match[5] as SeedStatus,
      parentId: match[6] === 'NULL' ? null : Number(match[6]),
      createdAt: parseTimestamp(match[7]),
    });
  }

  return { users, accounts, transactions };
}
