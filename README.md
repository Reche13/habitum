

# Habitum

A simple habit tracker with streaks and a small world that grows as you check in.

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=nextdotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat&logo=supabase&logoColor=white) ![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat&logo=prisma&logoColor=white) ![Gemini](https://img.shields.io/badge/Gemini-8E75B2?style=flat&logo=googlegemini&logoColor=white)



![The Habitum landing page](docs/screenshots/hero.jpg)

## Features

- Quick check-ins, with a smaller version for busy days
- Streaks that hold through one missed day
- Heatmaps and completion rates
- XP, goals, weekly quests and a companion that travels as you check in
- AI drafts that turn a sentence into a habit

![The World screen with a fox companion](docs/screenshots/world.jpg)

## Getting started

```bash
cp .env.example .env
npm install
# Fill in .env, then create the tables:
npm run db:deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run the tests with `npm test`.
