import { Pool } from 'pg';
import { createEmbedding } from './embeddings';

export type RetrievedContext = {
  id: number;
  content: string;
  metadata: Record<string, unknown>;
  score: number;
};

export async function getRelevantContexts(pool: Pool, query: string, k: number): Promise<RetrievedContext[]> {
  const qEmbedding = await createEmbedding(query);
  // Format as PostgreSQL vector: '[1,2,3]'
  const vectorString = '[' + qEmbedding.join(',') + ']';
  const res = await pool.query(
    `SELECT id, content, metadata, 1 - (embedding <=> $1) AS score
     FROM documents
     WHERE embedding IS NOT NULL
     ORDER BY embedding <-> $1
     LIMIT $2`,
    [vectorString, k]
  );
  return res.rows.map((r) => ({ id: r.id, content: r.content, metadata: r.metadata, score: Number(r.score) }));
}

