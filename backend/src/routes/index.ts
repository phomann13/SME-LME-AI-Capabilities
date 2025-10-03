import { registerIngestRoutes } from './ingest';
import { registerQaRoutes } from './qa';
import { registerBusinessRoutes } from './business';

export async function registerRoutes(app: any): Promise<void> {
  app.get('/health', async () => ({ ok: true }));
  await registerIngestRoutes(app);
  await registerQaRoutes(app);
  await registerBusinessRoutes(app);
}

