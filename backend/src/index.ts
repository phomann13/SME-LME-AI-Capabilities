import Fastify from 'fastify';
import sensible from '@fastify/sensible';
import cors from '@fastify/cors';
import formbody from '@fastify/formbody';
import dotenv from 'dotenv';

import { createDbPool, ensureExtensions } from './lib/db';
import { ensureBusinessSchema } from './services/business';
import { registerRoutes } from './routes';

dotenv.config();

const PORT = Number(process.env.PORT || 8080);

async function startServer() {
  const app = Fastify({ 
    logger: true,
    bodyLimit: 50 * 1024 * 1024 // 50MB limit for large PDF documents
  });
  await app.register(sensible);
  await app.register(cors, { 
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  });
  await app.register(formbody);

  const pool = await createDbPool();
  app.decorate('db', pool);
  await ensureExtensions(pool);
  await ensureBusinessSchema(pool);

  await registerRoutes(app);

  try {
    await app.listen({ port: PORT, host: '0.0.0.0' });
    app.log.info(`Server listening on ${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

startServer();

declare module 'fastify' {
  interface FastifyInstance {
    db: import('pg').Pool;
  }
}

