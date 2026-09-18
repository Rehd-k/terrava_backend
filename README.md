# Terrava API

Location-first real estate marketplace backend (NestJS foundation).

## Prerequisites

- Node.js 22+
- Docker (recommended) for PostgreSQL/PostGIS and Redis
- Or your own Postgres (with PostGIS) and Redis instances

## Start

```bash
copy .env.example .env
docker compose up -d
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

- API: http://localhost:3000
- Health: http://localhost:3000/health
- Swagger: http://localhost:3000/docs
- WebSocket namespace: `/realtime` (JWT in `auth.token` or `Authorization`)

### Seed demo listings

```bash
npm run prisma:seed
```

Seeds approved map listings (Bel Air / Palisades area) for local discovery testing.

Update `.env` with real `JWT_SECRET` and ImageKit keys before using media uploads. Do not commit `.env`.
