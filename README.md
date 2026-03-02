# PaperPilot

PaperPilot is a Research Paper RAG system with a production evaluation layer.

## Tech stack

Next.js, Express, Prisma, PostgreSQL + pgvector, BullMQ, Redis, OpenAI, pnpm workspace, Turbo.

## Monorepo structure

```text
paperpilot/
  apps/
    web/
    api/
    worker/
  packages/
    shared/
  prisma/
  docker-compose.yml
  turbo.json
  pnpm-workspace.yaml
```

## Setup

1. Copy environment template.

```bash
cp .env.example .env
```

2. Fill `.env`.

```env
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
OPENAI_EMBED_MODEL=text-embedding-3-small
DATABASE_URL=postgresql://paperpilot:paperpilot@127.0.0.1:5433/paperpilot?schema=public
REDIS_URL=redis://localhost:6379
API_PORT=4000
WEB_API_BASE_URL=http://localhost:4000
```

3. Start infrastructure.

```bash
docker compose up -d
```

4. Install dependencies and generate Prisma client.

```bash
pnpm install
pnpm db:generate
```

5. Start services.

```bash
pnpm --filter @paperpilot/api dev
pnpm --filter @paperpilot/worker dev
pnpm --filter @paperpilot/web dev
```

## URLs

Web: `http://localhost:3000`  
API: `http://localhost:4000`  
Health: `http://localhost:4000/health`

## Demo

### Chat

![Chat Demo](./demo1.jpg)

### Upload and Library

![Library Demo](./demo2.jpg)

### Evaluation

![Eval Demo](./demo3.jpg)

## API endpoints

`GET /health`  
`POST /upload`  
`GET /library`  
`POST /chat`  
`GET /eval/datasets`  
`POST /eval/datasets`  
`POST /eval/cases`  
`GET /eval/runs`  
`POST /eval/run`
