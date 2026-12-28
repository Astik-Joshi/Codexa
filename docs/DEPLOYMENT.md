# Codexa Deployment Guide

## Docker Compose (Production-Oriented)
1. Copy `.env.example` to `.env` and set strong `POSTGRES_PASSWORD`, `JWT_SECRET`, and `JWT_REFRESH_SECRET`.
2. Start all services:
   ```bash
   docker compose up -d
   ```
3. Push/apply Prisma schema:
   ```bash
   pnpm --filter @codexa/api exec prisma db push
   ```
4. Verify health endpoints:
   - API: `GET http://localhost:3001/health`
   - Execution: `GET http://localhost:3003/health`
   - Frontend: `http://localhost:3000`
