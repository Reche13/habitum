# Habitum

A calm habit tracker with streaks that forgive a missed day and a small world that grows as you check in.

## Stack

- Next.js (App Router), TypeScript and Tailwind CSS
- shadcn/ui on Base UI, Lucide, next-themes and Sonner
- Supabase Postgres and Auth
- Prisma ORM 7
- Gemini via `@google/genai` for drafting habits

## Getting started

```bash
cp .env.example .env
npm install
# Fill in .env, then create the tables:
npm run db:deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Run the tests with `npm test`.

Product rules live in [`PRODUCT.md`](./PRODUCT.md) and the design system in [`DESIGN.md`](./DESIGN.md).
