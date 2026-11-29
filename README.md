# Daymark

Daymark is a Hindi-first web app (a PWA) that lets informal workers keep a record of their work and pay by voice, chat or tap. Each entry is chained to the one before it, so a changed entry stays visible beside what replaced it. It is for workers such as a mason on a Delhi site or a delivery rider on two platforms. They need to know what an employer owes them, and they need a record they can show a welfare board or a helpline.

The conversation runs on an ElevenLabs agent with Claude as its model. Built for the Scaler x Wispr Flow "India Runs on Voice" hackathon.

## The problem

- Delhi's construction board asks for 90 days of work, but its online form records only the last employer's days, and some employers decline to confirm a short job.
- The board could supply complete records for 1.98 lakh of the 6.96 lakh workers it called registered. 7.3% of its registered workers had renewed as of 14 July 2020, against 74% nationally (CAG Report No. 2 of 2025).
- The board form is a Hindi-only scan with 12 fields and six mandatory uploads.
- About 20.1% of Bihar's migrant workers are illiterate (board tender, 23 July 2026). 48.4% of rural women own a phone, and 76.3% used one in the past three months (NSO telecom survey 2025).
- Gig workers need their own day count, because platforms report it: 90 aggregator-days in a financial year, or 120 across several.
- Dictation tools rewrite words and can drop a "not", which is a problem when the words are an amount or a yes.

The sources and the full list of 33 pain points are in `docs/research/pain-points.md`. Of the 33, 20 are covered, 11 partly and 2 are still a gap.

## What it does

- **The record by voice, chat or tap.** Talk, Type or Add by hand takes work days, platform days, payments, advances and deductions. A spoken or typed line can hold up to 8 entries.
- **Read-back and confirm.** Code writes a card from what was said. Nothing saves until the worker says yes or taps the tick. Undo stays open for 8 seconds, and a card can be crossed out or reopened.
- **Employer balances and the settlement check.** Each employer shows what is owed, paid, days, rate and how the figure was worked out. The settlement check lists the days with no payment against them and the last payment.
- **The hisaab card.** One employer's week as a document: each day with its pay, what came in and went out, and what is still owed. It can be sent to the worker's own WhatsApp.
- **The board pack and Self Declaration.** For the construction pack, a tracker counts board days against the 90, with a copy sheet, a page to sign, a Self Declaration that lists every employer with co-worker references, and an age affidavit draft. The gig pack counts aggregator-days per platform.
- **Scheme and help cards.** `check_scheme` sets out the conditions of the board, e-Shram and PM-SYM, each marked met, not met or unknown. Help asks central or state first, then lists every number, such as NALSA, India Labourline and e-Shram, with tap to call. The chat explains pasted platform terms simply, in the worker's language, and says it is not advice.
- **Documents.** Make a document, share it, remove it, and export the record. The full record and the case summary end with record details: chain head, entry count, first and last times, app version and device.
- **Restore code.** A code brings a record back to a new phone, when the server has `RESTORE_PEPPER` set.
- **Privacy, consent and deletion.** A first-run consent step, a Privacy screen with settings, an optional PIN lock with hidden amounts in Settings, and account deletion that removes everything. The board screens say the record stays in your own account and goes nowhere unless you share it.
- **Offline.** An offline banner, and hand entries made with no signal are kept on the phone (up to 50 per worker) and sent when the network returns.
- **Reminders.** A weekly calendar reminder (.ics) from Home.
- **Languages.** 23 languages. Hindi, English and Tamil are written and checked by native speakers. The rest are translations marked as unchecked. 15 languages can use the voice agent, and the other 8 (Kashmiri, Bodo, Dogri, Konkani, Maithili, Manipuri, Sanskrit, Santali) open chat. Hindi can also be shown in Roman letters from Settings, and 10 languages have full screens.

## How it works

**The agent is code.** `lib/agent/` describes the whole ElevenLabs agent, and `pnpm agent:sync` writes it to ElevenLabs. Nothing is edited in the dashboard, and the app finds the agent by name.

- **Tools.** 22 client tools run in the browser against the app: `prepare_entry`, `answer_card`, `get_balance`, `find_entries`, `count_days`, `check_scheme`, `get_help`, `make_document`, `prepare_fix`, `prepare_remove`, `open_screen` and others.
- **Procedures.** 10 procedures cover catching up on missed days, fixing a mistake, money questions, unpaid wages, settlement, the first run, the board pack, settings and privacy, a first conversation, and anything else.
- **Guardrails.** The agent never asks for Aadhaar or bank numbers. ElevenLabs guardrails for focus and prompt injection are on, and only sexual content is blocked, so a worker who describes an injury or a threat still gets a help number. ElevenLabs is set to record no voice, keep no conversations and hold no memory. Sessions are capped per device and per day.

**Figures are written by code, never by the model.** The agent reads the worker's words and fills a card's fields. Code builds the read-back text, the amounts, the balances and the day counts. Before anything saves, code checks that the agent's quote is in the worker's own words since the card opened, that every number matches the card, and that this is the one open card. A yes then waits 1.5 seconds before it saves. See `docs/adr/0001-elevenlabs-only.md`.

**The record is append-only and hash-chained.** Entries are never updated or deleted. A database trigger refuses any update. A fix, a removal and an undo are each a new entry that points at the earlier one. Each entry carries the server's time, and a hash of its canonical JSON and the previous entry's hash. The first 8 characters of the hash are the receipt code shown on cards and documents. An entry saved more than 7 days after the work gets a late label. See `docs/adr/0002-append-only-record.md`.

**Data.** Drizzle ORM with PGlite (embedded Postgres, stored in `.data/pglite`) when `DATABASE_URL` is not set, and Postgres when it is. Migrations and the seed run when the server starts.

## Run it locally

You need Node 26 and pnpm 11.

```sh
git clone https://github.com/vedant-achh/daymark
cd daymark
pnpm install
pnpm dev
```

Open http://localhost:3000. With no keys the app runs in tap-only mode. Add by hand, the record, balances, the board count and documents all work. Talk and Type open a "key not set" sheet that points to Add by hand, and Daymark calls no AI service. Home opens as one of two demo workers, Ramesh (a mason in Delhi) or Selvi (a delivery rider in Chennai).

Put your settings in `.env.local`:

| Variable | What it does |
|---|---|
| `ELEVENLABS_API_KEY` | Turns on Talk and Type. |
| `DATABASE_URL` | Uses a Postgres server instead of PGlite. |
| `RESTORE_PEPPER` | 32 random bytes, for example `openssl rand -hex 32`. Without it restore codes are off. |

`GET /api/status` reports whether the key is set and which database is in use.

**Docker.** `docker compose up` builds the app from the checkout and starts Postgres 17 beside it. Compose takes `ELEVENLABS_API_KEY` and `RESTORE_PEPPER` from your shell or a `.env` file next to `docker-compose.yml`. It does not read `.env.local`. If `RESTORE_PEPPER` is unset, Compose uses a dev placeholder, so set a real value anywhere that matters.

**The agent.** With `ELEVENLABS_API_KEY` set:

```sh
pnpm agent:sync    # writes the agent, its tools and procedures to ElevenLabs
pnpm agent:check   # compares ElevenLabs with the code and reports any difference
```

Also: `pnpm test` runs the unit tests on PGlite, `pnpm typecheck` and `pnpm lint` check the code, and `pnpm e2e` runs the browser tests.

## Deploy notes

Daymark is set up for Vercel with a Postgres `DATABASE_URL`.

- Set `ELEVENLABS_API_KEY`, `DATABASE_URL` and `RESTORE_PEPPER` in the project's environment variables, then run `pnpm agent:sync` once against your ElevenLabs account.
- Add a firewall rate-limit rule on `POST /api/restore`: 5 requests a minute per IP, with a 10-minute block. The route does no brute-force limiting itself, so this rule is the limit on guessing restore codes.
- Add a firewall rule on `POST /api/start` as well. That route creates workers. The app caps new workers at 500 a day, but the firewall stops abusive traffic before it reaches a function.

## Project layout

```
app/                 screens and API routes
  api/cards/         prepare a card, then confirm, cross, reopen or undo it
  api/agent/         agent sessions and read-backs
  api/tools/         the endpoints the agent's tools call
  api/restore/       restore code
  board/             board tracker, pack and Self Declaration
components/          the dock, sheets, read-back card, balance card, DayStrip
lib/
  agent/             the ElevenLabs agent as code: config, prompt, tools
    procedures/      one file per agent procedure
  engine/            pure code: validation, read-backs, money, dates, projections, hashes
  record/            the record in the database: prepare, confirm, undo, restore, export
  db/                Drizzle schema, and the client for Postgres or PGlite
  i18n/              strings
scripts/             agent:sync, agent:check and the agent trials
drizzle/             SQL migrations
docs/                specs, research, ADRs, design system
```

## Privacy

- ElevenLabs keeps no recording and retains nothing. The agent is set to record no voice, hold no conversations and keep no memory.
- Daymark stores no audio. It asks for no Aadhaar or bank numbers, and has no field for them.
- The record stays in your own database. The browser keeps only a signed cookie that names its worker.
- With no key set, Daymark calls no AI service.
- The consent notice names the services a copy uses, and the worker can export their record or delete the account.

## Licence

The repo has no licence file. `components/ui/drawer.tsx` and `components/ui/toast.tsx` come from shadcn/ui under its MIT licence.
