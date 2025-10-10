# TIA - AI-Powered Tariff & Trade Intelligence Analyst

## Quickstart

1. Create a `.env` file in project root with your key:

```
OPENAI_API_KEY=your_openai_key_here
```

2. Start all services:

```bash
docker-compose up
```

3. Open the web interface:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8080

The frontend will automatically connect to the backend when both are running.

4. Test endpoints via curl:

- Health:
```bash
curl -s http://localhost:8080/health
```

- Ingest raw text:
```bash
curl -s -X POST http://localhost:8080/ingest/text -H 'Content-Type: application/json' \
  -d '{"text":"Tariff for HS 8407 increased to 12% effective 2025-01-01","metadata":{"source":"example"}}'
```

- Ask a question:
```bash
curl -s -X POST http://localhost:8080/qa -H 'Content-Type: application/json' \
  -d '{"query":"What is the tariff for HS 8407 and when does it apply?"}' | jq
```

## Notes
- Database runs with pgvector; data is persisted in `db_data` volume.
- Respect source ToS when ingesting URLs.
