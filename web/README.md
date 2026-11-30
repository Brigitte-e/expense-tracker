# Expense Tracker — Web

Next.js frontend for the Expense Tracker. Run all commands from this directory.
The API it consumes lives in [`../api`](../api) and runs on `http://localhost:3001`.

    pnpm install
    cp .env.example .env.local
    pnpm dev            # http://localhost:3000
    pnpm api:generate   # regenerate the Orval client (API must be running)

Routes: `/auth/register`, `/auth/login`, `/dashboard` (requires sign-in).
