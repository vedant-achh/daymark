# Daymark Phase 1: Foundation and the Record. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Next.js app that starts with one command and no keys. It keeps a worker's record of work and pay as hash-chained entries, and lets the worker add, save, undo and fix entries by hand. Home, Log, Employers, an employer and Board show the seeded demo workers.

**Architecture:** The record engine is plain TypeScript. Pure functions live in `lib/engine`, and `lib/record` is the only code that writes to the database. Pages are server components that read through `lib/record`. Changes go through `/api/cards/*`, which hand entry uses now and the agent's client tools use in Phase 2. The database is Postgres in Docker and on Neon, and PGlite in-process for development and tests.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3, pnpm 11.11.0, Tailwind 4.3.5 with `@tailwindcss/postcss` 4.3.5, shadcn CLI 4.23.1 (base-nova, rtl) on `@base-ui/react` 1.9.0, `@phosphor-icons/react` 2.1.10, `motion` 14.14.0, `drizzle-orm` 0.45.4 and `drizzle-kit` 0.31.11, `postgres` 4.1.1, `@electric-sql/pglite` 0.5.16, `@playwright/test` 1.65.1 and `@axe-core/playwright` 4.14.1, `node:26.13.1-slim`, Postgres 17, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-11-27-daymark-round2-design.md`: §6.4 to §6.8 for screens, §8.4 and §8.5 for the stack and the no-key start, §9 for safety, §11 for order. Engine rules come from the 25 Nov spec (`docs/superpowers/specs/2026-11-25-daymark-design.md`, §5.1 and §17) and from `docs/engineering-stress-test.md` ("Smallest tests"). Vocabulary is in `GLOSSARY.md`, decisions in `docs/adr/`, and the phase map in `2026-11-27-daymark-00-master.md`.

## Global Constraints

**Versions and runtime**
- Use the exact versions in Tech Stack, plus `@types/node` 26.6.11, `@types/react` 19.3.3 and `@types/react-dom` 19.3.0. Set `engines.node` to `">=26"`: Node is 26.4.0 locally and 26.13.1 in the image.
- Set `"type": "module"`. tsconfig needs `strict`, `noEmit`, `allowImportingTsExtensions`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `moduleResolution: "bundler"` and the path alias `@/*`.

**Engine code** (`lib/engine`, `lib/db`, `lib/record`)
- It runs under `node --test` with Node's type stripping. That means relative imports ending in `.ts`, `import type` for types, no `@/` aliases, no `next/*` imports, and no enums or namespaces.
- No module reads an environment variable when it loads. `getDb()` reads `DATABASE_URL` the first time it's called.
- Time is injected: any function that needs "now" takes `now: Date`. "Today" is the date in `Asia/Kolkata`, because the container runs in UTC.
- Money is integer paise everywhere. Rupee strings exist only at the edges: `parseRupees` coming in, `rupees` going out.
- `lib/engine` never imports `lib/db` or `lib/record`. Outside `lib/db`, only `lib/record` imports `lib/db/schema.ts`.
- Use drizzle's query builder, not `db.execute`: the two drivers return raw results in different shapes.

**The record**
- Entries are append-only. A fix, a removal and an Undo are each a new entry that points at an earlier `seq`. A database trigger refuses `UPDATE` on `entries`.
- The entry kinds are `work`, `platform_day`, `payment`, `advance`, `deduction`, `fix` and `removal`, and there are no others. The 25 Nov list of ten was cut in its §17.
- The rate is frozen on each work entry. The standing rate is derived, never stored.
- An entry saved more than 7 days after its date gets the late label (`LATE_AFTER_DAYS = 7`).
- The hash's canonical key list is fixed now: `body, cardId, confirmedAt, conversationId, lateByDays, prevHash, receivedAt, seq, source, transcript, workerId`. Keys are sorted, strings are NFC, and times are written with `Date#toISOString()`. The first entry's `prevHash` is 64 zeros. The receipt code is the hash's first 8 hex characters. Plan 02's Task 15 (B22) adds one key, `clipSha256`, only on an entry whose card has the worker's recording, so every other entry hashes exactly as before.
- A card saves only through `confirm()` with the card's id and read-back hash. Nothing in the record changes before that.
- Code and UI use the glossary's words: entry (never event), card, record, employer and worker.

**Database**
- PGlite is single-process. Keep one instance per process on `globalThis` and run migrations and the seed in-process at server start (`instrumentation.ts`). Tests use in-memory instances. Never run a migration CLI against `.data/pglite` while `pnpm dev` is up.
- The standalone image carries `drizzle/` and applies it with drizzle-orm's migrator. drizzle-kit is a dev tool only.
- Pages that read the database call `await connection()` first.

**Screens and copy**
- §6.7's words win over the design-system READMEs, which still say "सही है?" and "बोलिए: हाँ या नहीं". A card ends on its own verb: "लिख दूँ?", "बदल दूँ?" or "हटा दूँ?".
- Always use "आप". Show digits on screen and use words when speaking. Write amounts with ₹ and Indian grouping (₹1,25,000), and dates like "शनिवार, 28 नवंबर".
- The wording bans in §9 apply: "proof", "certificate" (official form names are allowed), "legal", "guaranteed", "you will get", "entitled", and their Hindi equivalents. No em or en dashes in UI strings.
- Design bans: middle-dot meta strings, hero-metric templates, identical card grids, uppercase eyebrows, emoji, purple gradients and glowing orbs. Don't port `.dm-orb`.
- Targets are at least 48 px, with 64 px for the tick and answer chips, 96 px for the dock's mic, and 8 px between targets. Use logical CSS properties only (`ps-*`, `ms-*`, `start-*`) and Phosphor icons only. Every animation has a reduced-motion version.
- `<html lang>` is the language the strings are actually in. Tamil falls back to English until Phase 3, and a Tamil name sits in `<span lang="ta">`.
- The browser takes no `NEXT_PUBLIC_` settings. Server components check key presence per request, and `/api/status` reports it.
- Daymark never asks for Aadhaar or bank numbers.

**Process**
- Executors don't run git. The controller commits each task's files by explicit path after review, never with `git add -A` or `git add docs`. Commit messages end with the two attribution lines.
- The shell is PowerShell on Windows, because the profile breaks Bash. There's no local Docker, so CI checks Task 3.
- `.superpowers/quality-skills.md` heads every task below. The implementer and the reviewer read it before the task starts and work with the skills and live docs it names.

## Review Focus

1. **A replayed confirm.** A network retry or a double tap on the tick saves one set of entries, and both calls return the same receipts. Tests: Task 7's `confirming twice saves once`. Task 10 disables the tick while it saves.
2. **A second save for the same employer and date.** `validate` refuses it once the first is saved, and when one card names the day twice. `confirm` refuses it when two cards were made before either was saved. Tests: Task 5's duplicate cases and Task 7's `two cards for one day`.
3. **Midnight in India.** From 00:00 to 05:30 IST the UTC date is still yesterday's. "Today" must be the IST date, and a card left open across midnight must be read again with the new date word and a new hash. Tests: Task 4's `todayIST` and Task 7's `reopen after midnight`.
4. **Typed amounts.** "₹1,500", "1500", "१५००", " 362.50 " and "362.5" parse. "15OO", "1.2.3", "-500", "362.505" and "" are refused with a field error, never truncated. Tests: Task 4's `parseRupees` and Task 5's `amount_invalid`.
5. **Window edges.** A date exactly 365 days back counts for the board and one 366 days back doesn't. 31 March falls in the old financial year and 1 April in the new one. Tests: Task 6's board-day and financial-year cases.

## Test seams (confirm with the owner before Task 2)

| Seam | Catches | Misses |
|---|---|---|
| Pure functions: `validate`, `readBack`, `checkAnswer`, the projections, and the money, date and canonical helpers | Wrong sums, wrong dates, wrong read-back words, unsafe saves from words | Storage, concurrency, screens |
| The record through the database: `prepare`, `confirm`, `undo`, `cross` and `reopen`, checked through `readRecord` and the projections and never by querying tables. Two tests write SQL on purpose: the trigger test and the tamper test | Save binding, idempotent confirm, duplicates at commit, the undo window, a valid chain, the seed's numbers | Whether the agent passes good arguments (Phase 2's golden set) |
| The browser: Playwright journeys with axe | Hand entry through card, tick and Undo; a fix from the entry sheet; an empty worker's screens; accessibility basics | Visual polish and real phones (the 28 Nov phone test) |
| CI on a clean runner | `docker compose up` with no keys, रमेश on Home, "key not set" from `/api/status`, and the unit tests run again on Postgres 17 | The arm64 image, which only the publish job builds |

## File structure

```
package.json  tsconfig.json  next.config.ts  postcss.config.mjs  components.json  drizzle.config.ts
.env.example  instrumentation.ts  playwright.config.ts
Dockerfile  .dockerignore  docker-compose.yml  .github/workflows/ci.yml
drizzle/                      generated SQL, plus one custom migration for the trigger
app/
  layout.tsx  globals.css  components.css  manifest.ts
  page.tsx                    Home
  log/page.tsx                Log; ?entry=<seq> opens the entry sheet
  employers/page.tsx  employer/[id]/page.tsx  board/page.tsx
  api/status/route.ts  api/demo/route.ts  api/test/worker/route.ts
  api/cards/route.ts          POST makes a card; POST ?preview=1 previews one
  api/cards/confirm/route.ts  api/cards/undo/route.ts  api/cards/cross/route.ts  api/cards/reopen/route.ts
  api/employers/route.ts  api/employers/[id]/route.ts
components/
  top-bar.tsx  dock.tsx  everything-sheet.tsx  no-key-sheet.tsx  demo-banner.tsx
  card-flow.tsx               the open card, tick, cross, toast and Undo; Phase 2 reuses it
  readback-card.tsx  hand-entry-sheet.tsx  entry-sheet.tsx  employer-sheet.tsx
  balance-card.tsx  day-strip.tsx  employer-chip.tsx  ledger-row.tsx
lib/
  engine/  types.ts money.ts dates.ts text.ts hash.ts validate.ts readback.ts projections.ts answer.ts  (+ *.test.ts)
  db/      schema.ts client.ts testing.ts
  record/  record.ts read.ts seed.ts  (+ *.test.ts)
  packs.ts  session.ts  i18n.ts
e2e/  smoke.spec.ts  record.spec.ts
```

## Order and parallel work

- Task 1 comes first.
- Tasks 2 and 4 then run in parallel. Task 3 follows Task 2.
- Task 5 needs Tasks 2 and 4, and Task 6 needs Task 4; they run in parallel. Task 7 needs 2, 5 and 6.
- Tasks 8 and 9 both need Task 7 and run in parallel, since they touch no file in common.
- Task 10 needs Tasks 8 and 9. Tasks 11 and 12 follow Task 10 and run in parallel.
- Task 5b follows Task 5's review and comes before Task 7. Task 13 follows Task 12.
- Task 12b (about 1.5 hours) follows Task 12 and runs beside Task 13, since they share no file. It's from the 28 Nov pain-point audit, and plan 03's Task 2 waits for its trust line.
- Task 14 (about 2 hours) is a 28 Nov addition. It needs Tasks 9, 10 and 12b (its journey reads 12b's board line, and both edit `lib/i18n.ts`) and plan 03's Task 0, which carries its column, and it comes after the video's beats. If time runs short, it's cut after co-worker references and before the restore code (spec §11).

Push to `origin build` three times: after Task 3 (CI's first run), after Task 8, and at the end of the phase.

---

### Task 1: Scaffold the app

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `components.json` (from shadcn init), `lib/utils.ts` (shadcn's `cn`), `app/layout.tsx`, `app/page.tsx` (a placeholder), `app/globals.css`, `app/components.css`, `app/manifest.ts`, `app/icon.svg`, `public/icon.svg`, `.env.example`, `lib/engine/types.ts`
- Read first: `docs/design/design-system.md` (tokens from line 300), `docs/design/system/tokens.json`, `docs/design/system/components/bundle.css`, `docs/design/system/assets/Logos/`

**Interfaces:**
- Produces:
  - scripts: `dev`, `build`, `start`, `typecheck` (`tsc --noEmit`), `test` (`node --test "lib/**/*.test.ts"`), `e2e` (`playwright test`), `db:generate` (`drizzle-kit generate`);
  - the CSS variables from the token block, the spacing and size tokens from `tokens.json` under the names `bundle.css` uses (`--space-*`, `--target-min`, `--target-primary` and the rest), and the six `--tint-*` pairs;
  - the font variables `--font-anek-latin`, `--font-anek-devanagari` and `--font-anek-tamil`;
  - `cn()` in `lib/utils.ts`.

- [ ] **Step 1: Write `package.json` by hand.** Don't use create-next-app, which commits on its own. Pin every dependency at the exact versions above. `@electric-sql/pglite` goes in `dependencies`, because `pnpm dev` and a start with no `DATABASE_URL` both use it.
- [ ] **Step 2: Run `pnpm install`.** Expected: a lockfile and no peer-dependency errors.
- [ ] **Step 3: Run `pnpm dlx shadcn@4.23.1 init`** with the base-nova style and right-to-left on. It writes `components.json`, `lib/utils.ts` and its own `app/globals.css`.
- [ ] **Step 4: Replace shadcn's colour tokens** in `app/globals.css` with the design-system block (shadcn's names already map onto Daymark's), then add the spacing, size and tint tokens. `.dark` applies through the class and through `prefers-color-scheme`.
- [ ] **Step 5: Port `bundle.css` into `app/components.css`** and import it from `globals.css`. Move the `.dm` root rules onto `body`, without the preview padding. Leave out `.dm-orb`, `.dm-cols` and `.dm-col`; the last two are only for the preview pages.
- [ ] **Step 6: Write `next.config.ts`** with `output: "standalone"` and `serverExternalPackages: ["@electric-sql/pglite"]`.
- [ ] **Step 7: Write `app/layout.tsx` and `app/manifest.ts`.** The layout loads Anek Latin, Devanagari and Tamil from `next/font/google` with `axes: ["wdth"]` and sets `<html lang="hi" dir="ltr">` for now (Task 9 sets both from the worker). Copy `docs/design/system/assets/Logos/daymark-app-icon.svg` to `app/icon.svg`, which Next serves as the favicon, and to `public/icon.svg`, which the manifest lists with `sizes: "any"`.
- [ ] **Step 8: Write `.env.example` and the domain types.** `.env.example` has two commented lines: `# ELEVENLABS_API_KEY=` (for talking and typing to Daymark) and `# DATABASE_URL=` (unset means PGlite in `.data/pglite`). `lib/engine/types.ts` is the block in Task 4's Interfaces, copied exactly, so Tasks 2 and 4 can start together.
- [ ] **Step 9: Run `pnpm build` with no `.env*` file present, then `pnpm typecheck`.** Expected: both pass. Next may rewrite `tsconfig.json` on the first build. Keep its changes, then check the options in Global Constraints are still set.
- [ ] **Step 10: Commit:** `chore: scaffold Next.js app with Daymark tokens`.

---

### Task 2: Database and the walking skeleton

**Files:**
- Create: `lib/db/schema.ts`, `lib/db/client.ts`, `lib/db/testing.ts`, `drizzle.config.ts`, `drizzle/*` (generated, plus one custom migration), `lib/record/read.ts`, `lib/record/seed.ts`, `lib/packs.ts`, `instrumentation.ts`, `app/api/status/route.ts`
- Modify: `app/page.tsx`
- Test: `lib/record/seed.test.ts`

**Interfaces:**
- Consumes: Task 1's scripts and `lib/engine/types.ts`.
- Produces:
  - **`schema.ts`.** Five tables. Foreign keys to `workers` cascade on delete. `date` columns use `mode: "string"` and `timestamptz` columns use `mode: "date"`.
    - `workers`: id uuid, slug text unique null, name, lang, pack, state, city, dob date null, demo boolean, created_at.
    - `employers`: id uuid, worker_id, name, aliases text[] default `'{}'`, phone null, site null, kind, created_at.
    - `cards`: id uuid, worker_id, status, draft jsonb, text, say, hash, verb, numbers jsonb, source, conversation_id null, transcript null, lang, created_at, decided_at null.
    - `entries`: worker_id, seq integer, card_id uuid null, kind, work_date date null, body jsonb, source, conversation_id null, transcript null, received_at, confirmed_at, late_by_days integer, prev_hash, hash, canonical text. The primary key is (worker_id, seq).
    - `app_settings`: key text primary key, value text.
  - **`client.ts`.** `type Db`, the drizzle `PgDatabase` type that both drivers satisfy, and `getDb(): Promise<Db>`. It builds one instance per process on `globalThis`: postgres-js (`max: 5`) when `DATABASE_URL` is set, otherwise PGlite (imported dynamically) at `process.env.PGLITE_DIR ?? ".data/pglite"`. It runs the drizzle-orm migrator on `drizzle/` before it resolves.
  - **`testing.ts`.** `freshDb(): Promise<{ db: Db; close(): Promise<void> }>` returns a migrated in-memory PGlite. When `TEST_DATABASE_URL` is set, it instead creates a database named `t_<random hex>` on that server and migrates it, and `close()` drops it.
  - **`packs.ts`.** `packs: Record<PackId, Pack>`, where `Pack = { id: PackId; employerNoun: { hi: string; en: string }; employerKind: EmployerKind; kinds: EntryKind[]; counter: "board_days" | "aggregator_days" }`.
    - Construction: ठेकेदार / contractor, kind `construction`, entry kinds `work`, `payment`, `advance` and `deduction`.
    - Gig: प्लेटफ़ॉर्म / platform, kind `platform`, entry kinds `platform_day`, `payment` and `deduction`.
  - **`read.ts`.** `getWorker(db: Db, idOrSlug: string): Promise<Worker | null>` and `listEmployers(db: Db, workerId: string): Promise<Employer[]>`.
  - **`seed.ts`.** `seedWorker(db: Db, as: "ramesh" | "selvi" | "empty", now: Date, opts?: { slug?: string }): Promise<string>` creates one worker and its employers and returns the worker's id; Task 7 adds the entries. A worker is a demo (`demo: true`) only when it has a slug. `seed(db: Db, now: Date): Promise<void>` makes the slugged demo workers `ramesh` and `selvi` if they're missing. `seedWorker` sets the slug and `demo` last, after everything else is in, so a start killed halfway leaves an unslugged worker and the next start seeds again.

The demo data (my picks):
- **Ramesh.** Name "रमेश कुमार", lang `hi`, pack `construction`, state `DL`, city "दिल्ली", dob `1988-03-14`. Employers: "शर्मा जी" (aliases "sharma ji" and "sharma", site "द्वारका सेक्टर 12") and "गुप्ता जी", both `construction`, plus "विकास जी (घर का काम)", kind `other`.
- **Selvi.** Name "செல்வி", lang `ta`, pack `gig`, state `TN`, city "சென்னை". Employers: "Swiggy" and "Zomato", kind `platform`.
- **Empty.** Name "टेस्ट", lang `hi`, pack `construction`, with no employers.
- Seeded employers have no phone numbers, so tapping to call never dials a real person.

- [ ] **Step 1: Write the failing test** in `lib/record/seed.test.ts`:

```ts
test("seed makes the two demo workers once", async () => {
  const { db, close } = await freshDb();
  const now = new Date("2026-11-27T12:00:00Z");
  await seed(db, now);
  await seed(db, now);
  const ramesh = await getWorker(db, "ramesh");
  assert.equal(ramesh?.name, "रमेश कुमार");
  assert.equal(ramesh?.pack, "construction");
  assert.deepEqual((await listEmployers(db, ramesh!.id)).map((e) => e.name).sort(),
    ["गुप्ता जी", "विकास जी (घर का काम)", "शर्मा जी"].sort());
  const selvi = await getWorker(db, "selvi");
  assert.equal(selvi?.pack, "gig");
  assert.equal((await listEmployers(db, selvi!.id)).length, 2);
  await close();
});
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, because the modules don't exist yet.
- [ ] **Step 3: Write the schema and run `pnpm db:generate`.** Then run `pnpm drizzle-kit generate --custom --name entries_append_only`. In that file, add a plpgsql function that raises `entries are append-only`, and a `BEFORE UPDATE ON entries FOR EACH ROW` trigger that calls it.
- [ ] **Step 4: Implement `client.ts`, `testing.ts`, `read.ts`, `packs.ts` and `seed.ts`** to the interfaces above.
- [ ] **Step 5: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 6: Wire the server.**
  - `instrumentation.ts`: `register()` returns at once unless `process.env.NEXT_RUNTIME === "nodejs"`. Otherwise it awaits `getDb()` and then `seed(db, new Date())`.
  - `app/page.tsx`: call `await connection()`, read `getWorker(db, "ramesh")`, and render "नमस्ते, रमेश" (the first word of the name).
  - `GET /api/status`: return `{ elevenlabs: boolean, database: "postgres" | "pglite" }`, reading the environment inside the handler.
- [ ] **Step 7: Run `pnpm dev`, then fetch `http://localhost:3000/` and `/api/status`.** Expected: the page contains "रमेश" and the status is `{"elevenlabs":false,"database":"pglite"}`. Stop the server and run `pnpm build` with no `.env`. Expected: PASS.
- [ ] **Step 8: Commit:** `feat: database, seed and a Home that reads it`.

---

### Task 3: Docker, Compose and CI

**Files:**
- Create: `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `.github/workflows/ci.yml`, `playwright.config.ts`, `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: Task 2's `/` and `/api/status`.
- Produces:
  - the image's start command, `node server.js`;
  - Compose services `db` and `app`;
  - CI jobs `test`, `compose` and `publish`;
  - `playwright.config.ts`. Its base URL is `BASE_URL`, or `http://localhost:3000` when that's unset. With no `BASE_URL`, its `webServer` runs `pnpm dev` with `reuseExistingServer: !process.env.CI`, so a dev server that's already up gets used as it is. Tests never share a worker (Task 9), so the dev database is safe to test against.

- [ ] **Step 1: Write `e2e/smoke.spec.ts`.** Home's text includes "रमेश", and `new AxeBuilder({ page }).analyze()` reports no violation with impact `serious` or `critical`.
- [ ] **Step 2: Run `pnpm exec playwright install chromium`, then `pnpm e2e e2e/smoke.spec.ts`.** Expected: PASS against the dev server. Fix any axe finding in the layout now.
- [ ] **Step 3: Write the `Dockerfile`.**
  - Every stage uses `node:26.13.1-slim`.
  - deps: `npm i -g pnpm@11.11.0`, then `pnpm install --frozen-lockfile`.
  - build: `pnpm build`.
  - run: copy `.next/standalone`, `.next/static` (to `.next/static`), `public` and `drizzle`. Set `NODE_ENV=production`, `HOSTNAME=0.0.0.0` and `PORT=3000`, run as `USER node`, and start with `node server.js`.
  - `.dockerignore` leaves out `node_modules`, `.next`, `.data`, `.env*`, `docs`, `e2e`, `daymark-phone-test` and `.playwright-mcp`.
- [ ] **Step 4: Write `docker-compose.yml`** as §8.5 says.
  - `db`: `postgres:17`, with user, password and database all `daymark` written in the file, a named volume, and a `pg_isready -U daymark -d daymark` healthcheck.
  - `app`: `image: ghcr.io/vedant-achh/daymark:latest` with `build: .`, port `3000:3000`, `DATABASE_URL: postgres://daymark:daymark@db:5432/daymark`, `ELEVENLABS_API_KEY: ${ELEVENLABS_API_KEY:-}`, and `depends_on: db: condition: service_healthy`. Add a healthcheck that runs `node -e` with a `fetch` of `http://localhost:3000/api/status`.
  - Read the Compose spec's `pull_policy` rules and pick the value that pulls the published image when it's public and builds from source when it isn't. CI's `compose` job runs `up --build`, which never pulls, so Phase 4's clean-clone test checks the pull path.
- [ ] **Step 5: Write `.github/workflows/ci.yml`.** It runs on pushes to `main` and `build` and on pull requests.
  - `test`: a `postgres:17` service, Node 26 and pnpm 11.11.0. Run `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`, `TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres pnpm test`, `pnpm build`, `pnpm exec playwright install --with-deps chromium` and `pnpm e2e`, so every browser test the later tasks add runs on each push.
  - `compose` (needs `test`): install as in `test`, then run `docker compose up --build --wait`. Check that `curl -fsS http://localhost:3000/` contains "रमेश" and that `curl -fsS http://localhost:3000/api/status` contains `"elevenlabs":false`. Then run `BASE_URL=http://localhost:3000 pnpm e2e e2e/smoke.spec.ts`. On failure, print `docker compose logs`.
  - `publish` (on `main` only): QEMU, Buildx and a GHCR login with `GITHUB_TOKEN` (`packages: write`). Push `linux/amd64,linux/arm64` tagged `latest` and with the commit sha. Then a step with `continue-on-error: true` logs out and pulls the image, so the log shows whether the owner has made the package public yet (§15).
- [ ] **Step 6: Commit** `ci: Dockerfile, Compose and the clean-start check`, **then push** with `git push -u origin build`.
- [ ] **Step 7: Watch the run** with `gh run watch`. Expected: `test` and `compose` pass. If `compose` fails, read its logs, fix, commit and push again. Until Docker is installed on this PC, this is the only Docker check.

---

### Task 4: Money, dates and text

**Files:**
- Create: `lib/engine/money.ts`, `lib/engine/dates.ts`, `lib/engine/text.ts`, `lib/engine/hash.ts`
- Test: `lib/engine/money.test.ts`, `lib/engine/dates.test.ts`, `lib/engine/text.test.ts`

**Interfaces:**
- The domain types, which Task 1 writes into `lib/engine/types.ts` from this block:

```ts
export type Lang = "hi" | "en" | "ta";
export type PackId = "construction" | "gig";
export type EmployerKind = "construction" | "platform" | "other";
export type Part = "full" | "half";
export type Work = { kind: "work"; employerId: string; date: string; part: Part; hours?: number;
  ratePaise: number; overtimePaise?: number; person?: string; note?: string };
export type PlatformDay = { kind: "platform_day"; employerId: string; date: string; earnedPaise?: number; note?: string };
export type MoneyEntry = { kind: "payment" | "advance" | "deduction"; employerId: string; date: string;
  amountPaise: number; note?: string };
export type BaseBody = Work | PlatformDay | MoneyEntry;
export type EntryBody = BaseBody | { kind: "fix"; of: number; body: BaseBody } | { kind: "removal"; of: number; reason: string };
export type EntryKind = EntryBody["kind"];
export type Source = "hand" | "agent" | "seed";
export type Entry = { seq: number; body: EntryBody; cardId: string | null; source: Source;
  conversationId: string | null; transcript: string | null; receivedAt: string; confirmedAt: string;
  lateByDays: number; prevHash: string; hash: string };
export type Employer = { id: string; name: string; aliases: string[]; phone: string | null; site: string | null; kind: EmployerKind };
export type Worker = { id: string; slug: string | null; name: string; lang: Lang; pack: PackId;
  state: string; city: string; dob: string | null; demo: boolean };
export type RecordView = { worker: Worker; employers: Employer[]; entries: Entry[] };
export const LATE_AFTER_DAYS = 7;
```

- `money.ts`:
  - `parseRupees(input: unknown): number | null` returns paise, or null when the input isn't a clean amount;
  - `rupees(paise: number): string`;
  - `spokenRupees(paise: number, lang: Lang): string`;
  - `numberWords(n: number, lang: Lang): string`, in Hindi and English. Tamil returns digits until Phase 3.
- `dates.ts`:
  - `todayIST(now: Date): string`;
  - `addDays(date: string, n: number): string`;
  - `daysBetween(a: string, b: string): number`, which is b minus a;
  - `datesFrom(from: string, to: string): string[]`;
  - `fyOf(date: string): { start: string; end: string }`;
  - `dateLabel(date: string, lang: Lang): string`, for screens;
  - `whenPhrase(date: string, today: string, lang: Lang, spoken: boolean): string`, for read-backs.
- `text.ts`: `normalize(text: string): string`, `digitsIn(text: string): number[]` and `canonical(value: unknown): string`. `canonical` drops keys whose value is `undefined`, as `JSON.stringify` does, so a body read back from `jsonb` hashes the same as when it was written. The file has no Node imports, because Phase 2 runs `checkAnswer` in the browser too.
- `hash.ts`: `sha256Hex(text: string): string`, using `node:crypto`. Only server code imports it.

- [ ] **Step 1: Write the failing tests.**

`money.test.ts`:
```ts
test("parseRupees takes clean amounts", () => {
  assert.equal(parseRupees("₹1,500"), 150000);
  assert.equal(parseRupees("1500"), 150000);
  assert.equal(parseRupees("१५००"), 150000);
  assert.equal(parseRupees(" 362.50 "), 36250);
  assert.equal(parseRupees("362.5"), 36250);
  assert.equal(parseRupees(700), 70000);
});
test("parseRupees refuses anything else", () => {
  for (const bad of ["15OO", "1.2.3", "-500", "362.505", "", "  ", "७०० रुपये", null, -5, 1.234, Number.NaN])
    assert.equal(parseRupees(bad), null, String(bad));
});
test("rupees uses Indian grouping", () => {
  assert.equal(rupees(70000), "₹700");
  assert.equal(rupees(12500000), "₹1,25,000");
  assert.equal(rupees(36250), "₹362.50");
  assert.equal(rupees(0), "₹0");
});
test("Hindi number words", () => {
  const cases: [number, string][] = [[0, "शून्य"], [1, "एक"], [11, "ग्यारह"], [19, "उन्नीस"], [29, "उनतीस"],
    [35, "पैंतीस"], [49, "उनचास"], [58, "अट्ठावन"], [69, "उनहत्तर"], [77, "सतहत्तर"], [89, "नवासी"],
    [99, "निन्यानवे"], [100, "एक सौ"], [105, "एक सौ पाँच"], [350, "तीन सौ पचास"], [1500, "एक हज़ार पाँच सौ"],
    [4200, "चार हज़ार दो सौ"], [100000, "एक लाख"], [1250000, "बारह लाख पचास हज़ार"]];
  for (const [n, w] of cases) assert.equal(numberWords(n, "hi"), w, String(n));
  assert.equal(spokenRupees(36250, "hi"), "तीन सौ बासठ रुपये पचास पैसे");
  assert.equal(spokenRupees(70000, "en"), "seven hundred rupees");
});
```

Take the 0 to 99 table in `money.ts` from a written reference, not from memory: one wrong word is a wrong amount said aloud. The test checks spot values, and the Hindi speaker's check (§6.7) reads the whole table.

`dates.test.ts` uses Monday 30 Nov 2026 as the anchor, as the stress test does:
```ts
test("todayIST is the date in India", () => {
  assert.equal(todayIST(new Date("2026-11-29T19:00:00Z")), "2026-11-30"); // 00:30 IST
  assert.equal(todayIST(new Date("2026-11-29T18:29:59Z")), "2026-11-29");
});
test("date arithmetic", () => {
  assert.equal(addDays("2026-11-30", -1), "2026-11-29");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(daysBetween("2026-11-23", "2026-11-30"), 7);
  assert.equal(datesFrom("2026-11-23", "2026-11-28").length, 6);
});
test("financial year", () => {
  assert.deepEqual(fyOf("2026-03-31"), { start: "2025-04-01", end: "2026-03-31" });
  assert.deepEqual(fyOf("2026-04-01"), { start: "2026-04-01", end: "2027-03-31" });
});
test("words for dates", () => {
  assert.equal(whenPhrase("2026-11-30", "2026-11-30", "hi", false), "आज");
  assert.equal(whenPhrase("2026-11-29", "2026-11-30", "hi", false), "कल");
  assert.equal(whenPhrase("2026-11-28", "2026-11-30", "hi", false), "परसों");
  assert.equal(whenPhrase("2026-11-21", "2026-11-30", "hi", false), "शनिवार, 21 नवंबर को");
  assert.equal(whenPhrase("2026-11-21", "2026-11-30", "hi", true), "शनिवार, इक्कीस नवंबर को");
  assert.equal(dateLabel("2026-11-28", "hi"), "शनिवार, 28 नवंबर");
});
```

`text.test.ts`:
```ts
test("normalize", () => {
  assert.equal(normalize("  हाँ जी, लिख दो।  "), "हाँ जी लिख दो");
  assert.equal(normalize("Haan JI!!"), "haan ji");
  assert.equal(normalize("७००"), "700");
  assert.equal(normalize("शर्मा".normalize("NFD")), "शर्मा");
});
test("digitsIn reads any Indian digits and commas", () => {
  assert.deepEqual(digitsIn("हाँ, ७०० था और 1,500 भी"), [700, 1500]);
  assert.deepEqual(digitsIn("हाँ जी"), []);
});
test("canonical sorts keys and normalises strings", () => {
  assert.equal(canonical({ b: 1, a: { d: "शर्मा".normalize("NFD"), c: null } }), '{"a":{"c":null,"d":"शर्मा"},"b":1}');
  assert.equal(canonical({ a: 1, b: undefined }), '{"a":1}');
  assert.equal(sha256Hex(canonical({ n: "शर्मा".normalize("NFD") })), sha256Hex(canonical({ n: "शर्मा" })));
});
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, because the modules are missing.
- [ ] **Step 3: Implement the four files.**
  - `rupees` uses `Intl` with `en-IN` grouping. `dateLabel` and `todayIST` use `Intl` with `hi-IN` and `timeZone: "Asia/Kolkata"`.
  - Date strings are handled as UTC calendar dates internally, so `addDays` never meets an offset shift.
  - `normalize` does NFC, maps every Indic digit to 0 to 9, lowercases, turns punctuation and symbols into spaces (the danda included), collapses spaces and trims. Combining marks are kept.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat(engine): money, dates and text helpers`.

---

### Task 5: validate and readBack

**Files:**
- Create: `lib/engine/validate.ts`, `lib/engine/readback.ts`
- Test: `lib/engine/validate.test.ts`, `lib/engine/readback.test.ts`

**Interfaces:**
- Consumes: `lib/engine/types.ts` (Task 1), Task 4's helpers, and Task 2's `packs.ts`.
- Produces:

```ts
// validate.ts
export type EmployerRef = { id: string } | { newName: string };
export type BaseItem =
  | { kind: "work"; employer: EmployerRef; date: string; to?: string; part?: Part; hours?: number;
      rate?: string | number; overtime?: string | number; person?: string; note?: string }
  | { kind: "platform_day"; employer: EmployerRef; date: string; to?: string; earned?: string | number; note?: string }
  | { kind: "payment" | "advance" | "deduction"; employer: EmployerRef; date: string; amount: string | number; note?: string };
export type ItemInput = BaseItem | { kind: "fix"; of: number; item: BaseItem } | { kind: "removal"; of: number; reason: string };
export type CardInput = { items: ItemInput[] }; // hand entry sends one item; the agent may send several
export const NEW_EMPLOYER = "new";
export type Warning = { code: "unusual_amount"; item: number; usualPaise: number } | { code: "late"; days: number };
export type Draft = { input: CardInput; bodies: EntryBody[]; newEmployer: { name: string; kind: EmployerKind } | null;
  remembered: Array<{ item: number; field: "rate" }>; warnings: Warning[] };
export type ProblemCode = "bad_input" | "too_many_items" | "mixed_fix" | "date_invalid" | "future_date"
  | "range_reversed" | "range_too_long" | "rate_required" | "rate_out_of_range" | "amount_invalid"
  | "amount_out_of_range" | "hours_out_of_range" | "employer_unknown" | "name_invalid" | "kind_not_in_pack"
  | "duplicate" | "not_in_effect" | "reason_required" | "name_taken"; // name_taken: Task 12's employer limits
export type Problem = { code: ProblemCode; item?: number; field?: string; seq?: number };
export function validate(input: unknown, view: RecordView, now: Date):
  { ok: true; draft: Draft } | { ok: false; problems: Problem[] };

// readback.ts
export type Verb = "write" | "change" | "remove";
export function readBack(draft: Draft, view: RecordView, now: Date, lang: Lang):
  { text: string; say: string; verb: Verb; numbers: number[] };
// One body in the read-back's words, without the remembered note, warnings or the verb. The entry sheet shows it.
export function sentence(body: BaseBody, view: RecordView, now: Date, lang: Lang): string;
```

`validate` takes `unknown` and checks every field itself. It is the trust boundary for hand entry and for the agent's tool calls. Its rules come from the 25 Nov spec's §5.1 and §17, with my calls marked:
- **Items.** A card has 1 to 8 items (my call). A `fix` or a `removal` is alone on its card (my call).
- **Dates.** Every date is a real `YYYY-MM-DD` date, never after `todayIST(now)`. A range has `to >= date` and covers at most 31 days (my call). A range becomes one body per date, all at the same rate.
- **Rate.** A missing rate is filled from the same person's work entries in effect at that employer, where no person matches no person: the one with the latest date on or before the item's date, or failing that the latest overall. A person with no work entry there gets the rate from everyone's entries by the same rule. Either way it's noted in `remembered`. A fix keeps the replaced entry's rate and isn't marked as remembered. With no rate to fill, the problem is `rate_required`. Rates run from ₹100 to ₹5,000. A rate ten or more times the remembered one is allowed with an `unusual_amount` warning, which the read-back says (my call, in place of a separate question). Under the ₹5,000 cap that can only happen when the remembered rate is ₹500 or less.
- **Amounts.** `amount` (payment, advance, deduction) runs from ₹1 to ₹5,00,000 (my call). `earned` is optional, from ₹1 to ₹20,000 (my call). `overtime` is optional, from ₹1 to ₹5,000 (my call).
- **Hours.** More than 0 and at most 16. With no `part`, under 5 hours is a half day and anything more is a full day.
- **Employer.** An `id` must belong to the worker. A `newName` is 1 to 60 characters after trimming. If it matches an existing name or alias under `normalize`, that employer is used. Otherwise the draft carries `newEmployer` with the pack's employer kind, and the body's `employerId` is `NEW_EMPLOYER` until `confirm`.
- **Names and notes.** A `person` is 1 to 60 characters after trimming (`name_invalid` on field `person`). A note is at most 200 characters (`bad_input` on field `note`).
- **Kind.** The entry kind must be in the worker's pack (`kind_not_in_pack`).
- **Duplicates.** A `work` or `platform_day` is a `duplicate` when the same employer, date and person already has one in effect, and the problem carries that entry's `seq`. It is also a `duplicate`, with no `seq`, when an earlier body on the same card matches it, such as a range plus a second item for one of its days. A fix ignores the entry it replaces. Payments are never duplicates.
- **Fix and removal.** `of` must be an entry in effect (`not_in_effect`). A fix's item has no `to` (`bad_input` on field `to`), because a fix puts one body in place of one entry. A removal needs a reason of 1 to 200 characters.
- **Late.** A `late` warning is added when the oldest date is more than `LATE_AFTER_DAYS` before today.

**Read-back templates.** These are my picks, for the Hindi speaker to check, and English mirrors them.
- `text` has digits and ₹; `say` has words and no ₹.
- A card ends on its verb: "लिख दूँ?", "बदल दूँ?" or "हटा दूँ?". In English: "Shall I write it down?", "Shall I change it?" or "Shall I remove it?".
- `numbers` lists every figure a worker might repeat back: rupee values, day counts, hours, and the day of the month of every date.

- [ ] **Step 1: Write the failing tests.**

Both files share one fixture, built in the test file:
- Ramesh, with employers शर्मा जी (`e1`, construction) and गुप्ता जी (`e2`).
- One saved work entry at शर्मा जी on 2026-11-21 at ₹700.
- `now = new Date("2026-11-28T13:00:00Z")`, which is Saturday 28 Nov, 18:30 IST.

A second fixture is Selvi with Swiggy (`p1`).

`validate.test.ts` has one `test` per line:
```
a rate left out comes from the record:
  { items: [{ kind: "work", employer: { id: "e1" }, date: "2026-11-28" }] }
  → bodies[0] = { kind: "work", employerId: "e1", date: "2026-11-28", part: "full", ratePaise: 70000 }, remembered [{ item: 0, field: "rate" }]
a range expands with one rate: date 2026-11-23, to 2026-11-28, rate 700 → 6 bodies dated 23 to 28
hours 4 → half; hours 9 → full
tomorrow → future_date; 2026-11-22 to 2026-11-21 → range_reversed; a 32-day range → range_too_long
गुप्ता जी with no rate on record → rate_required; rate 50 or 7000 → rate_out_of_range
with a day at गुप्ता जी at ₹400 saved first, rate 4000 there → ok, warning unusual_amount with usualPaise 40000
amount "15OO" → amount_invalid on field "amount"; amount 0 → amount_out_of_range; hours 17 → hours_out_of_range
work at e1 on 2026-11-21 again → duplicate with that seq; the same day with person "सुनीता" → ok
newName "Sharma Ji" → employerId e1; newName "वर्मा जी" → newEmployer { name: "वर्मा जी", kind: "construction" }, employerId NEW_EMPLOYER
platform_day for Ramesh → kind_not_in_pack
fix of the 21 Nov entry to a half day → ok, ratePaise 70000, remembered empty
fix or removal of seq 99 → not_in_effect; removal with reason "" → reason_required
a fix next to a work item → mixed_fix; 9 items → too_many_items; the input "hello" → bad_input
a range 2026-11-23 to 2026-11-28 at e1 plus a second work item at e1 on the 25th → duplicate on item 1, with no seq
a fix whose item has a to → bad_input on field "to"
a work day on 2026-11-18 → ok with warning late { days: 10 }
```

`readback.test.ts` uses the same fixture (today is 28 Nov). Each case is `text`, plus `say` where shown:
```
today, rate given:
  "आज शर्मा जी के यहाँ पूरा दिन, ₹700। लिख दूँ?"
  say "आज शर्मा जी के यहाँ पूरा दिन, सात सौ रुपये। लिख दूँ?"   numbers include 700 and 28
a week at the remembered rate, plus an advance today
(work e1 2026-11-23 to 2026-11-28 with no rate, then advance e1 2026-11-28 amount 500):
  "23 से 28 नवंबर तक शर्मा जी के यहाँ 6 पूरे दिन, ₹700 रोज़, पिछली बार जैसा। आज शर्मा जी से ₹500 एडवांस मिला। लिख दूँ?"
  say "तेईस से अट्ठाईस नवंबर तक शर्मा जी के यहाँ छह पूरे दिन, सात सौ रुपये रोज़, पिछली बार जैसा। आज शर्मा जी से पाँच सौ रुपये एडवांस मिला। लिख दूँ?"
  numbers, as a set: 6, 700, 500, 23, 24, 25, 26, 27, 28
yesterday, half day, a new employer:
  "कल वर्मा जी के यहाँ आधा दिन, ₹650। वर्मा जी नए ठेकेदार हैं। लिख दूँ?"
payment and deduction:
  "आज गुप्ता जी से ₹2,000 मिले। लिख दूँ?"     "आज गुप्ता जी ने ₹200 काटे। लिख दूँ?"
late (13 Nov is a Friday):
  "शुक्रवार, 13 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700, पिछली बार जैसा। यह 15 दिन बाद लिखा जा रहा है। लिख दूँ?"
unusual (with a day at गुप्ता जी at ₹400 saved first):
  "आज गुप्ता जी के यहाँ पूरा दिन, ₹4,000। ध्यान दें, आमतौर पर ₹400 होता है। लिख दूँ?"
fix:
  "पहले: शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700। अब: शनिवार, 21 नवंबर को शर्मा जी के यहाँ आधा दिन, ₹700। बदल दूँ?"
removal:
  "शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700। कारण: दो बार लिखा। हटा दूँ?"
English (a copy of the fixture with lang "en" and e1 named "Sharma ji"):
  "Today, full day at Sharma ji's, ₹700. Shall I write it down?"
  say "Today, full day at Sharma ji's, seven hundred rupees. Shall I write it down?"
Selvi, a platform day (Hindi, then English):
  "आज Swiggy पर काम, ₹840 कमाए। लिख दूँ?"     "Today, worked on Swiggy, earned ₹840. Shall I write it down?"
sentence of the saved 21 Nov entry:
  "शनिवार, 21 नवंबर को शर्मा जी के यहाँ पूरा दिन, ₹700"
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `validate`, `readBack` and `sentence`.** The templates live in `readback.ts` as one function per language, with the pack's employer noun from `packs.ts`.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat(engine): validate cards and write their read-backs`.

---

### Task 5b: Stricter TypeScript and a linter

On 27 Nov the owner asked for type-safe code and clean React and Next.js. These checks go in before Task 7 and before the first screen, so every later task is written against them.

**Files:**
- Modify: `tsconfig.json`, `package.json`, `pnpm-lock.yaml`, `.github/workflows/ci.yml`, and each file the new checks flag
- Create: `eslint.config.mjs`

**Interfaces:**
- Consumes: the code from Tasks 1 to 6.
- Produces: `pnpm lint`, which CI runs after the typecheck. Every later task keeps `pnpm typecheck` and `pnpm lint` clean.

The rules:
- Add `noUncheckedIndexedAccess`, `noFallthroughCasesInSwitch` and `noImplicitOverride` to `tsconfig.json`. Before Task 5 they gave 18 errors: 10 in `lib/engine/projections.test.ts`, 7 in `lib/engine/projections.ts` and 1 in `lib/record/seed.ts`.
- In source, fix each error with a guard or by narrowing the type, never with `!`. In a test, an assertion is fine.
- Also replace every non-null `!` already in a source file outside the tests. Each one switches off a null check the compiler would otherwise make.
- Set ESLint up as Next's bundled doc describes (`node_modules/next/dist/docs/01-app/03-api-reference/05-config/03-eslint.md`):
  - `eslint` and `eslint-config-next` at exact versions, with `eslint-config-next` at 16.4.6 to match `next`;
  - a flat `eslint.config.mjs` that extends `core-web-vitals` and `typescript`.
- Report the linter's first findings before changing any rule. Turning a rule off needs a one-line reason in the report.
- Behaviour stays the same. Apart from the guards, the diff changes no logic.

- [ ] **Step 1: Turn on the three flags and run `pnpm typecheck`.** Expected: FAIL. List the errors in the report.
- [ ] **Step 2: Fix each error, then run `pnpm typecheck` and `pnpm test`.** Expected: PASS.
- [ ] **Step 3: Add ESLint, a `lint` script and the CI step, then run `pnpm lint`.** Expected: a list of findings, which goes in the report.
- [ ] **Step 4: Fix the findings, then run `pnpm lint`, `pnpm typecheck` and `pnpm test`.** Expected: PASS, with no warnings.
- [ ] **Step 5: Commit:** `chore: stricter TypeScript checks and ESLint`.

---

### Task 6: Projections

**Files:**
- Create: `lib/engine/projections.ts`
- Test: `lib/engine/projections.test.ts`

**Interfaces:**
- Consumes: `lib/engine/types.ts` (Task 1) and Task 4's dates.
- Produces:

```ts
export type InEffect = { seq: number; body: BaseBody; entry: Entry };
export function inEffect(entries: Entry[]): InEffect[];
export type RatePeriod = { ratePaise: number; from: string; to: string; fullDays: number; halfDays: number; paise: number };
export type Balance = { employerId: string; workedPaise: number; overtimePaise: number; paidPaise: number;
  advancePaise: number; deductionPaise: number; owedPaise: number; fullDays: number; halfDays: number;
  earnedPaise: number; platformDays: number; ratePaise: number | null;
  lastPayment: { date: string; amountPaise: number } | null; periods: RatePeriod[] };
export function balances(view: RecordView): { byEmployer: Balance[]; totalOwedPaise: number };
export function boardDays(view: RecordView, asOf: string): { count: number; from: string; to: string;
  dates: string[]; halfDayDates: string[]; notCounted: Array<{ employerId: string; days: number }> };
export function aggregatorDays(view: RecordView, fy: { start: string; end: string }):
  { perEmployer: Array<{ employerId: string; days: number }>; total: number; enough: boolean };
export type DayMark = { date: string; mark: "full" | "half" | "none" | "future" };
export function monthMarks(view: RecordView, month: string, today: string, employerId?: string): DayMark[];
export type LogFilter = { employerId?: string; kind?: BaseBody["kind"]; month?: string; q?: string };
export type LogRow = { entry: Entry; body: BaseBody; state: "in_effect" | "fixed" | "removed";
  fixedBy?: number; removedReason?: string };
export function filterLog(view: RecordView, f: LogFilter): LogRow[];
```

Rules:
- **`inEffect`** walks entries in `seq` order. A base entry adds itself. A fix takes `of` out and adds itself, carrying its replacement body. A removal takes `of` out, so removing a fix takes the day out and the entry the fix replaced stays out. A removal whose `of` is itself a removal brings back the entry that one took out. Only Undo writes that (Task 7), since a removal is never in effect and `validate` won't point at one.
- **Pay.** A full day earns `ratePaise` and a half day `Math.round(ratePaise / 2)`. Overtime adds `overtimePaise`.
  - `owedPaise` = worked + overtime − paid − advances − deductions. It may be negative, and the screen then says "₹X ज़्यादा मिले".
  - `ratePaise` is the rate on the latest-dated work entry in effect.
  - `periods` are the runs of consecutive work days at one rate, in date order.
- **Own days only.** A body with `person` set is left out of balances and of board days.
- **`boardDays`** counts the distinct dates d with `addDays(asOf, -365) <= d <= asOf` that have a work entry in effect at a `construction` employer. Half days count. `halfDayDates` holds the dates where every piece of work that day was a half day. `notCounted` gives the days in the window at `other` employers.
- **`aggregatorDays`** counts the distinct (employer, date) pairs with a `platform_day` in effect at a `platform` employer inside `fy`. `enough` is true when one platform reaches 90 or the total reaches 120. The name is `enough`, not `eligible`, because the app states counts and never promises benefits (§9).
- **`monthMarks`** gives every date of the month: `future` after today, then `full` (any full work day or platform day), `half` (only half days) or `none`.
- **`filterLog`** gives one row per base entry and per fix (never one for a removal), sorted by date and then `seq`, newest first. An employer filter matches the row's body. `q` matches the employer's name and aliases, the note and the transcript under `normalize`.

- [ ] **Step 1: Write the failing tests**, one `test` each. The first five come from the stress test's case 4 and the board-day cases from its case 5:
```
frozen rates: four days at 600, then a late Monday at 700, doesn't reprice the other days → worked = 4 × 60000 + 70000
a half day at ₹725 → 36250 paise
advance 500 and payment 2000 → owed = worked − 250000
removing a payment restores the balance
a fix moves a day from e1 to e2 → e1 loses the day and e2 gains it
a removal of a fix takes the day out, and the entry the fix replaced stays out
a removal of a removal brings back the entry the first one took out
totalOwedPaise equals the sum of every employer's owed
a day with person "सुनीता" is in neither the balances nor the board days
boardDays, asOf 2026-11-30: 2025-11-30 counts, 2025-11-29 doesn't
boardDays: a half day counts once; two employers on one date count once; an `other` employer's days land in notCounted
boardDays: a removed day doesn't count; a fixed day counts once, at its new date
aggregatorDays: 2026-03-31 counts in fy 2025-26 and not in 2026-27; 2026-04-01 the other way round
aggregatorDays: one date on two platforms counts 2; 90 on one → enough; 60 + 59 → not enough; 61 + 59 → enough
monthMarks for 2026-11 with today 2026-11-28 → the 29th and 30th are future; a half day is half
filterLog: a fixed entry shows fixed with fixedBy; its fix row is in_effect; a removed entry shows removed with its reason; q "sharma" matches through the alias
```
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `projections.ts`.**
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat(engine): balances, board days, platform days and the log`.

---

### Task 7: The record

**Files:**
- Create: `lib/record/record.ts`
- Modify: `lib/record/read.ts` (add `readRecord` and `verifyChain`), `lib/record/seed.ts` (add the entries)
- Test: `lib/record/record.test.ts`; extend `lib/record/seed.test.ts`

**Interfaces:**
- Consumes: `validate`, `readBack` and the projections (Tasks 5 and 6), `canonical` and `sha256Hex` (Task 4), and `getDb` and `freshDb` (Task 2).
- Produces:

```ts
// record.ts
export type Card = { id: string; status: "open" | "saved" | "crossed" | "undone"; text: string; say: string;
  hash: string; verb: Verb; numbers: number[]; draft: Draft; source: Source; createdAt: string; decidedAt: string | null };
export type Saved = { seq: number; receipt: string; lateByDays: number };
export const UNDO_MS = 15_000; // the toast offers Undo for 8 s; the rest is network slack
export function preview(db: Db, workerId: string, input: unknown, now: Date, lang: Lang):
  Promise<{ ok: true; text: string; say: string } | { ok: false; problems: Problem[] }>;
export function prepare(db: Db, workerId: string, input: unknown,
  opts: { now: Date; source: Source; lang: Lang; conversationId?: string; transcript?: string }):
  Promise<{ ok: true; card: Card } | { ok: false; problems: Problem[] }>;
export function confirm(db: Db, workerId: string, req: { cardId: string; hash: string }, opts: { now: Date }):
  Promise<{ ok: true; saved: Saved[]; undoUntil: string }
    | { ok: false; reason: "not_found" | "stale" | "crossed" | "undone" | "invalid"; problems?: Problem[] }>;
export function undo(db: Db, workerId: string, cardId: string, opts: { now: Date }):
  Promise<{ ok: true; reversed: number[]; card?: Card } | { ok: false; reason: "not_found" | "not_saved" | "too_late" }>;
export function cross(db: Db, workerId: string, cardId: string, opts: { now: Date }):
  Promise<{ ok: true } | { ok: false; reason: "not_found" | "not_open" }>;
export function reopen(db: Db, workerId: string, cardId: string, opts: { now: Date; lang: Lang }):
  Promise<{ ok: true; card: Card } | { ok: false; reason: "not_found" | "not_open" } | { ok: false; problems: Problem[] }>;
// read.ts
export function readRecord(db: Db, workerId: string): Promise<RecordView & { openCards: Card[] }>;
export function verifyChain(db: Db, workerId: string): Promise<{ ok: true; count: number } | { ok: false; seq: number }>;
```

Rules:
- **`prepare`** runs `readRecord`, then `validate` and `readBack`. The card's `hash` is `sha256Hex(canonical({ draft, text, say }))`. It stores the card as `open` and returns it. `preview` does the same work without storing anything.
- **`confirm`** runs in one transaction that starts with `SELECT … FROM workers WHERE id = $1 FOR UPDATE` (drizzle's `.for("update")`). Then:
  - It loads the card. A `saved` card returns its entries' receipts again. `crossed` and `undone` return those reasons. A different hash returns `stale`.
  - It runs `validate(card.draft.input)` and `readBack` again against the record as it stands, inside the lock. Problems return `invalid`. If the bodies or the text differ from the card's, it returns `stale`, so the worker saves exactly what they saw.
  - It inserts the new employer, if there is one, and puts its id into the bodies.
  - It appends one entry per body and marks the card `saved` with `decided_at`.
- **Appending.**
  - `seq` is the last seq plus 1. `prevHash` is the last hash, or 64 zeros for the first entry.
  - Bodies are NFC-normalised before they go into either the canonical string or the `body` column.
  - `lateByDays` is `max(0, daysBetween(date, todayIST(now)))` for base bodies and for fixes (the replacement's date), and 0 for removals.
  - `receivedAt` is the card's `createdAt`, and `confirmedAt` is `now`.
- **`undo`** needs a `saved` card and `now` no later than `decidedAt + UNDO_MS`. In one transaction that locks the worker row as `confirm` does, it appends one entry for each of the card's entries that reverses it, returns the reversed entries' seqs as `reversed`, and marks the card `undone`:
  - a base entry still in effect gets `{ kind: "removal", of: seq, reason: "undone" }`;
  - a fix still in effect gets `{ kind: "fix", of: seq, body }`, where `body` is what the entry it replaced carried (its body, or a fix's replacement body), so the earlier details come back. This fix takes the `lateByDays` of the entry it restores, so undoing a fix to an old day doesn't label the day late;
  - a removal gets `{ kind: "removal", of: seq, reason: "undone" }`, which brings the removed entry back (Task 6);
  - a base entry or fix that a later card has already fixed or removed gets nothing and is left out of `reversed`.
  - (ponytail: undo doesn't run `validate`, so if a second entry for a removed day is saved inside those 15 seconds, undoing the removal leaves two. Add a duplicate check here if that ever happens.)
  - Then, in the same transaction, it makes the card again, because the spec puts an undone card back to waiting (line 986) so that a wrong undo costs one more tick (line 822). It runs `prepare`'s steps on the undone card's input, source, lang, conversation id and transcript, against the record with the reversal entries in it, and returns the new open card as `card`. For a fix card, the input's `of` first becomes the seq of the fix the undo just appended, since the entry the card named is no longer in effect. If `validate` refuses the input, undo still succeeds, with no `card`. The undone card stays `undone`, so a late retry of its confirm can't save it a second time.
- **`cross`** turns an `open` card into `crossed`.
- **`reopen`** takes an `open` card and runs `validate` and `readBack` again with the new `now`. If the text changed, it updates the card's text, say, hash, numbers and draft in place (cards aren't the record) and returns it.
- **`verifyChain`** rebuilds each row's canonical string from its columns, checks it against the stored canonical and hash, checks each `prevHash` link, and returns the first bad `seq`.

**The seed's entries.** Extend `seedWorker` with these, saved through `prepare` and `confirm` with `source: "seed"` before it sets the slug (Task 2). Each save's `now` is 19:00 IST on the entry's date, unless said otherwise. Make all the saves in order of their `now`, so `seq` and `confirmedAt` rise together.

Ramesh:
- **84 work days** across the 28 full weeks before the current IST week (Monday to Sunday), on Mondays, Wednesdays and Fridays. Nothing goes in the current week, so a week logged in the demo adds new days.
- **Rates.** The 12 oldest weeks are at गुप्ता जी at ₹650. The next 8 are at शर्मा जी at ₹600, and the 8 most recent at शर्मा जी at ₹700.
- **Payments.** Every Saturday has a payment equal to what that week came to, except the two most recent Sharma weeks. Sharma also gives a ₹500 advance on the last Saturday. That leaves शर्मा जी owed ₹3,700 (6 × ₹700 − ₹500) and गुप्ता जी settled.
- **Other work.** Five Tuesdays in the window at "विकास जी (घर का काम)" at ₹600. One of them is removed with the reason "गलती से लिखा", and the four that stand are paid, so विकास जी is settled.
- **A fix.** One Sharma day five weeks back is changed from a full day to a half day at 21:00 IST that evening, before that week's payment.
- **A late entry.** One Sharma day at least three weeks back is saved 12 days after its date, so the save still comes before today.

Selvi:
- **This financial year.** 74 days on Swiggy and 51 on Zomato, overlapping on 20 dates, between 1 Apr 2026 and the Saturday before the current week. Earnings run from ₹600 to ₹1,100 in a fixed pattern.
- **Last financial year.** 30 Swiggy days between January and March 2026.
- (ponytail: this assumes `now` falls between August and March, which holds through the finale. A start in April to July 2027 would need the days moved to the previous year.)

- [ ] **Step 1: Write the failing tests**, one `test` per line:

`record.test.ts`:
```
prepare then confirm: readRecord shows the card's entries, and boardDays rises by the days saved
confirming twice saves once, and both calls return the same receipts
a wrong hash → stale, and nothing is saved
two cards for one day: both prepared, the first confirmed, the second → invalid with a duplicate problem
the remembered rate changes before confirm → stale (card A for 28 Nov with no rate reads ₹700; then a card for 27 Nov at ₹750 is saved; confirming A → stale)
cross, then confirm → crossed
undo 14 s after the save removes the entries and boardDays drops back; undo at 16 s → too_late; undo again → not_saved
undo of a fix card brings back what it replaced: a full day at e1 saved on its date, fixed to a half day 19 days later, then undone → e1's owed is the full day's again, and filterLog's row in effect for that date is a full day with lateByDays 0
undo of a removal card brings the entry back: a day removed, then undone → boardDays rises again, and filterLog shows the day in_effect
the card comes back after an undo: a day saved, then undone → undo returns an open card with the same text; confirming it saves the day again and boardDays rises; confirming the undone card again → undone, and nothing more is saved
the card that comes back after undoing a fix names the restored entry: confirming it → the half day is in effect again
a new employer exists only after confirm, and a crossed card leaves none
reopen after midnight: a card made at 23:50 IST on 28 Nov for that day; reopen at 00:10 IST on 29 Nov → its text starts with "कल" and its hash is new; confirm with the old hash → stale, with the new one → saved
a day saved 12 days after its date has lateByDays 12
verifyChain is ok after a run of saves
the database refuses `UPDATE entries` (the trigger)
tamper: `ALTER TABLE entries DISABLE TRIGGER entries_append_only`, change one row's body, then verifyChain → { ok: false, seq: that row }
```

`seed.test.ts`, after `seed(db, new Date("2026-11-27T12:00:00Z"))`:
```
Ramesh: boardDays(asOf "2026-11-27").count === 84; owed for शर्मा जी 370000, गुप्ता जी 0, विकास जी 0
Ramesh: exactly one entry has lateByDays above 7, and it is 12
Selvi: aggregatorDays for fy 2026-27 gives Swiggy 74, Zomato 51, total 125, enough true; fy 2025-26 gives Swiggy 30
verifyChain is ok for both workers
```
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `record.ts`, `readRecord`, `verifyChain` and the seed's entries.**
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS. Then delete `.data/pglite`, since Task 2's seed has no entries, and run `pnpm dev`: Home still says "नमस्ते, रमेश", and starting a second time adds nothing. Time `seedWorker` for Ramesh and for Selvi on PGlite and put both times in the task report, since every browser test and every first start pays them. A time over 1 s goes to the controller, who decides whether to batch the seed's saves.
- [ ] **Step 5: Commit:** `feat(record): cards, confirm, undo and the seeded record`.

---

### Task 8: The answer check and the card routes

**Files:**
- Create: `lib/engine/answer.ts`, `app/api/cards/route.ts`, `app/api/cards/confirm/route.ts`, `app/api/cards/undo/route.ts`, `app/api/cards/cross/route.ts`, `app/api/cards/reopen/route.ts`
- Modify: `lib/record/record.ts` (`confirm` takes an answer)
- Test: `lib/engine/answer.test.ts`; extend `lib/record/record.test.ts`

**Interfaces:**
- Consumes: `normalize` and `digitsIn` (Task 4), and the record (Task 7).
- Produces:

```ts
// answer.ts
export type Verdict = "yes" | "change" | "no" | "unclear" | "other";
export type AnswerCall = { cardId: string; verdict: Verdict; quote: string; numbers: number[] };
export type Heard = { text: string; at: number }; // the worker's own words from the SDK, ms since epoch
export type OpenCard = { id: string; say: string; numbers: number[]; openedAt: number };
export type AnswerWhy = "not_yes" | "wrong_card" | "no_quote" | "quote_not_heard" | "echo" | "number_mismatch";
export function checkAnswer(open: OpenCard, call: AnswerCall, heard: Heard[]): { save: true } | { save: false; why: AnswerWhy };
// record.ts, changed:
// confirm(db, workerId, { cardId, hash, answer?: { call: AnswerCall; heard: Heard[] } }, { now })
//   adds { ok: false; reason: "unclear"; why: AnswerWhy }
```

Rules (§7.2 as the owner set it on 27 Nov; no word lists):
- The verdict must be `yes`, and `call.cardId` must equal `open.id`. The browser passes its one open card, so a call about any other card is `wrong_card`.
- Only heard words with `at >= openedAt` count.
- **The quote.** After `normalize`, it isn't empty and appears in the heard words as whole words.
- **Echo.** If the quote, or all the heard words together, appear as whole words inside the normalised `say`, the answer is an echo.
- **Numbers.** Every number in `digitsIn` of the heard words, and every number the agent passed, must be in `open.numbers`.
- **On the server.** After the hash check, `confirm` runs `checkAnswer` with `{ id: card.id, say: card.say, numbers: card.numbers, openedAt: 0 }`; the browser sends only the words heard since the card opened. A failed check returns `unclear` with its `why`, and nothing is saved.

**Routes.** All of them are POST, with JSON in and out. Each one reads the clock once (`new Date()`) and passes it down. Malformed JSON gets a 400. The routes act on the slugged `ramesh` worker until Task 10 switches them to `currentWorker()`.
- `/api/cards`: the body is `CardInput & { source?: "hand" | "agent"; conversationId?: string; transcript?: string }`. It returns 200 `{ card }` or 422 `{ problems }`. With `?preview=1` it returns 200 `{ text, say }` or 422.
- `/api/cards/confirm`: `{ cardId, hash, answer? }` returns 200 `{ saved, undoUntil }` or 409 `{ reason, problems?, why? }`.
- `/api/cards/undo`: `{ cardId }` returns 200 `{ reversed, card? }` or 409 `{ reason }`.
- `/api/cards/cross`: `{ cardId }` returns 200 or 409.
- `/api/cards/reopen`: `{ cardId }` returns 200 `{ card }`, 409 or 422.

- [ ] **Step 1: Write the failing tests.**

`answer.test.ts`. The open card's `say` is "आज शर्मा जी के यहाँ पूरा दिन, सात सौ रुपये। लिख दूँ?", its numbers are [700, 28] and it opened at 1000. One `test` per line:
```
yes, quote "हाँ जी", heard "हाँ जी, लिख दो" at 1500 → save
yes, quote "haan ji sahi hai", heard "Haan ji, sahi hai!" at 1500 → save
yes, quote "हाँ", heard only at 900 → quote_not_heard
yes, quote "" → no_quote
yes, quote "लिख दूँ", heard "लिख दूँ" at 1500 → echo
yes, quote "शर्मा जी", heard "आज शर्मा जी के यहाँ पूरा दिन" at 1500 → echo
yes, quote "हाँ", heard "हाँ, 600 था" → number_mismatch
yes, quote "हाँ", heard "हाँ ७००" → save
yes, quote "हाँ", heard "हाँ", agent numbers [600] → number_mismatch
verdict change → not_yes; cardId "other" → wrong_card
yes, quote "जी", heard "जी" at 1500 → echo (the read-back says "शर्मा जी", so a bare "जी" gets asked again, or the worker taps)
```

Add to `record.test.ts`:
```
confirm with an answer whose quote wasn't heard → unclear, and nothing is saved
confirm with a good answer → saved
```
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `answer.ts`, the change to `confirm`, and the five routes.**
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS. Then, with `pnpm dev` running, POST a card for today at शर्मा जी to `/api/cards` and confirm it through `/api/cards/confirm`. Expected: 200 with one receipt. Then stop the server and delete `.data/pglite`, so the demo record goes back to the seed.
- [ ] **Step 5: Commit** `feat: answer check and card routes`, **then push** `origin build`.

---

### Task 9: App shell, Home, the dock and the demo switch

**Files:**
- Create: `lib/session.ts`, `lib/i18n.ts`, `app/api/demo/route.ts`, `app/api/test/worker/route.ts`, `components/top-bar.tsx`, `components/dock.tsx`, `components/everything-sheet.tsx`, `components/no-key-sheet.tsx`, `components/demo-banner.tsx`, `components/balance-card.tsx`, `components/day-strip.tsx`, `components/ledger-row.tsx`, `components/employer-chip.tsx`
- Modify: `app/layout.tsx`, `app/page.tsx`, `instrumentation.ts` (create the cookie secret)
- Test: `e2e/record.spec.ts`

**Interfaces:**
- Consumes: `readRecord`, the projections, `seedWorker`.
- Produces:
  - **`session.ts`.** `currentWorker(db: Db): Promise<Worker>` reads the cookie `dm_w`, which is `<workerId>.<sig>` with `sig` the base64url HMAC-SHA256 of the id. A missing, bad or unknown cookie gives the `ramesh` demo worker. `workerCookie(db: Db, workerId: string): Promise<string>` builds the cookie value. The secret is the `app_settings` row `cookie_secret`: 32 random bytes made at first start in `instrumentation.ts`, cached per process, and never written in the repo. It imports `next/headers`, so it stays outside `lib/engine`.
  - **`i18n.ts`.** `t(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string`, with `hi` and `en` objects. Tamil falls back to English until Phase 3. Each task adds its own keys.
  - **`/api/demo`.** POST `{ slug: "ramesh" | "selvi" }` sets `dm_w` (httpOnly, `sameSite: "lax"`, path `/`, one year).
  - **`/api/test/worker`.** It returns 404 when `NODE_ENV` is `production`. Otherwise, POST `{ as: "ramesh" | "selvi" | "empty" }` makes a fresh worker through `seedWorker` (no slug) and sets its cookie. Browser tests that read or change a worker's numbers start with it, so tests never share state. Phase 4's per-visitor copies reuse `seedWorker` the same way.
- **The layout.**
  - It sets `<html lang dir>` from the worker; `dir="rtl"` is only for Perso-Arabic scripts, and Phase 1 has none.
  - The top bar has the greeting and "सब कुछ" (Everything) on Home, and back plus the title on every other screen.
  - The dock sits fixed at the bottom with the safe-area padding. "लिखें" (Type) is on the start side, the 96 px mic "बात करें" (Talk) in the middle, and "हाथ से जोड़ें" (Add by hand), which opens hand entry, on the end side (§6.4).
  - With no key, Type and Talk open the no-key sheet; Phase 2 wires them. The layout checks key presence per request and passes down a boolean.
- **No-key sheet** (§6.5):
  - Hindi: "बात करने और टाइप करने के लिए ElevenLabs की key चाहिए, जो इस कॉपी में नहीं है। हाथ से जोड़ना और सारी स्क्रीन चलती हैं।" (बाकी is for money only, Task 12b.)
  - English: "Talking and typing to Daymark need a key that isn't set in this copy. Everything else works."
  - Then "key not set", the name `ELEVENLABS_API_KEY`, and the buttons "बंद करें" and "हाथ से जोड़ें".
- **Everything sheet:** Log, the pack's employer noun, and Board. Phase 3 adds the other screens.
- **Home** (the §6.5 row):
  - The greeting "नमस्ते, <first name>" and Everything.
  - On a demo worker, the demo banner with "दूसरा डेमो देखें", which posts to `/api/demo` with the other slug and refreshes. "अपना शुरू करें" waits for first run in Phase 3.
  - While a card waits, the banner "एक कार्ड आपके ✓ का इंतज़ार कर रहा है", which opens it through `reopen`.
  - The board line over this month's DayStrip:
    - construction: "बोर्ड: 84 / 90 दिन, 6 दिन और", becoming "बोर्ड: 90 / 90 दिन, गिनती पूरी" at 90 or more (बाकी is for money only, Task 12b);
    - gig: "प्लेटफ़ॉर्म दिन, इस साल: 125" in Hindi and "Platform days this year: 125" in English.
  - A BalanceCard for each employer, with "₹3,700 बाकी", "हिसाब पूरा" or "₹X ज़्यादा मिले", and that employer's DayStrip for the month.
  - The last five entries as LedgerRows.
  - The §6.6 empty states.
- **Components.** Each follows its design-system README and preview, with the same class names from `components.css`. Props are named after the data, such as `BalanceCard({ employer, balance, marks, lang })`. Leave out anything voice-specific until Phase 2.

- [ ] **Step 1: Write the failing tests** in `e2e/record.spec.ts`. Each test starts with `page.request.post("/api/test/worker", { data: { as } })`, except the demo switch, which starts with no cookie as the slugged Ramesh and changes nothing in the record.
```
Home shows Ramesh's record: "नमस्ते, रमेश"; "बोर्ड: 84 / 90 दिन, 6 दिन और"; शर्मा जी's card says "₹3,700 बाकी" and गुप्ता जी's "हिसाब पूरा"; five ledger rows; axe has no serious or critical violation
the demo switch: on a slugged demo, "दूसरा डेमो देखें" → "செல்வி" is on screen with "125"; switching back shows रमेश again
Talk with no key explains (skipped when /api/status reports a key): "बात करें" → a sheet with "key not set" and "ELEVENLABS_API_KEY"; Escape closes it and focus returns to the mic
```
- [ ] **Step 2: Run `pnpm e2e e2e/record.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the session, the strings, the routes, the components, the layout and Home.**
- [ ] **Step 4: Run `pnpm e2e`.** Expected: PASS, the smoke test included.
- [ ] **Step 5: Commit:** `feat: Home, the dock and the demo switch`.

---

### Task 10: Hand entry, the card and Undo

**Files:**
- Create: `components/hand-entry-sheet.tsx`, `components/card-flow.tsx`, `components/readback-card.tsx`
- Modify: `components/dock.tsx` ("हाथ से जोड़ें" opens hand entry), `app/page.tsx` (the waiting-card banner opens CardFlow), `lib/i18n.ts`, and the five card routes, which switch from the slugged Ramesh to `currentWorker()`
- Test: extend `e2e/record.spec.ts`

**Interfaces:**
- Consumes: the card routes (Task 8), and Home, the dock and `currentWorker()` (Task 9).
- Produces:
  - **`CardFlow({ card, lang, onClosed })`.** A client component that Phase 2's agent also uses.
    - It shows the ReadbackCard sheet: the text, the card's fields, a dashed `ink-3` underline on remembered values with the note "₹700 पिछली बार जैसा", any warnings, the 64 px tick "सही", the cross, and "बदलें", which goes back to the filled form.
    - The tick POSTs to `confirm` and is disabled while that's in flight. Success shows the toast "सहेज लिया" with "वापस लें" for 8 seconds. Undo POSTs to `undo` and the toast turns into "वापस ले लिया". If `undo` returns a card, it comes back on screen, waiting for its tick (spec line 986). If not, the sheet closes.
    - The cross POSTs to `cross` and goes back to the form under "क्या गलत है?".
    - A 409 `stale` POSTs to `reopen` and shows the new card.
    - Any other failure keeps the card on screen with "सहेजा नहीं गया। फिर से दबाइए।" (§6.6).
    - After a save or an undo, it calls `router.refresh()`.
  - **Speaking the card.** When the card opens, the phone's voice reads `card.say` (`speechSynthesis`, with `hi-IN`, `en-IN` or `ta-IN`), and a speaker button plays it again. It stays silent where the browser has no voice for the language.
  - **`HandEntrySheet({ worker, employers, rates, preset? })`**, with `rates: Record<string, number | null>` (each employer's `ratePaise` from `balances`) and `preset?: { fixOf?: Entry; kind?: BaseBody["kind"]; employerId?: string; range?: boolean }`.
    - The kind: काम, मिला, एडवांस or कटौती for construction; काम, मिला or कटौती for gig.
    - Employer chips plus "नया", which opens a name field.
    - `<input type="date">` with `max` set to today, and a "कई दिन" switch that adds a second date.
    - पूरा दिन, आधा दिन or घंटे.
    - The rate field shows the rate the card would remember, from validate's own lookup for that employer and person, and sends `rate` only when the worker changes it, so the card can say "पिछली बार जैसा".
    - An amount, or earnings for a platform day.
  - **The live preview.** Below the form, POST `/api/cards?preview=1` (debounced 300 ms) shows the card's text, or each field's problem next to that field, in words. "आगे" (Next, my word) POSTs to `/api/cards` and opens CardFlow. `preset` fills the form: `{ fixOf }` with an entry's values for a fix of it, `{ kind: "payment", employerId }` for "मिला लिखें", and `{ kind: "work", range: true }` for "छूटे दिन लिखें".
  - **Problem lines** go in `i18n.ts`, one per code. For example: `future_date` "आगे की तारीख नहीं लिख सकते"; `duplicate` "इस दिन का काम पहले से लिखा है", linked to that entry; `rate_required` "रोज़ कितना मिलता है?".
  - **Motion.** The card's fold and the sounds wait for the Phase 3 motion pass. The sheet and the toast use the design system's `--ease-drawer` timing, with reduced-motion versions.

- [ ] **Step 1: Write the failing tests:**
```
hand entry saves and Undo takes it back:
  हाथ से जोड़ें → शर्मा जी → today → पूरा दिन → the rate field shows 700 → the preview reads "आज शर्मा जी के यहाँ पूरा दिन, ₹700, पिछली बार जैसा। लिख दूँ?"
  → आगे → the card shows the same text → सही → toast "सहेज लिया" → Home shows "बोर्ड: 85 / 90 दिन, 5 दिन और" and शर्मा जी "₹4,400 बाकी"
  → वापस लें → "वापस ले लिया", and the card is back with its tick → close the sheet → "बोर्ड: 84 / 90 दिन, 6 दिन और", "₹3,700 बाकी", and the waiting-card banner lists the card
a typed amount is checked in place: हाथ से जोड़ें → मिला → amount "15OO" → the amount field says it isn't clear, and आगे stays disabled
tomorrow can't be picked: the date input's max is today's IST date
a double tap on सही saves once: two quick taps, then Home shows 85, not 86
```
- [ ] **Step 2: Run `pnpm e2e`.** Expected: FAIL.
- [ ] **Step 3: Implement the three components and wire them in.**
- [ ] **Step 4: Run `pnpm e2e`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat: hand entry, the read-back card and Undo`.

---

### Task 11: Log and the entry sheet

**Files:**
- Create: `app/log/page.tsx`, `components/entry-sheet.tsx`
- Modify: `components/ledger-row.tsx` (labels), `lib/i18n.ts`
- Test: extend `e2e/record.spec.ts`

**Interfaces:**
- Consumes: `filterLog` (Task 6), and CardFlow and HandEntrySheet (Task 10).
- Produces:
  - **The Log** (the §6.5 row).
    - Rows come from `filterLog`, grouped by date under sticky `dateLabel` headers.
    - Each row shows the employer, the kind as an icon and a word, and the amount or days.
    - Its labels: "देर से लिखा" when the entry is more than 7 days late; "एजेंट को बताया" when the source is the agent; "सुधारा" struck through and linked to the fix; and "हटाया" with the reason.
    - The filters live in the URL as `employer`, `kind`, `month` and `q`: employer chips, kind tabs (सब, काम, मिला, एडवांस, कटौती), a month `<select>` of the months that have entries, and a search field. The agent's `open_screen` reuses these parameters in Phase 2.
    - The empty state is §6.6's line when the key is set. With no key, it's "अभी कुछ नहीं लिखा। हाथ से जोड़ें दबाकर पहला दिन लिखिए।" (my wording).
  - **The entry sheet** at `/log?entry=<seq>`. It adds a history entry, so back closes the sheet first.
    - It shows the entry's sentence from `sentence` (Task 5).
    - Then the server time in IST (for example "27 नवंबर, शाम 7:04"), the receipt code, where it came from (हाथ से, एजेंट or डेमो, with the transcript and conversation id for the agent's entries), how many days late it was saved, and its history: each version, oldest first, with its receipt.
    - Its actions:
      - "सुधारें" opens hand entry with a fix preset;
      - "हटाएँ" offers the reason chips "गलती से लिखा", "दो बार लिखा" and "और कुछ" (with a text field), which make a removal card.

- [ ] **Step 1: Write the failing tests:**
```
Log filters and labels: /log?employer=<शर्मा जी's id> shows only Sharma rows; the late seeded entry says "देर से लिखा"; with no filter, the removed विकास जी day says "हटाया" with "गलती से लिखा"
fixing from the entry sheet: save today's Sharma day as in Task 10, open it from the Log → सुधारें → आधा दिन → आगे
  → the card reads "पहले: आज शर्मा जी के यहाँ पूरा दिन, ₹700। अब: आज शर्मा जी के यहाँ आधा दिन, ₹700। बदल दूँ?" → सही
  → the old row is struck through, the new row says आधा दिन, and Home shows शर्मा जी "₹4,050 बाकी"
back closes the entry sheet first: open an entry, go back → still on /log with the sheet closed
undo after a fix: save today's Sharma day, fix it to आधा दिन as above, then वापस लें on the fix's toast and close the card that comes back → the Log's row in effect says पूरा दिन, and Home shows शर्मा जी "₹4,400 बाकी"
undo after a removal: save today's Sharma day, open it → हटाएँ → "दो बार लिखा" → सही → वापस लें → close the card that comes back → the day is back in the Log, and Home shows "₹4,400 बाकी"
```
- [ ] **Step 2: Run `pnpm e2e`.** Expected: FAIL.
- [ ] **Step 3: Implement the Log and the entry sheet.**
- [ ] **Step 4: Run `pnpm e2e`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat: Log and the entry sheet with fix and remove`.

---

### Task 12: Employers, an employer, Board, and the empty worker

**Files:**
- Create: `app/employers/page.tsx`, `app/employer/[id]/page.tsx`, `app/board/page.tsx`, `app/api/employers/route.ts`, `app/api/employers/[id]/route.ts`, `components/employer-sheet.tsx`
- Modify: `lib/record/record.ts` (add `addEmployer` and `editEmployer`), `lib/i18n.ts`
- Test: extend `e2e/record.spec.ts`

**Interfaces:**
- Consumes: `balances`, `boardDays`, `aggregatorDays` and `monthMarks` (Task 6), and HandEntrySheet (Task 10).
- Produces:
  - **The employer functions.**
    - `addEmployer(db: Db, workerId: string, input: unknown): Promise<{ ok: true; employer: Employer } | { ok: false; problems: Problem[] }>`.
    - `editEmployer(db: Db, workerId: string, id: string, input: unknown): Promise<{ ok: true; employer: Employer } | { ok: false; problems: Problem[] }>`.
    - Limits: a name of 1 to 60 characters; at most 10 other names of up to 60 characters each; a phone of digits, `+` and spaces, up to 20 characters; a site of up to 80 characters. A bad name is `name_invalid` and any other limit is `bad_input`, each with its `field`. A name or other name that matches another employer's name or other names under `normalize` is `name_taken` ("यह नाम पहले से है"), so a `newName` always finds one employer.
    - Employers are profile data, not the record, so the sheet's save button is the yes (my call).
  - **Employers** (the §6.5 row).
    - The total owed by everyone ("कुल बाकी ₹3,700").
    - Then each employer with their other names, phone, site, what they owe and the last payment.
    - A button named with the pack's noun, such as "ठेकेदार जोड़ें", opens EmployerSheet.
    - The title is the pack's noun. The empty state is "पहला ठेकेदार जोड़ें".
  - **An employer.**
    - Owed, paid, days, rate and the last payment.
    - A paid-and-owed bar, drawn only when there's something to draw.
    - "यह कैसे बना" opens into one line per rate period ("8 पूरे दिन × ₹700 = ₹5,600"), then the payments, advances and deductions taken off, ending on the owed figure.
    - Its actions:
      - "मिला लिखें" opens hand entry with a payment preset;
      - "कॉल करें" is a `tel:` link, shown only when there's a phone number;
      - "बदलें" opens EmployerSheet;
      - "लॉग में देखें" goes to `/log?employer=<id>`.
    - A platform shows earnings and days in place of owed.
  - **Board, construction** (the §6.5 row).
    - The count against 90, with the window's dates ("27 नवंबर 2025 से 27 नवंबर 2026") and twelve monthly DayStrips.
    - The board's conditions, under "बोर्ड की शर्तें". Each has its own mark, a Phosphor icon with a word (हाँ, नहीं or पता नहीं), and no line gives a verdict for the whole:
      - age 18 to 60, once the date of birth is known ("उम्र 38");
      - the 90 days;
      - days at sites that may not count, from `notCounted` ("विकास जी (घर का काम): 4 दिन, शायद न गिने जाएँ (CoSS s.2(6))");
      - membership of another board, shown as "पता नहीं" until Phase 3 asks.
    - The conditions end on "CSC, बोर्ड या 14434 पर पक्का कर लें।"
    - "छूटे दिन लिखें" opens hand entry in range mode. The board pack button arrives in Phase 3.
    - At zero, it says "हर लिखा हुआ दिन यहाँ गिना जाएगा।".
  - **Board, gig.**
    - Each platform's days this financial year against 90, and the total against 120.
    - The note "नियम पिछले वित्त वर्ष की गिनती देखता है" (the rule looks at last financial year's count).
    - Last year's count.
    - It states the counts against the thresholds and never says the worker is eligible or will get anything (§9).

- [ ] **Step 1: Write the failing tests:**
```
an employer's sum adds up: /employer/<शर्मा जी> shows "₹3,700 बाकी"; open "यह कैसे बना" → the ₹ figures listed add up to ₹3,700
Board for Ramesh: /board shows "84 / 90", twelve month strips, and विकास जी among the days that may not count, under "बोर्ड की शर्तें" and ending on "CSC, बोर्ड या 14434 पर पक्का कर लें।"; no text on the page matches /पात्र|eligible/i
Board for Selvi: Swiggy 74, Zomato 51, total 125, and "नियम पिछले वित्त वर्ष की गिनती देखता है"
an empty worker sees teaching empty states: as "empty", Home, /log, /employers and /board each show their §6.6 line; no page's text contains "NaN" or "undefined"; axe has no serious or critical violation
adding an employer: /employers → ठेकेदार जोड़ें → "वर्मा जी" → save → listed with "हिसाब पूरा"
a taken name is refused: /employers → ठेकेदार जोड़ें → "शर्मा जी" → save → the name field says "यह नाम पहले से है", and the list doesn't grow
```
- [ ] **Step 2: Run `pnpm e2e`.** Expected: FAIL.
- [ ] **Step 3: Implement the three screens, the sheet, the routes and the two record functions.**
- [ ] **Step 4: Run `pnpm e2e`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat: employers, balances and the board tracker`.

---

### Task 12b: Words, bright sun and the trust line

These come from the 28 Nov pain-point audit (`docs/research/pain-points.md`). Tasks 9 and 10 shipped before the words above changed, so this task brings their code and tests up to the text. Task 12 is built with its new words already.

**Files:**
- Create: `components/trust-line.tsx`, `lib/i18n.words.test.ts`, `lib/contrast.test.ts`
- Modify: `lib/i18n.ts`, `app/globals.css` (the light theme's tokens only), `app/components.css` (`.dm-day`), `e2e/record.spec.ts`

**Interfaces:**
- Consumes: `t` and the tables in `lib/i18n.ts`; the tokens in `app/globals.css`.
- Produces:
  - **The words.**
    - Home's board line is "बोर्ड: {count} / 90 दिन, {left} दिन और", in English "Board: {count} / 90 days, {left} to go". बाकी now means money owed and nothing else.
    - The no-key sheet's Hindi ends "हाथ से जोड़ना और सारी स्क्रीन चलती हैं।"
    - Tasks 9 and 10's tests change with them.
  - **`TrustLine({ lang })`** and its key `trustLine`: a Phosphor `ShieldCheck` and "Daymark इसे किसी को नहीं भेजता। किसे दिखाना है, यह आप तय करते हैं।" In English: "Daymark doesn't send this to anyone. You decide who sees it." For plan 03's Tamil table: "Daymark இதை யாருக்கும் அனுப்பாது. யாரிடம் காட்டுவது என்பதை நீங்களே முடிவு செய்கிறீர்கள்."
    - Plan 03's Tasks 2 and 4 mount it on the board pack and the Self Declaration review.
    - Plan 04's first run shows it on the welcome step. That's one line in plan 04 Task 10's `components/first-run/welcome.tsx`, which the controller adds when that task runs.
    - No copy anywhere says that no one sees the record.
  - **Bright sun**, in the light theme only. The dark theme stays as it is.
    - Body text is 7:1 or more: `--ink` and `--ink-2` on `--canvas`, `--surface` and `--sunken`, and each `--tint-N-fg` on its `--tint-N-bg`.
    - DayStrip marks, and the borders that show where a control is, are 3:1 or more (WCAG 1.4.11): `--ink-3` on the three backgrounds, and each mark's colour on `--sunken`, the strip's background. Daymark's own controls already draw their borders in `--ink-3`.
    - Coloured text (`--paid`, `--gap` and `--signal`, on the three backgrounds and on their own `-soft` backgrounds) and the primary button's label (`--on-signal` on `--signal`) keep 4.5:1, since they're short and bold and 7:1 would need much darker brand colours (my call). They're at 5.01:1 or more today, and the label at 5.65:1.
    - Measured today: `--ink-2` is 6.79:1 on canvas and 6.26:1 on sunken, `--ink-3` is 2.95:1 on sunken, tints 1 and 4 are 6.55:1 and 6.68:1, and an unworked day, drawn in `--hairline`, is 1.16:1.
    - The fix lowers lightness only and keeps each hue, so the look stays. An unworked day takes `--ink-3`.
    - `.dm-day` is 8 px wide with a 4 px radius. A month strip wraps by week, so Home still fits a 360 px screen.

- [ ] **Step 1: Write the failing tests:**
```
lib/i18n.words.test.ts
  "no Hindi or English string uses a banned word": none of proof, certificate, legal, guaranteed, "you will get", entitled, eligible, सबूत, प्रमाण, कानूनी, गारंटी, हक़दार, पात्र, मिलेगा or मिलेगी is in lib/i18n.ts's hi or en, an official form's name aside. This list stands in until plan 03 Task 0's `bannedIn`, which owns it from then on.
  "बाकी is only for money": every key whose hi value holds बाकी is in the test's MONEY_KEYS list, and each of those holds ₹ or an amount placeholder
  "Home's board line counts the days left": with count 84 and left 6 it reads "बोर्ड: 84 / 90 दिन, 6 दिन और"
  "the trust line never says no one sees the record": trustLine in hi and en matches neither /कोई नहीं देख/ nor /no one (sees|can see)/i
lib/contrast.test.ts (it reads the :root block of app/globals.css)
  "the ratio follows WCAG": #767676 on #ffffff is 4.54, and black on white is 21
  "body text is 7:1 or more in the light theme": ink and ink-2 on canvas, surface and sunken; each tint's fg on its bg
  "marks and edges are 3:1 or more": ink-3 on canvas, surface and sunken; the worked, paid, gap, today and unworked colours on sunken
  "coloured text and the primary label are 4.5:1 or more": paid, gap and signal on canvas, surface, sunken and their -soft backgrounds; on-signal on signal
e2e/record.spec.ts
  Tasks 9 and 10's journeys expect "6 दिन और" and "5 दिन और"
  the DayStrip's marks are 8 px wide and Home fits 360 px: a .dm-day is 8 px wide; at a 360 px viewport the page's scrollWidth is at most 360
```
- [ ] **Step 2: Run `pnpm test; pnpm e2e`.** Expected: FAIL. The board line still says बाकी, and the contrast test names the tokens measured above.
- [ ] **Step 3: Change the strings, add `TrustLine`, darken the tokens and widen the marks.**
- [ ] **Step 4: Run `pnpm test; pnpm e2e`.** Expected: PASS, with axe's colour-contrast rule still clean.
- [ ] **Step 5: Commit:** `feat: plain words for days left, the trust line, and contrast for bright sun`.

---

### Task 13: The service worker

An installed Daymark should open with no network and show the record it last loaded. Installing needs only Task 9's manifest and HTTPS (Next's bundled guide, `node_modules/next/dist/docs/01-app/02-guides/progressive-web-apps.md`, lines 592 to 597), so this task adds the offline part alone. It isn't a Phase 1 exit criterion. If the ElevenLabs key has arrived by then, the Phase 2 spike goes first.

**Files:**
- Create: `public/sw.js`, the client component that registers it, `e2e/offline.spec.ts`
- Modify: `app/layout.tsx`, `next.config.ts`, `playwright.config.ts`

**Interfaces:**
- Consumes: Task 9's manifest, whose `start_url` is "/?src=app", and the app shell.
- Produces: nothing other code calls. When Phase 3's Privacy screen deletes the record, it also clears this worker's caches.

The rules:
- `public/sw.js` is written by hand, with no library. A client component registers it, in production builds only.
- It handles two kinds of request:
  - A page navigation (`request.mode === "navigate"`) outside `/api/` tries the network first, stores a copy of each 200 response, and falls back to that copy when the network fails.
  - `/_next/static/*` is served from the cache first, and again only 200 responses are stored.
- Every other request goes to the network untouched: `/api/*`, RSC payload fetches, and anything that isn't a GET.
- Call `skipWaiting()` on install and `clients.claim()` on activate, so a fix reaches an installed app on submission day. The cache name carries a version, and activation deletes every cache with another name.
- `next.config.ts` serves `/sw.js` with the three headers the guide gives it: Content-Type, Cache-Control and Content-Security-Policy (lines 664 to 666).
- No offline page and no offline copy yet. Both belong to Phase 3's offline state (spec §6.6).
- Every other browser test runs with `serviceWorkers: "block"`. Check that option in the installed Playwright types.
- The worker registers only in a production build, and a local `pnpm e2e` runs `pnpm dev`. So this spec runs against a production server: the container in CI (through `BASE_URL`), or locally `pnpm build`, `pnpm start` and `pnpm e2e` with `BASE_URL=http://localhost:3000`.

- [ ] **Step 1: Write the failing test:**
```
the installed app opens offline: open /?src=app online, go offline, open /?src=app again → the page still shows रमेश
```
An installed app opened offline requests its `start_url` exactly, which is why the test opens "/?src=app" and not "/".
- [ ] **Step 2: Run the spec against a production server.** Expected: FAIL.
- [ ] **Step 3: Write `public/sw.js`, its register component, the headers and the Playwright option.**
- [ ] **Step 4: Run the spec again, then the whole `pnpm e2e`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat: a service worker so the installed app opens offline`.

---

### Task 14: Hand entries kept on the phone (B26)

Many sites have no signal. A hand entry made there stays on the phone and goes up when the network comes back. Only hand entry works this way, because the agent's cards need the network.

**Files:**
- Create: `lib/outbox.ts`, `lib/outbox.test.ts`, `components/outbox-sender.tsx`, `components/outbox-sheet.tsx`, `e2e/outbox.spec.ts`
- Modify: `components/hand-entry-sheet.tsx`, `app/page.tsx` (the banner), `app/layout.tsx` (one mount of `OutboxSender`), `app/api/cards/route.ts`, `lib/record/record.ts` and `lib/record/record.test.ts` (`clientKey`), `lib/i18n.ts`
- No migration: `cards.clientKey` and its unique index come in plan 03's Task 0.

**Interfaces:**
- Consumes: HandEntrySheet and CardFlow (Task 10), Home's waiting-card banner (Task 9), and `prepare` with `POST /api/cards` (Tasks 7 and 8).
- Produces:
  - **`lib/outbox.ts`**, pure, with the storage passed in so the tests can use a plain object:
    - `type Kept = { clientKey: string; mark: string; input: CardInput; keptAt: string; problems?: Problem[] }`. `clientKey` comes from `crypto.randomUUID()`. `mark` is `sha256Hex(worker.id).slice(0, 12)`, passed down by the layout, the same mark plan 04's `OfflineGuard` uses.
    - `keep(store, mark, input): { ok: true; item: Kept } | { ok: false; reason: "full" | "no_storage" }`, with 50 items at most.
    - `kept(store, mark): Kept[]` lists only this worker's items, so a demo switch or a restore never sends one worker's entry as another's.
    - `drop(store, clientKey)` and `setProblems(store, clientKey, problems)`.
    - The store is `localStorage` under `dm_outbox`, with every read and write in try/catch.
  - **The server.** `POST /api/cards` takes an optional `clientKey` in the uuid shape. When this worker already has a card with that key, `prepare` returns it instead of making another, and the unique index settles a race. So a resend never makes a second card, and `confirm` already saves once.
  - **Hand entry with no network.** When `navigator.onLine` is false, or the preview's POST fails on the network:
    - the preview reads "नेट नहीं है। एंट्री फ़ोन पर रख सकते हैं, नेट आते ही कार्ड बनेगा।";
    - "आगे" becomes "फ़ोन पर रखें", which keeps the form's `CardInput` and closes the sheet with the toast "फ़ोन पर रखा है";
    - the fields are checked when the card is made, since `validate` runs on the server.
  - **Sending.** `OutboxSender` sends this worker's items one at a time on the `online` event and when the app opens.
    - A 200 drops the item. Its card then waits for the tick like any other: the waiting-card banner shows it, and nothing saves without the tick.
    - A 422 keeps the item with its problems. A network failure keeps it as it was.
  - **Home.** Above the waiting-card banner: "{n} एंट्री फ़ोन पर रखी हैं" ("1 एंट्री फ़ोन पर रखी है" for one) and "नेट आते ही भेज देंगे".
    - A tap opens `OutboxSheet`. Each item is a row with its employer, its date in words and its kind, the label "फ़ोन पर रखा है", and a 48 px "हटाएँ".
    - An item with problems reads "सुधार चाहिए". A tap opens hand entry filled with it, each problem beside its field, and sending it again keeps the same `clientKey`.
  - **Dates.** The entry keeps the date the worker chose, and the tick gives it its place in the chain, as for every entry. The late label counts from when the card reaches the server, because the phone's clock isn't trusted. An item kept on the phone for more than 7 days is labelled late.
  - **Opening offline.** An installed app opens with no network once plan 04's Task 1 (Phase 1's Task 13) caches the last Home, and hand entry works from that copy. This task adds no cache of its own.

- [ ] **Step 1: Write the failing tests:**
```
lib/outbox.test.ts
  "a kept item has a client key and the worker's mark"
  "only this worker's items are listed": items kept under mark A aren't in kept(store, "B")
  "the 51st item is refused": full
  "storage that throws keeps nothing and says so": no_storage
lib/record/record.test.ts
  "the same clientKey twice makes one card": prepare twice → the same card id, and one open card
  "the same clientKey from another worker is a separate card"
e2e/outbox.spec.ts
  an entry made offline waits on the phone, then becomes a card: setOffline(true) → हाथ से जोड़ें → शर्मा जी → today → पूरा दिन → the preview reads "नेट नहीं है" → फ़ोन पर रखें → "फ़ोन पर रखा है" → Home shows "1 एंट्री फ़ोन पर रखी है" → setOffline(false) → "एक कार्ड आपके ✓ का इंतज़ार कर रहा है" → सही → "बोर्ड: 85 / 90 दिन, 5 दिन और"
  a resend saves once: the first POST /api/cards reaches the server but its answer is dropped → the sender tries again → one waiting card; after सही, Home shows 85, not 86
  an item the server refuses comes back to be fixed: keep a Sharma day offline for a date the seed already has → reconnect → "सुधार चाहिए" → tap → hand entry shows "इस दिन का काम पहले से लिखा है"
```
- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/outbox.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the outbox, the key on the card route, hand entry's offline state, the sender, Home's banner and the sheet.**
- [ ] **Step 4: Run `pnpm test; pnpm e2e`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat: hand entries kept on the phone and sent when the network returns`.

---

### Phase 1 exit (controller)

The exit doesn't wait for Task 14, which waits on plan 03's Task 0.

- [ ] `pnpm typecheck`, `pnpm test` and `pnpm e2e` pass locally, and `pnpm build` passes with no `.env`.
- [ ] Push `build`. CI's `test` and `compose` jobs pass.
- [ ] §7.2's `prepare_entry` parameters and `CardInput` are one shape, since Phase 2 depends on it.
- [ ] At this milestone, run `git switch main`, `git merge --ff-only build` and `git push origin main`, then switch back to `build`.
- [ ] Run Lighthouse's mobile audit and a CPU-throttled performance trace of Home and Log against a local production build. No live URL is fetched for this.
- [ ] On the owner's Android phone, check each animated part's frame rate, and simplify any effect that drops frames before the video is recorded (spec line 684).
- [ ] Over HTTPS on the owner's phone, install the app and open it from the home screen. After Task 13, open it again offline. This runs against the live deploy unless the phone-test setup already serves HTTPS.
