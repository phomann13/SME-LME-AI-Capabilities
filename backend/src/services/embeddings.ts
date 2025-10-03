import { Pool } from 'pg';
import { OpenAI } from 'openai';

const TABLE_SQL = `
CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  embedding vector(1536)
);
`;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function embedAndStore(pool: Pool, text: string, metadata: Record<string, unknown>): Promise<number> {
  await pool.query(TABLE_SQL);
  
  // Validate text length - use very conservative estimation: 1 token ≈ 2.8 characters
  // This ensures we never exceed the 8192 token limit
  const estimatedTokens = Math.ceil(text.length / 2.8);
  if (estimatedTokens > 7000) {
    throw new Error(`Text chunk too large: ${estimatedTokens} tokens (max 7000). Length: ${text.length} characters. Please reduce chunk size further.`);
  }
  
  const embedding = await createEmbedding(text);
  // Format as PostgreSQL vector: '[1,2,3]'
  const vectorString = '[' + embedding.join(',') + ']';
  const result = await pool.query(
    'INSERT INTO documents (content, metadata, embedding) VALUES ($1, $2, $3) RETURNING id',
    [text, metadata, vectorString]
  );
  return result.rows[0].id as number;
}

export async function createEmbedding(text: string): Promise<number[]> {
  const res = await openai.embeddings.create({
    input: text,
    model: 'text-embedding-3-small'
  });
  return res.data[0].embedding as unknown as number[];
}

