# StockWatch

StockWatch is a React dashboard backed by an Express API, PostgreSQL, Redis, and a BSE trades service.

## Requirements

- Node.js 20.6 or newer
- PostgreSQL
- Redis
- A BSE service implementing the async trade-job API below

## Local setup

1. Copy `.env.example` to `.env` and set `PGPASSWORD` and a private, random `JWT_SECRET`.
2. Create the PostgreSQL database and tables:

   ```sh
   psql -U postgres -d postgres -f database/schema.sql
   ```

3. Install backend and frontend dependencies:

   ```sh
   npm install
   npm --prefix frontend/frontend install
   ```

4. Start the backend (it also starts the BullMQ worker):

   ```sh
   node --env-file=.env server.js
   ```

5. In another terminal, start the frontend:

   ```sh
   npm --prefix frontend/frontend run dev
   ```

The Vite development server proxies `/api` requests to the backend on port 3000.

## BSE async API contract

- `GET /getTrades` returns `202` with `{ "jobId": "id", "status": "pending" }`.
- `GET /getTrades/:jobId` returns `202` with a `pending` or `processing` status while the job runs.
- On completion, it returns `200` with `{ "jobId": "id", "status": "completed", "data": { "trades": [] } }`.
- On failure, it returns a `failed` status and an error message.

Set `BSE_TRADES_URL` to the BSE service's `/getTrades` URL.
