import { OpenAI } from 'openai';
import type { RetrievedContext } from './retrieval.js';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function answerWithRag(query: string, contexts: RetrievedContext[]): Promise<string> {
  const system = `You are a trade and tariff regulations assistant. Use only the provided CONTEXT to answer, citing sources by their metadata when possible. If unsure, say you are unsure.`;
  const contextText = contexts
    .map((c, i) => `Source ${i + 1} (score=${c.score}):\n${c.content}\nMetadata: ${JSON.stringify(c.metadata)}`)
    .join('\n\n');
  const messages = [
    { role: 'system' as const, content: system },
    { role: 'user' as const, content: `CONTEXT:\n${contextText}\n\nQUESTION: ${query}` },
  ];
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    temperature: 0.2,
  });
  return res.choices[0]?.message?.content ?? '';
}

