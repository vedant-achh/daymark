# Daymark

Daymark is a Hindi-first web app in which informal workers keep a hash-chained record of their work and pay, by voice, chat or tap.
It is being built to fill in a welfare board's papers from that record, starting with Delhi's board for construction workers.

Built for Scaler x Wispr Flow's "India Runs on Voice" hackathon, Round 2.

## Quick start

```sh
git clone https://github.com/vedant-achh/daymark
cd daymark
docker compose up
```

Then open http://localhost:3000. You don't need any keys.

There's no published image, so the first start builds the app from the clone. Compose starts Postgres 17 beside it, and the app runs the migrations and seeds two demo workers when it starts.

### The ElevenLabs key

Talk and Type need `ELEVENLABS_API_KEY`.

- With `pnpm dev`, put it in `.env.local`.
- With Docker, Compose takes it from your shell or from a `.env` file next to `docker-compose.yml`. Compose doesn't read `.env.local`, and `.dockerignore` keeps `.env*` files out of the image.

```sh
echo "ELEVENLABS_API_KEY=your-key" > .env
docker compose up
```

`GET /api/status` says whether the key is set and which database is in use. The agent itself is still in progress (see below), so for now a key only stops Talk and Type from opening the "key not set" sheet.

## What works without a key

- Home opens as Ramesh, a mason in Delhi on the construction pack, under a demo banner. The banner switches to Selvi, a delivery rider in Chennai on the gig pack, who works for two platforms.
- Add by hand (हाथ से जोड़ें) takes work days, payments, advances and deductions, or platform days on the gig pack.
- Code writes each read-back card. The phone's own voice can read it aloud, and the tick saves it. You can also cross a card out or change it, and undo a save with वापस लें for 8 seconds.
- The record only grows. A database trigger refuses any update to an entry, so a fix or an undo adds new entries instead. Each entry carries the server's time, a receipt code and the hash of the entry before it. An entry saved more than 7 days after the work gets a late label (देर से लिखा).
- Home shows what each employer owes and the DayStrip of days worked. On the construction pack it counts board days against the 90 the board asks for, and on the gig pack it counts this financial year's aggregator-days.
- Talk (बात करें) and Type (लिखें) open a "key not set" sheet that points to Add by hand.
- Screens come in Hindi and English. Tamil screens show English until the Tamil strings arrive.

## Running without Docker

You need Node 26 and pnpm 11.

```sh
pnpm install
pnpm dev
```

With no `DATABASE_URL`, the app uses PGlite, an embedded Postgres, in `.data/pglite`. Set `DATABASE_URL` to use a Postgres server instead. Either way, the migrations and the seed run when the server starts.

## Tests

```sh
pnpm test       # engine and record tests, node --test, on PGlite
pnpm e2e        # Playwright browser tests; starts pnpm dev unless BASE_URL is set
```

Before the first `pnpm e2e`, run `pnpm exec playwright install chromium`. Set `TEST_DATABASE_URL` to run `pnpm test` against a Postgres server. CI also runs `pnpm typecheck` and `pnpm lint`.

CI (`.github/workflows/ci.yml`) runs all of these, then `docker compose up --wait` on clean amd64 and arm64 runners. It checks that Home shows the seeded worker and that `/api/status` reports no key.

## Stack

| Part | Pick |
|---|---|
| App | Next.js 16.4.6 (App Router, Node runtime, standalone output), React 19.3.1, TypeScript 5.9.3, Node 26, pnpm 11.11.0 |
| Look | Tailwind 4.3.5, shadcn/ui in the `base-nova` style on Base UI 1.9.0, Phosphor icons, Motion 14.14.0, Anek fonts through `next/font` |
| Data | Postgres 17 through `postgres` 4.1.1 and Drizzle ORM 0.45.4, or PGlite 0.5.16 when `DATABASE_URL` isn't set |
| Checks | `node --test`, Playwright 1.65.1 with `@axe-core/playwright` 4.14.1, GitHub Actions |
| Container | `node:26.13.1-slim` running the standalone build as `USER node`, beside `postgres:17` in Compose |

`components/ui/drawer.tsx` and `components/ui/toast.tsx` come from shadcn/ui, under its MIT licence. The rest of `app/`, `components/` and `lib/` was written for this hackathon.

## Folders

```
app/                 Home (page.tsx), the layout, the error screens
  api/cards/         prepare a card, then confirm, cross, reopen or undo it
  api/demo/          switch between the two demo workers
  api/status/        whether the ElevenLabs key is set, and which database is in use
  api/test/          a fresh worker for browser tests; answers 404 in a production build
components/          the dock, sheets, read-back card, balance card, DayStrip and ledger rows
  ui/                drawer and toast from shadcn/ui
lib/
  engine/            pure code: validation, read-backs, answer checks, money, dates, projections, hashes
  record/            the record in the database: prepare, confirm, undo, cross, reopen; the seed
  db/                Drizzle schema, and the client for Postgres or PGlite
  i18n.ts            Hindi and English strings
  packs.ts           the construction and gig packs
  session.ts         the signed cookie that says which worker this browser is
drizzle/             SQL migrations
e2e/                 Playwright tests
instrumentation.ts   runs the migrations and the seed when the server starts
docs/                the spec, research, design system and submission drafts
```

## Privacy

- The record stays in your own database: Postgres in Compose, or PGlite on disk.
- Daymark stores no audio and has no field for Aadhaar or bank numbers.
- The browser keeps only a signed cookie that names its worker.
- With no key set, Daymark calls no AI service.
- The consent notice, export and delete are in progress. Once the agent is in, the notice will name ElevenLabs, which hears the worker and runs the conversation with Claude as its model.

## In progress

Updated at submission.

- The ElevenLabs agent behind Talk and Type, in voice and in chat, with Claude as its model
- The Delhi board pack (copy sheet, page to sign, Self Declaration, age affidavit draft) and its PDFs, and the general pack for other states
- Documents, help numbers and the helpline case PDF
- Privacy: the consent notice, export and delete
- Tamil and the other languages on screen
- The live link
