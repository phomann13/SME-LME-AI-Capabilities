import { Pool } from 'pg';

export async function createDbPool(): Promise<Pool> {
  const connectionString = process.env.DATABASE_URL || '';
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }
  const pool = new Pool({ connectionString });
  return pool;
}

export async function ensureExtensions(pool: Pool): Promise<void> {
  await pool.query('CREATE EXTENSION IF NOT EXISTS vector');
}

