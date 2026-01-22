# Business Letter 2.0 - Fullstack Next.js App

A SaaS platform for local B2B advertising management.

## 🚀 Quick Setup

1.  **Clone the repository**
2.  **Install dependencies**
    ```bash
    npm install
    ```
3.  **Environment Variables**
    Create a `.env` file:
    ```env
    DATABASE_URL="postgresql://user:password@localhost:5432/business_letter"
    REDIS_URL="redis://localhost:6379"
    STRIPE_SECRET_KEY="sk_test_..."
    OPENAI_API_KEY="sk_..."
    JWT_SECRET="super-secret"
    ```
4.  **Docker (Database & Redis)**
    ```bash
    docker-compose up -d
    ```
5.  **Prisma Setup**
    ```bash
    npx prisma migrate dev
    npx prisma db seed
    ```
6.  **Run Development Server**
    ```bash
    npm run dev
    ```

## 🏗 Architecture

-   **Frontend**: React 18, Tailwind CSS, Headless UI, Recharts.
-   **Backend**: Next.js API Routes (or Express), Prisma ORM.
-   **Queue**: BullMQ + Redis for email processing.
-   **Auth**: Passport JWT Strategy.
-   **AI**: OpenAI API for ad content generation.

## 📦 Key Scripts

-   `npm run dev`: Start frontend & backend in watch mode.
-   `npm run build`: Production build.
-   `npm run seed`: Populate database with initial sectors/departments.
-   `npm run test`: Run unit tests.

## 🧩 Backend (API) - Early Scaffold

The backend scaffold lives in `server/` and mirrors the v1 API contract in `docs/API_CONTRACT.md`.

```bash
cd server
npm install
npm run dev
```

### Environment variables

Create `server/.env` (see `server/.env.example`) and set the required values:

- `DATABASE_URL`
- `JWT_SECRET` (min 16 chars)
- `JWT_EXPIRES_IN` (optional, default `7d`)
- `PORT` (optional, default `4000`)
- `CORS_ORIGIN` (comma-separated origins or `*`)
- `LOG_LEVEL` (optional, default `info`)
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_SUCCESS_URL`
- `STRIPE_CANCEL_URL`

### Health checks

- `GET /health` for liveness
- `GET /readyz` for DB connectivity

### Logging

Structured logs are emitted via `pino` with a `requestId` for traceability.

### Stripe payments & webhooks

The API exposes:

- `POST /checkout/pack` and `POST /checkout/upsell` to create Stripe Checkout sessions.
- `POST /webhooks/stripe` to process payment confirmations.

### Prisma migrations & seed

```bash
cd server
npm run prisma:migrate
npm run prisma:seed
```

### Production migrations

Use the deploy command in production environments:

```bash
cd server
npm run prisma:deploy
```

## 🚦 Staging deployment (Docker)

```bash
docker compose -f docker-compose.staging.yml up --build
```

Then run migrations/seeds from the API container:

```bash
docker exec -it business-letter-api npm run prisma:migrate
docker exec -it business-letter-api npm run prisma:seed
```
