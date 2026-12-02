# Daymark

**Say your day once. Daymark keeps the record.**

Daymark is a Hindi-first web app (a PWA) where informal workers keep a hash-chained record of their work and pay, by voice, chat or tap, through an ElevenLabs agent. Sarvam is an optional second provider that reads answers aloud and hears eight more languages.

It is for a mason on a Delhi site who needs to show 90 days of work to the construction welfare board, and for a delivery rider in Chennai who needs her own day count across two platforms. Both need to know what they are owed, and both need a record that cannot be quietly changed.

Built for the Scaler x Wispr Flow "India Runs on Voice" hackathon, Round 2.

| | |
|---|---|
| Live app | https://daymark-jade-five.vercel.app |
| Demo video | [OWNER TO ADD] |
| Pitch deck (PDF) | [`docs/submission/deck/daymark-deck.pdf`](docs/submission/deck/daymark-deck.pdf) |
| Run it yourself | `docker compose up`, then open http://localhost:3000. No keys needed. |

Home opens as one of two demo workers: Ramesh (a mason in Delhi) or Selvi (a delivery rider in Chennai).

## What's new

- **Pending money, day by day.** One engine function (`lib/engine/pending.ts`) lays every payment, advance and deduction against the oldest unpaid days. Home shows what is waiting in all and the longest wait. An employer's screen lists each unpaid day as paid, part paid or unpaid with its wait, and says which days each payment covered. The Log marks each work day paid or waiting. The settlement check and the agent use the same function, so they can't disagree.
- **A Log that tells records apart.** Entries group by week with days worked, earned and received. Work has the employer's monogram, and payment, advance and deduction each have their own icon and sign. A fixed or removed entry has its amount struck through. Late, agent, fixed and removed carry an icon and a word. The date is not repeated under its header, and the Log draws 60 entries at a time with a Show earlier button.
- **Add by hand is compact.** Kind is one segmented row, employers are small chips, Today and Yesterday are one tap, and the card's words and the button are pinned at the foot. It scrolls about 60 px, down from about 1,400 px. This also fixes a CSS clash that gave every form label the agent card's large bold type.
- **Faster pages.** The Devanagari font went from 709 KB to 251 KB (only Latin needs the width axis), the Log has about 36% fewer DOM nodes, and the agent's code is prefetched only when an agent exists and not on 2G or 3G. On an emulated cheap phone (4x CPU, 1.6 Mbps) the Log's blocked time fell from 684 ms to 324 ms. These are local measurements, not production ones.
- **Eight languages are really complete.** Bengali, Marathi, Gujarati, Punjabi, Telugu, Kannada and Malayalam each lacked 100 strings and so showed English screens. They now have them (Claude's translation, unchecked), and a test fails if a full-screen language is incomplete or drops a placeholder.
- **A repeated-payment warning.** A payment, advance or deduction that matches one already in the record (same employer, day, kind and amount), or one earlier on the same card, now carries a plain note on the card and in the read-back. It is only a warning, since two real payments can match. Hindi, English and Tamil have the words; other languages read the read-back line in English until translated.
- **Tests repaired.** Seven failing unit tests were fixed (stale fixtures and one wording rule); the suite is 350 of 350.

Not built yet: a "didn't work" day kind, photo fingerprints in the chain, employer disputes by date, an enforced CSP and web-vitals measurement. Full browser (e2e) runs still have about 25 older failures that predate this work.

## Contents

1. [The problem](#the-problem)
2. [How it works](#how-it-works)
3. [Features](#features)
4. [Honest coverage](#honest-coverage)
5. [Run it yourself](#run-it-yourself)
6. [Architecture and stack](#architecture-and-stack)
7. [Engineering](#engineering)
8. [Security](#security)
9. [Privacy](#privacy)
10. [Repo map and docs](#repo-map-and-docs)

## The problem

A construction worker in Delhi joins the welfare board by showing 90 days of work in the last 12 months. The board's online form has room for one employer, and some contractors decline to confirm a short job. The worker's own account of the days is the one thing nobody keeps.

- 5.73 crore workers are registered with construction welfare boards (PIB, 14 Jan 2025).
- Delhi's board could produce complete records for 1.98 lakh of the 6.96 lakh workers it called registered. 7.3% of its registered workers had renewed as of 14 July 2020, against 74% nationally (CAG Report No. 2 of 2025).
- The board form is a Hindi-only scan with 12 fields and six mandatory uploads.
- About 20.1% of Bihar's migrant workers are illiterate (Bihar construction board tender, 23 July 2026). 48.4% of rural women own a phone, and 76.3% used one in the past three months (NSO telecom survey 2025).
- Gig workers need a day count of their own, because platforms report it: 90 aggregator-days in a financial year, or 120 across several.
- Dictation tools rewrite words and can drop a "not". That matters when the words are an amount or a yes.

The full map of 33 pain points, with a source for each row, is in [`docs/research/pain-points.md`](docs/research/pain-points.md).

## How it works

**Voice, chat and tap are equals.** Talk, Type and Add by hand all lead to the same entry card. One ElevenLabs agent, with Claude as its model, runs both voice and chat. Hand entry works with no keys at all.

1. **Say it.** The worker says the week in Hinglish and corrects themselves ("700, no, 800"). In voice, the card fills in as they speak.
2. **Hear it back.** The agent reads the worker's words and fills the card's fields. Code writes the read-back text, and the agent says it word for word. It ends with "लिख दूँ?" (shall I write it?).
3. **Say yes.** A spoken yes, a typed yes or a tap on the tick all work. Before anything saves, code checks that the agent's quote is in the worker's own words since the card opened, that every number matches the card, and that this is the one open card. A yes then waits 1.5 seconds.
4. **Saved.** Undo stays open for 8 seconds. Undo adds entries and edits nothing.

**Money is never worked out by a model.** Every amount, date, balance, day count and minimum wage gap is written by code. A translation slip or a misheard word cannot change a number. See [`docs/adr/0001-elevenlabs-only.md`](docs/adr/0001-elevenlabs-only.md) and the [Engineering](#engineering) section.

**The record is append-only and hash-chained.** Entries are never updated or deleted, and a database trigger refuses any update. A fix, a removal and an Undo are each a new entry that points at the earlier one, so a changed entry stays visible beside its replacement. Each entry carries the server's time and a hash of its canonical JSON plus the previous entry's hash. The first 8 characters of the hash are the receipt code printed on cards and documents. An entry saved more than 7 days after the work gets a late label. See [`docs/adr/0002-append-only-record.md`](docs/adr/0002-append-only-record.md).

**The agent is code.** `lib/agent/` describes the whole ElevenLabs agent: 27 client tools that run in the browser against the app, 13 procedures (catch-up, fix a mistake, money questions, unpaid wages, settlement, first run, board pack, send the hisaab, board days, check the record, settings and privacy, first conversation, anything else) and 14 language presets beside Hindi. Its voice is Anu, a warm natural Hindi voice, on `eleven_v4_turbo`. `pnpm agent:sync` writes it to ElevenLabs, and nothing is edited in the dashboard.

## Features

Everything below is built and live in the app today. Each item was checked against the code.

### Record by voice, chat or tap

- **A 3D voice orb.** Talk opens a three.js orb that listens. The card fills in live as the worker speaks, and a shimmer marks the fields still to come. If WebGL is not available, the orb draws nothing and the screen says so.
- **Try-saying chips.** Under the mic, "try saying this" lines show the worker what a good sentence sounds like. Tapping one sends it.
- **Chat with answer cards.** Chat opens after a plain notice that it is an AI. Answers about balances, days, entries, schemes and help arrive as cards written by code, each with tappable receipt codes for the entries behind its numbers.
- **Up to 8 entries in one line.** Work days, platform days, payments, advances and deductions can go in one spoken or typed sentence.
- **Cross out and reopen.** A saved card can be crossed out or reopened. Both add entries.

### Pay and balances

- **Balance for each employer.** Days, rate, last payment and a "how this was worked out" breakdown. बाकी means money owed, and nothing else. A speaker button reads the balance aloud.
- **Settlement check.** When the worker says "हिसाब पूरा" but the record still shows money owed, Daymark first asks about a payment they forgot to log. Then it states the gap and the days behind it.
- **The hisaab card.** One employer's week as a document: each day with its pay, what came in and went out, and what is still owed. It goes to the worker's own WhatsApp through the phone's share sheet.
- **The employer confirms by a private link.** The hisaab text ends with a link of the form `/h/<long random token>`. The employer sees the week's account with no app and no sign-in, and taps "सही है" (right) or "कुछ गलत है" (something wrong), with a short note if wrong. The answer is kept once, cannot be changed, and shows on the worker's employer screen with its date. The page is kept out of search results.
- **Pay-is-stuck sheet.** When an employer owes money, a sheet writes a polite reminder from the record for WhatsApp or to copy, makes a one-page summary to print, names free help numbers and, for a Delhi construction worker, shows the minimum wage gap. Daymark sends nothing by itself. The worker taps send.
- **Verify page** (`/verify`). The server works out the worker's chain again, entry by entry, and says how many entries there are and that the chain has not broken, or the first entry where it did. A short code from the head hash reads aloud in groups of four.

### Board pack and gig tracking

- **Board count.** Home shows a plain count against the board's 90, such as "बोर्ड: 84 / 90 दिन". There is no pass mark and no tick.
- **Board pack for Delhi.** A copy sheet with every field of the online form in the portal's order, tagged by source. A "who will sign" page for an employer, a union or the labour officer. An age affidavit draft. Every page carries an "as of" line, and the pack lists what to bring and where to go.
- **Self Declaration of Employment.** For when no one will sign. It lists every employer with phone, sites, dates and the days logged late, plus co-worker references each employer can carry and the yes answers from co-worker links, in a column of their own. The worker checks it and says "मैंने जाँच लिया" before it is made.
- **Gig platform tracking.** A day count for each platform against 90 days, and against 120 across several, for the current and last financial year. A deduction kind on entries records platform deductions. The chat explains pasted platform terms in plain words in the worker's language, and says it is not advice.
- Daymark prepares the papers. The worker submits under their own login, at home or at a CSC. Daymark files nothing, moves no money and gives no advice on claims.

### Scheme and help cards

- **Scheme card.** `check_scheme` states each official condition of the board, e-Shram and PM-SYM as a count against its threshold, marked met, not met or unknown. It never says whether the worker qualifies, and it ends by pointing to the CSC, the board or 14434.
- **Help card.** Central or state first, then every number with tap to call: NALSA 15100, India Labourline, e-Shram 14434, Tele-MANAS 14416, SAMADHAN and state lines for Delhi, Karnataka and Rajasthan. The agent never refuses a worker who describes an injury or a threat.
- **Documents.** The full record, the case summary for one employer (with the minimum wage check and, on the phone, a photo page) and the hisaab are each frozen when made and carry the receipt code of the record's last entry. Each record document ends with record details: chain head, entry count, first and last times, app version and device. Share, remove and CSV export are built in.

### Phone, privacy and offline

- **Restore code.** A 16-digit code, shown once, brings a record back on a new phone. It works when the server has `RESTORE_PEPPER` set.
- **PIN lock and hidden amounts.** Optional, in Settings, for a shared phone.
- **Consent and deletion.** A first-run consent step, a Privacy screen, consent that turns off at once by tap or by words, and account deletion that starts a 7 day wait (shown as a banner, and it can be stopped) and then removes everything.
- **Offline.** A banner reads "इंटरनेट नहीं है". Hand entries made with no signal wait on the phone, up to 50 per worker, marked "फ़ोन पर रखा है", and send when the network returns. Each carries a key, so a resend never makes a second card. The record, balances, board count and documents still open.
- **Weekly reminder.** A calendar reminder (.ics) from Home.

### 23 languages

English and all 22 scheduled languages. Hindi, English and Tamil are written and checked by native speakers. The other 20 are Claude's translations from one glossary and are marked unchecked until a native speaker reads them.

- 15 languages can use the voice agent. Eight (Kashmiri, Bodo, Dogri, Konkani, Maithili, Manipuri, Sanskrit, Santali) open chat instead, where they can type or, with a Sarvam key, speak into the Sarvam mic.
- Ten languages have full screens (checked by a test): Hindi, English, Tamil, Bengali, Marathi, Gujarati, Punjabi, Telugu, Kannada and Malayalam.
- Hindi can also be shown in Roman letters from Settings.
- Amounts, dates and counts come from code. The agent reads a yes in any of the 23 languages, and the tick works in all of them.

### Also built

A voice-led first run of 13 steps that ends in a guided first entry, an About page, Settings (language, text size, read aloud, kind of work, state and city, board profile), and a service status line.

### Read aloud, in the worker's language

**Problem:** a worker who reads little cannot use a screen of numbers. Every card and answer has a speaker button.

- **Speaker buttons.** Answer cards, read-back cards and balance cards each carry one. A balance card reads a line that code built from the same numbers it shows. The board line on Home is a plain count and has no speaker of its own.
- **A chain of voices.** `/api/speak` tries providers in order and the phone's own voice is always the last step. Hindi and English go to ElevenLabs first, in the agent's own voice (Anu, on `eleven_v4_turbo`), with Sarvam Bulbul v4 Flash as the fallback. Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil, Telugu, Malayalam and Odia go to Sarvam first, then ElevenLabs. Nepali, Assamese, Urdu and Sindhi go to ElevenLabs only. The other languages use the phone's voice.
- **Limits.** Each card is at most 600 characters. Speech has daily caps (details in [Engineering](#engineering)), the page waits 4 seconds for a remote voice before it falls back, and a repeated card is served from a small cache on the server instance.
- **Restore codes never leave the phone.** A restore code is read only by the phone's own voice and is never sent to any provider.

### Speak to write, in eight more languages

**Problem:** the voice agent cannot hear Kashmiri, Bodo, Dogri, Konkani, Maithili, Manipuri, Sanskrit or Santali. These workers used to be limited to typing.

- **A Sarvam mic in chat.** With a Sarvam key set, the chat box shows a mic for those eight languages (`ks`, `brx`, `doi`, `kok`, `mai`, `mni`, `sa`, `sat`). The worker records up to 30 seconds. `/api/transcribe` sends the audio to Saaras v4 and the text lands in the box.
- **The worker checks it, then sends.** The words are never sent on their own. The worker reads them, fixes them if needed and taps send. From there it is the same agent and the same card as typed text.
- **Caps.** Listening is counted in seconds, per device and across the app, each day (see [Engineering](#engineering)). Past a cap the mic says so and typing still works.

### Minimum wage check for Delhi construction

**Problem:** a mason cannot tell whether his day rate is below the notified minimum.

- **The official numbers.** From the Delhi Labour Department's order of 15 April 2025, in force from 1 April 2025: ₹710 a day unskilled, ₹784 semi-skilled, ₹862 skilled. The order and the department's page are linked from the check. The code is `lib/engine/min-wage.ts`.
- **What it shows.** The worker's latest day rate for one employer against the minimum for their level of work, the gap per day, and the total the pay fell short since 1 April 2025 (a half day is measured against half the minimum). Code works out every figure.
- **Asks once.** The first time the check would show, it asks the worker's level of work. The answer is saved as a setting.
- **Where it appears.** The employer screen, the pay-is-stuck sheet and the case summary.
- **It says when it may be old.** Seven months after an order starts, the check adds a note that a newer order may have come out and names the department to ask.
- **Delhi only.** A state with no order read from an official page shows nothing.

### Co-worker vouch

**Problem:** a contractor will not sign, and the board may check with someone other than the worker.

- **A private link for one co-worker.** The worker picks an employer, a date range and a co-worker's name. Daymark freezes the worker's own work days in that range and makes a link `/v/<token>` with a long random token. The text goes out through the phone's share sheet.
- **No account for the co-worker.** The page lists the days and asks yes or no. The co-worker gives a name and, if they want, the last four digits of a phone. The page refuses a long run of digits in the name, so an Aadhaar-like number cannot go in. It is kept out of search results and sends no referrer.
- **First answer wins.** Migration `0006` makes the answer table append-only with a trigger. A second answer gets a 409 and the answer that stands.
- **Where a yes goes.** A yes prints in the co-worker column of the Self Declaration, with the name, the count of days and the date. A no is shown to the worker and is not printed.

### Entry photos

**Problem:** a claim often needs photos of the register or the site.

- **Up to 3 photos on each entry.** The worker adds them from the entry sheet, and a badge on each Log row shows how many it has. A fix keeps its photos.
- **On the phone only.** Photos live in the browser's IndexedDB. They are never uploaded, never in the database and never in the hash chain, so adding or deleting one changes no entry and no receipt code.
- **Downscaled.** Each is redrawn as a JPEG with a long side of at most 1280 pixels at quality 0.7. A private window or a full disk gives a calm message, not a crash.
- **They print.** The case summary adds a photo page for that employer from the photos on this phone. A copy shared as text has none.

### The agent grows to 27 tools and 13 procedures

- **New tools:** `make_hisaab`, `open_pay_stuck`, `ask_vouch`, `check_min_wage` and `verify_record`. A worker can ask for the weekly hisaab, the pay-is-stuck sheet, a co-worker link, the minimum wage check or the chain check by voice or chat. Each is a client tool that opens the same screen a tap would.
- **New procedures:** `send_hisaab`, `board_days` and `check_record`, plus an extended `unpaid_wages`.
- **A new voice.** The agent speaks as Anu, a warm natural Hindi voice.

## Honest coverage

We audited 33 pain points for two workers, a mason in Delhi and a rider in Chennai, and rechecked each covered row against the live app on 29 Nov 2026. The new minimum wage row was checked against the code. This matches slide 3 of the deck.

**21 covered, 11 partly, 1 gap.** The counts are the audit table in [`docs/research/pain-points.md`](docs/research/pain-points.md).

| Status | Count | What it means |
|---|---|---|
| Covered | 21 | A built feature handles it end to end |
| Partly | 11 | Built, with a named remainder |
| Gap | 1 | Only a later step addresses it |

The one gap:

- **A feature phone (point 15).** Only a phone line would reach it, and that comes later.

Point 30, checking pay against the notified minimum, moved from gap to covered when the Delhi check shipped. It uses an order read on the Delhi Labour Department's own site, and it says when that order may be out of date.

The 11 partly covered:

- 3: a contractor will not sign. There is a sign page, the Self Declaration and co-worker links, but no second voice from the contractor.
- 5 and 20: unions and middlemen. The pack fills the union's page and names none.
- 9: a claim wants photos. Photos stay on the phone and print in the case summary, but they sit outside the hash chain.
- 13: eight languages the agent cannot hear. Those workers type, or speak into the Sarvam mic when the server has a key.
- 21, 23 and 24: the visit in person, renewal, and which schemes to check.
- 26, 28 and 33: gig deductions, the worker's own voice kept with an entry, and a first smartphone.

The row-by-row table is in [`docs/research/pain-points.md`](docs/research/pain-points.md) and on slides 6 and 7 of the deck.

## Run it yourself

### With Docker

```sh
git clone https://github.com/vedant-achh/daymark
cd daymark
docker compose up
```

Open http://localhost:3000. Compose builds the app from the checkout (there is no published image) and starts Postgres 17 beside it. Migrations and the demo seed run when the server starts.

**What works with no ElevenLabs key:** Add by hand, the record, balances, the employer hisaab link, pay-is-stuck, Verify, the board count and pack, the Self Declaration, co-worker links, the minimum wage check, entry photos, scheme and help cards, documents, offline, PIN lock and all 23 languages. Reading aloud falls back to the phone's own voice. Talk and Type open a "key not set" sheet that points to Add by hand, and Daymark calls no AI service. `GET /api/status` reports whether each key is set and which database is in use.

**What needs a key:** the voice and chat agent needs `ELEVENLABS_API_KEY`. `SARVAM_API_KEY` is optional. Without it the app reads cards with ElevenLabs and then the browser voice, and the Sarvam mic for the eight chat-only languages is hidden. Without either key, reading aloud uses the phone's voice.

Compose reads `ELEVENLABS_API_KEY` and `RESTORE_PEPPER` from your shell or from a `.env` file next to `docker-compose.yml`. It does not read `.env.local`. If `RESTORE_PEPPER` is unset, Compose uses a public dev placeholder, so set a real value anywhere that matters. The app is bound to 127.0.0.1.

### Environment variables

From `.env.example`:

| Variable | What it does |
|---|---|
| `ELEVENLABS_API_KEY` | Turns on Talk and Type, and the agent's voice for reading aloud. |
| `SARVAM_API_KEY` | Optional. Sarvam Bulbul reads cards aloud in nine languages first, and Saaras gives the Sarvam mic for eight chat-only languages. |
| `DATABASE_URL` | Uses a Postgres server instead of PGlite. Compose sets it for you. |
| `RESTORE_PEPPER` | 32 random bytes, for example `openssl rand -hex 32`. Without it, restore codes are off. |

### Local development

You need Node 26 and pnpm 11. With no `DATABASE_URL`, Daymark uses PGlite, an embedded Postgres stored in `.data/pglite`.

```sh
pnpm install
pnpm dev
```

Put settings in `.env.local`. To turn the agent on:

```sh
pnpm agent:sync    # writes the agent, its tools and procedures to ElevenLabs
pnpm agent:check   # compares ElevenLabs with the code and reports any difference
```

Other scripts: `pnpm test` (unit tests on PGlite), `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm e2e` (Playwright), `pnpm agent:trial` and `pnpm agent:test`.

CI runs typecheck, lint and build on every push, then runs `docker compose up --wait` on x86 and ARM, checks the first-run page, the status route and a closed test route, and runs `scripts/smoke.mjs` (see [Engineering](#engineering)).

## Architecture and stack

- **App:** Next.js 16, React 19, TypeScript, Tailwind 4. A PWA with a hand-written service worker (network first, stored copy after 4 seconds). Phosphor icons. A three.js orb for voice.
- **Data:** Drizzle ORM. Postgres (Neon in production) when `DATABASE_URL` is set, PGlite when it is not. One database layer for both.
- **AI:** ElevenLabs runs the agent, with one key. One agent with Claude as its model serves voice and chat (Claude Haiku 5.5 answers, Claude Sonnet 5.5 is the backup). Sarvam is a second, optional provider with its own key, used for two jobs the agent cannot do: reading cards aloud in nine languages first, and hearing eight languages in chat. The app runs without its key. See ADR 0001 for why the agent is ElevenLabs alone.
- **Hosting:** Vercel, with functions in Singapore (`sin1`, set in `vercel.json`) near the Neon database. Pages answer in 230 to 390 ms from India.
- **Scale:** one engine, with each state and each kind of work as a pack of data. Construction and gig packs work end to end. Exact board packs for other states come next, starting with Bihar, Maharashtra and Karnataka. At the usage we assume, one active worker costs about ₹284 a month in ElevenLabs and Anthropic fees, hosting not counted (prices checked 27 Nov 2026).

### Architecture diagram

```mermaid
flowchart LR
  W[Worker's phone: PWA, 23 languages] -->|talk, type, tap| A[ElevenLabs agent, Claude inside]
  A -->|client tools, 27| T[Browser runs the tool]
  T -->|one server route each| S[Next.js routes on Vercel, Singapore]
  S -->|checks quote and numbers, writes the card| C[Card for the worker to confirm]
  C -->|yes or tick| H[(Postgres: append-only, hash-chained entries)]
  W -->|read aloud| SP["/api/speak"]
  SP --> E[ElevenLabs voice, Anu]
  SP --> SV[Sarvam Bulbul]
  SP --> BV[Browser voice, last step]
  W -->|Sarvam mic, 8 languages| TR["/api/transcribe"] --> SR[Sarvam Saaras] --> W
  W -.->|photos, outbox| IDB[(IndexedDB on the phone)]
  H --> V["/verify: chain checked again on the server"]
  H --> HL["/h/token: employer's private page"]
  H --> VL["/v/token: co-worker's private page"]
```

## Engineering

### The trust model

The agent listens and talks. Code decides what is saved.

- **The model never writes a number.** Every amount, date, balance, day count and minimum wage gap comes from code in `lib/engine/` (pure functions, no model calls). Read-back text is written by code, and the agent says it word for word. No client tool calls a model.
- **Code checks the agent's report.** When the worker answers a card, the agent reports a verdict, the worker's exact quote and the numbers they said. Before saving, code checks that the quote is in the worker's own words since the card opened, that every number matches the card, and that this is the one open card.
- **No yes, no save.** A spoken yes, a typed yes or a tap on the tick all work, and then a yes waits 1.5 seconds. Undo stays open for 8 seconds.
- **Money questions go to code.** Balances, the settlement check, the hisaab and the minimum wage check are projections over the record, so the same record always gives the same answer.

### The hash chain and the triggers

- **Append-only.** `drizzle/0001_entries_append_only.sql` adds a trigger that raises an error on any `UPDATE` of `entries`. A fix, a removal and an Undo are new entries that point at the earlier one.
- **Hash chain.** Each entry stores the server's time and a hash of its canonical JSON plus the previous entry's hash. The first 8 characters are the receipt code printed on cards and documents. `/verify` works the chain out again on the server, entry by entry.
- **Co-worker answers.** `drizzle/0006_ordinary_lake.sql` adds `vouch_links` and `vouch_answers` with their own append-only trigger on `vouch_answers`. The answer's primary key is its token, so a second insert changes nothing and the first answer stands. Constraints check the token's shape, a name of 1 to 60 characters, a verdict of yes or no, a phone of exactly four digits and between 1 and 124 days.
- **Hisaab answers.** `drizzle/0005_nebulous_pride.sql` adds the same kind of trigger on `hisaab_answers`, so the employer's answer is kept once, with its date. Three triggers in all: `entries`, `hisaab_answers` and `vouch_answers`.
- **Consent** is stored with the hash of the notice shown, and a change made on an old notice is refused.
- **Outside the chain on purpose.** Photos, which stay on the phone. A document is frozen when made and carries the receipt code of the record's last entry at that moment.

### Providers, the voice chain and the caps

| Job | Route | Order |
|---|---|---|
| Agent (voice and chat) | ElevenLabs agent session | ElevenLabs only, Claude Haiku 5.5, Claude Sonnet 5.5 as backup |
| Read aloud: Hindi, English | `/api/speak` | ElevenLabs (Anu, `eleven_v4_turbo`), then Sarvam Bulbul v4 Flash, then the browser voice |
| Read aloud: Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil, Telugu, Malayalam, Odia | `/api/speak` | Sarvam Bulbul v4 Flash, then ElevenLabs, then the browser voice |
| Read aloud: Nepali, Assamese, Urdu, Sindhi | `/api/speak` | ElevenLabs, then the browser voice |
| Read aloud: every other language | the phone | the browser voice |
| Hear Kashmiri, Bodo, Dogri, Konkani, Maithili, Manipuri, Sanskrit, Santali | `/api/transcribe` | Sarvam Saaras v4, up to 30 seconds, into the text box |

- **Timeouts.** Sarvam gets 3 seconds to answer before ElevenLabs is tried, ElevenLabs gets 10, and the page waits 4 seconds for any remote voice before it uses the phone's voice. A failure or a spent cap holds the server voice off for a while, so the page does not retry in a loop.
- **Daily caps, counted since midnight IST under one advisory lock.** Reading aloud: 10,000 characters per device, 20,000 across the app for ElevenLabs, and 20,000 across the app for Sarvam, counted separately. Listening: 300 seconds per device and 1,800 across the app. A recording is at most 30 seconds and 1 MB, and reading stops once it passes the limit. Agent sessions: 60 per device and 200 across the app a day, 4 at once, 15 minutes each. New workers: 500 a day.
- **A cache.** Audio already made is kept on the instance in a least-recently-used map of 64 clips, keyed by a hash of provider, voice, language and words. It is per instance, never shared, and gone on a cold start.
- **Consent.** Reading aloud and the Sarvam mic work only for the shared demo or a worker whose Talk and type consent is on.
- **Nothing kept.** Neither route stores audio or text. Neither key reaches the browser. Errors log a status number only.
- **Restore codes** are read by the phone's own voice and are never sent to a provider.

### Privacy: what goes where

| Data | Goes to | Stays on |
|---|---|---|
| Entries, balances, documents, co-worker and employer answers | Daymark's database | |
| Voice and chat words | ElevenLabs (the agent, with Claude) | no recording, retention zero days, no memory |
| A card's words, when read aloud | ElevenLabs, or Sarvam for its languages | not stored by either route; never a restore code |
| A Sarvam mic recording | Sarvam, not kept | the words land in the box and the worker sends them |
| Photos | nowhere | the phone's IndexedDB |
| Hand entries made offline | the server, when the network returns | the phone until then |
| The hisaab, a document, a vouch link | only where the worker shares them | |

Aadhaar and bank numbers have no field, and the vouch page refuses a long run of digits in a name.

### The agent as code

`lib/agent/` is the whole agent: the prompt, 27 client tools (`tools.ts`), 13 procedures (`procedures/`), the guardrails and the 14 language presets beside Hindi. `pnpm agent:sync` writes it to ElevenLabs and `pnpm agent:check` reports any difference. Nothing is edited in the dashboard. The agent keeps no voice recording and has memory off. Four procedures start with every session (first conversation, money questions, settlement, board pack), because ElevenLabs keeps only the five most recently started procedures.

### CI

- On every push: typecheck, lint and build on Node 26 with pnpm.
- Then `docker compose up --wait` builds the app from the checkout, on x86 and on ARM, and the job checks that a new visitor is sent to `/start`, that `/start` loads, that `/api/status` says no key is set, and that `POST /api/test/worker` answers 404.
- Then `scripts/smoke.mjs` runs 6 steps against the running containers, with plain Node and no dependencies: a new worker goes through the first run with consent on, saves a work day, `/verify` reports one entry with the chain unbroken, the hisaab is made and its `/h/` link taken from the share text, the employer opens it with no cookies and answers once (200, then 409 for a second answer with the first kept), and the worker's employer page shows the hisaab as confirmed.
- Third-party actions are pinned to commit hashes.

### The firewall, the database and the region

- **Firewall.** Two Vercel firewall rules stop abusive traffic before a function runs: starting a record, restoring one and unlocking the PIN are limited to 5 requests a minute per IP, and API writes to 120 a minute per IP. A request the firewall blocks is not billed, and one refused inside the app has already used a function. The rules live in the Vercel project, not in the repo.
- **Cold start.** Two instances starting together can race the same migration. The loser waits 1.5 seconds and rethrows only if the database is still behind. A one-query check skips the migrator when nothing is new.
- **Region.** Functions run in Singapore (`sin1` in `vercel.json`), next to the Neon database.

### Cost

- One active worker costs about ₹284 a month in ElevenLabs and Anthropic fees at the usage we assume, about ₹5 for a spoken entry (prices checked 27 Nov 2026). Hosting is not counted, and neither is Sarvam.
- The Sarvam caps above are set with its small free tier in mind (the comments in `lib/agent/config.ts` say so), and past a cap the app falls back to ElevenLabs or typing.
- A repeated card is served from the cache, and hand entry, the record, balances and documents call no paid service.

## Security

- **Same-origin writes.** Every route that changes state checks `sameOrigin` and answers 403 to a cross-site request.
- **Signed cards.** Setting and profile cards are HMAC-SHA-256 signed tokens that expire after 15 minutes. A confirm checks the card against what the worker saw.
- **Worker cookie.** An HMAC signature, httpOnly, Secure in production, SameSite Lax. A restore raises the worker's session epoch, so cookies signed before it stop working.
- **Restore codes.** Only an HMAC-SHA-256 of the code is stored, keyed by a server pepper kept outside the database. A code is single use and swapped in one statement, so two racing requests cannot both win.
- **No key in the browser.** The ElevenLabs key is read only by server routes. The browser gets a short-lived signed URL for one conversation.
- **Headers.** HSTS on HTTPS, `Permissions-Policy: microphone=(self)`, and a Content-Security-Policy. The policy on pages (`connect-src 'self'; media-src 'self' blob:`) is in Report-Only mode for now. The service worker runs under an enforced `default-src 'self'; script-src 'self'`.
- **Firewall.** Vercel firewall rules stop abusive traffic before it reaches a function. Starting a record, restoring one and unlocking the PIN are limited to 5 requests a minute per IP, which slows anyone guessing restore codes. All API writes are limited to 120 a minute per IP. The app also caps new workers at 500 a day. The firewall rules live in the Vercel project, not in the repo.
- **Private links.** The `/h/` and `/v/` pages need no session, are kept out of search results, and write only the one answer their token allows. A restore code is never sent to a speech provider.
- **Demo records are read only.** The shared demo refuses every write and never gets a restore code. A visitor's own copy is a separate record.
- **Test route closed.** `POST /api/test/worker` answers 404 in production, and CI checks it.

## Privacy

What leaves the phone:

- The worker's entries, sent to Daymark's own database. The browser keeps only a signed cookie that names its worker.
- In voice and chat, the worker's words go to ElevenLabs, which runs the agent with Claude. The consent notice names the service.
- When a card is read aloud, its words go to ElevenLabs, or to Sarvam for the languages it speaks first. Restore codes never do.
- When the worker uses the Sarvam mic, the recording goes to Sarvam to be turned into text. It is not kept, and the worker reads the text before sending it.
- Nothing else goes to anyone unless the worker shares it. The hisaab, a document or a case summary leaves only through the phone's share sheet, or through the private `/h/` link the worker chose to send.

What stays on the phone:

- Hand entries made with no signal, until the network returns.
- Entry photos, up to 3 on each entry, in the browser's IndexedDB. They are never uploaded.

What is never kept:

- Daymark stores no audio. ElevenLabs is set to record no voice, keep no conversations (retention zero days) and hold no memory.
- Daymark asks for no Aadhaar or bank numbers and has no field for them. If a worker offers one, the agent says it is not needed.
- With no key set, Daymark calls no AI or speech service.
- A co-worker's answer holds a name and, if given, four digits of a phone. The page refuses a long run of digits in the name.

The worker can export their record or delete the account at any time.

## Repo map and docs

```
app/                 screens and API routes
  api/cards/         prepare a card, then confirm, cross, reopen or undo it
  api/agent/         agent sessions and read-backs
  api/tools/         the endpoints the agent's tools call
  api/hisaab/        the weekly hisaab and the employer's reply
  api/restore/       restore code
  api/speak/         read-aloud chain: ElevenLabs, Sarvam, then the phone
  api/transcribe/    Sarvam mic for the eight chat-only languages
  api/vouch/         co-worker link and its answer
  h/[token]/         the employer's private page
  v/[token]/         the co-worker's private page
  verify/            chain check
  board/             board tracker, pack and Self Declaration
components/          the dock, voice orb, sheets, read-back card, balance card
lib/
  agent/             the ElevenLabs agent as code: config, prompt, tools, procedures
  engine/            pure code: validation, read-backs, money, dates, projections, hashes
  record/            the record in the database: prepare, confirm, undo, restore, export
  db/                Drizzle schema, and the client for Postgres or PGlite
  i18n/              strings for 23 languages
scripts/             agent:sync, agent:check, the agent trials and smoke.mjs (the CI smoke test)
drizzle/             SQL migrations
docs/                specs, research, ADRs, design system, submission
```

- Pitch deck: [`docs/submission/deck/daymark-deck.pdf`](docs/submission/deck/daymark-deck.pdf) (source: `docs/submission/deck/deck.html`)
- Form answers and video script: [`docs/submission/`](docs/submission/)
- Pain-point map: [`docs/research/pain-points.md`](docs/research/pain-points.md)
- Domain rules and official routes: [`docs/research/domain-rules.md`](docs/research/domain-rules.md), [`docs/research/round2-official-routes.md`](docs/research/round2-official-routes.md)
- Decisions: [`docs/adr/0001-elevenlabs-only.md`](docs/adr/0001-elevenlabs-only.md), [`docs/adr/0002-append-only-record.md`](docs/adr/0002-append-only-record.md), [`docs/design-decisions-locked.md`](docs/design-decisions-locked.md)
- Stress test: [`docs/engineering-stress-test.md`](docs/engineering-stress-test.md)
- Design system: [`docs/design/design-system.md`](docs/design/design-system.md)

## Licence

The repo has no licence file. `components/ui/drawer.tsx` and `components/ui/toast.tsx` come from shadcn/ui under its MIT licence.
