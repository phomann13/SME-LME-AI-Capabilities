// using any here to avoid dependency on types until install
import { z } from 'zod';
import { getRelevantContexts } from '../services/retrieval';
import { answerWithRag } from '../services/rag';

const querySchema = z.object({ query: z.string().min(1) });

export async function registerQaRoutes(app: any): Promise<void> {
  app.post('/qa', async (req: any, reply: any) => {
    const parsed = querySchema.safeParse(req.body);
    if (!parsed.success) return reply.badRequest('Invalid payload');
    const { query } = parsed.data;
    const contexts = await getRelevantContexts(app.db, query, 5);
    const answer = await answerWithRag(query, contexts);
    return { answer, contexts };
  });
}

