# Daymark Phase 3: Board Pack, Gig Pack, Documents and Privacy. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the never-cut features that need no ElevenLabs key, in demo order: Delhi's board pack and its PDFs (the 1:25 beat), the gig pack in Tamil (the 2:15 beat), Documents (B21) and the core of Privacy (B16). The general pack for every other state comes last. The rest of the master plan's Phase 3 is in the third planner's plan.

**Architecture:** Pure functions in `lib/engine` turn the record and the worker's answers into a pack view, a review and frozen document models. `lib/record` saves answers, documents, consents and deletions. Every PDF is an HTML page at `/documents/[id]` with print CSS. The phone's own print dialog saves it, so the browser shapes Devanagari and Tamil with the Anek fonts the build already self-hosts. Wherever the spec says "by voice", this plan builds the screen, the data and one typed server function, listed in "Interfaces for Phase 2". Tasks run in parallel git worktrees after a shared Task 0.

**Tech Stack:** As in Phase 1: Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3, drizzle-orm 0.45.4 on PGlite 0.5.16 and Postgres 17, motion 14.14.0, Phosphor 2.1.10, Playwright 1.65.1 with axe 4.14.1. No new dependency.

**Spec:** `docs/superpowers/specs/2026-11-27-daymark-round2-design.md`, mainly §5.1 to §5.5, §6.1 (B11, B12, B14, B16, B21), §6.4 to §6.6, §6.9, §6.10, §7.1 to §7.3, §8.4, §8.5, §9, §10.1 and §11. Field lists come from `docs/research/round2-official-routes.md` §1, but its official wording carries banned words, so copy product text from this plan, never from that file.

**Why there's no PDF library.** §8.4 makes documents HTML pages with print CSS. A server-made PDF would need its own shaping engine to get conjuncts and matras right, plus embedded fonts. The browser already does both. `next/font/google` downloads the Anek fonts at build time, so the standalone build and the Docker image serve them from the app itself, with no call to Google at runtime. In tests, `page.pdf()` goes through Chromium's own print path.

## Running in parallel

Each task runs in its own worktree. A task depends on another only where it calls code that task writes.

| Task | Hours | Wave | Needs | Shared files it edits |
|---|---|---|---|---|
| 0 Shared base | 2.75 | 0 | Phase 1 Tasks 11 and 12 merged | `lib/i18n.ts`, `lib/db/schema.ts` (and the one generated migration), `lib/http.ts`, `lib/session.ts`, `components/card-flow.tsx`, `components/everything-sheet.tsx`, `app/api/test/worker/route.ts`, `e2e/helpers.ts`, `playwright.config.ts`, `components.json` and the three copied UI parts |
| 1 The A4 page and the full record | 2 | 1 | 0 | none |
| 2 Delhi pack: the copy sheet | 2.5 | 1 | 0 (its PDF only renders once 1 merges), and plan 01's Task 12b for the trust line | `app/board/page.tsx`, `lib/record/seed.ts` |
| 3 Who signs, the pages to sign, the age affidavit | 2 | 2 | 1, 2 | `components/board-pack.tsx` and `lib/record/board-docs.ts` (both Task 2's) |
| 4 The Self Declaration review | 2 | 2 | 1, 2 | none |
| 5 The gig pack in Tamil | 2 | 1 | 0 | `lib/i18n.ts` (three lines), `lib/engine/readback.ts`, `lib/engine/dates.ts`, `components/hand-entry-sheet.tsx`, `components/readback-card.tsx`, `components/card-flow.tsx` |
| 6 The Documents screen | 1.5 | 2 | 1, 2 (`boardPackFor`) | none |
| 7 The core of Privacy | 2 | 2 | 1 | `app/layout.tsx`, `instrumentation.ts`, `lib/session.ts`, `app/api/cards/confirm/route.ts` |
| 8 The general pack for other states | 2 | 3 | 2, 3, 4 | `lib/packs/board.ts` (one line, Task 2's) |
| 9 The restore code (B24) | 1.5 | 3 | 0, 7 | `app/privacy/page.tsx` (one row, Task 7's) |
| 10 Co-worker references (B25) | 1.25 | 3 | 0, 4, Phase 1 Task 12 | `app/employer/[id]/page.tsx` (one mount), and Task 4's `lib/engine/declaration.ts`, `lib/record/declaration.ts` and `app/board/pack/declaration/page.tsx` (one block each) |

Total: 21.5 implementer-hours. The longest chain is 0, 2, 3 or 4, then 8, about 9 hours. Task 0 is the riskiest: every wave waits on it, and the other plans reuse it. No two tasks in the same wave edit the same file. Tasks 9 and 10 are 28 Nov additions and come after the video's beats. If time runs short, Task 10 is cut first, then plan 01's outbox, then Task 9 (spec §11).

- **Migrations.** Only Task 0 runs `pnpm db:generate`. Two worktrees that each generate a migration both write index 2 into `drizzle/meta/_journal.json`. The other plans share this hazard: a plan that needs a table either adds it to Task 0 before Task 0 runs, or generates its own migration after Task 0 merges. Task 0 carries the schema for the 28 Nov additions (Tasks 9 and 10 here, plan 02's Task 15, plan 01's Task 14), so none of them generates one.
- **Copied UI parts.** Only Task 0 runs the shadcn CLI, so `package.json`, the lockfile and `components.json` change in one worktree. No later task runs it.
- **Ports.** Playwright reuses any server already on its port, so two worktrees on port 3000 would test each other's code. After Task 0, each worktree runs its tests on its own port, for example `$env:PORT = "3102"; pnpm e2e`.
- **Strings.** Each task writes only to its own `lib/i18n/<file>.ts`, which Task 0 creates and wires. No feature task opens the table in `lib/i18n.ts`, except Task 5's three lines.
- **e2e.** Each task's journeys go in their own spec file, named in the task.

## Global Constraints

Every rule in plan 01's Global Constraints still binds. The ones these tasks lean on, copied:

- Exact versions; `"type": "module"`; tsconfig `strict`, `allowImportingTsExtensions`, `verbatimModuleSyntax`, `erasableSyntaxOnly`.
- Engine and record tests run under `node --test`: relative `.ts` imports, `import type` for types, no `@/` aliases, and no `next/*` in `lib/engine`, `lib/db` or `lib/record`. No module reads an environment variable when it loads.
- `now: Date` is injected and "today" is the Asia/Kolkata date. Money is integer paise.
- `lib/engine` never imports `lib/db` or `lib/record`. Outside `lib/db`, only `lib/record` imports the schema. Drizzle's query builder, not `db.execute`.
- The record is append-only: a fix, a removal and an Undo are new entries, and the trigger refuses UPDATE. A card saves only through `confirm()`. `LATE_AFTER_DAYS = 7`. A receipt code is the first 8 hex characters of an entry's hash.
- Profile data (employers, and in this plan the pack answers) saves on its own button: the sheet's save button is the yes.
- Pages that read the database call `await connection()`. No `NEXT_PUBLIC_` variables. A Boolean such as `hasKey` is the most that leaves the server.
- Copy: §6.7's words win; "आप"; digits on screen; ₹ with Indian grouping; dates like "शनिवार, 28 नवंबर"; no em or en dashes in UI strings.
- Design: targets of 48, 64 and 96 px with 8 px between; logical CSS properties; Phosphor icons only; a reduced-motion version of every animation; transform and opacity only; `MotionConfig reducedMotion="user"`; nothing loops unless something is live. No middle-dot meta strings, hero-metric templates, identical card grids, uppercase eyebrows, emoji, purple gradients or glowing orbs.
- `<html lang>` is the language the strings are actually in.
- Never ask for, show or store Aadhaar or bank numbers.
- Executors don't run git. The controller commits by explicit path, and commit messages end with the session's two attribution lines. The shell is PowerShell. There's no local Docker, so CI checks the compose start.
- `.superpowers/quality-skills.md` heads every task below. The implementer and the reviewer read it before the task starts and work with the skills and live docs it names.

**Security rules S1 to S18**, copied verbatim from the security audit (its file is gitignored). They apply to every task.

- S1. A state-changing route handler does these in order: `sameOrigin(request)` (403 for a foreign Origin or `Sec-Fetch-Site: cross-site`; an absent Origin passes); the body through `readJsonObject`; the worker from `currentWorker()` only; then every query scoped by that worker's id, the way `cardRow` does it. A worker id never comes from the body, the query string or a header.
- S2. A Server Action, if used, does the same without `readJsonObject`: `serverActions.bodySizeLimit: "32kb"`, `allowedOrigins` left unset, `currentWorker()` inside the action, every argument validated, and a DTO returned.
- S3. Only POST changes state. GET handlers, pages and layouts never write. The seed in `instrumentation.ts` at startup is the one exception.
- S4. Every value from the client is bounded where it comes in. Strings have a length cap, pass `isStorable`, and contain no Bidi_Control or C0/C1 control character (ZWJ and ZWNJ are allowed). Arrays have a count cap, numbers a range, enums their list. Counts per worker (open cards, employers, bodies per card) have caps too.
- S5. The server sets provenance and identity: `source`, `conversationId`, `transcript`, `workerId` and every timestamp. Until Phase 2, `source` is `"hand"`.
- S6. A client component gets a DTO holding only what it renders, never a database row. Check: no `"use client"` file takes `Employer`, `Worker` or a row type as a prop without `Pick`.
- S7. `import "server-only"` goes in `lib/session.ts`, `lib/db/client.ts` and the module that mints ElevenLabs tokens. A module that a unit test or a `pnpm` script imports at runtime goes without it.
- S8. No `NEXT_PUBLIC_` variables. No secret in a response, a client prop, a log line or an error. A Boolean such as `hasKey` is the most that leaves the server. Check: one e2e run with `ELEVENLABS_API_KEY` set to a canary string asserts that no response contains it.
- S9. No raw SQL outside `lib/db/testing.ts`: no `.unsafe(` and no `sql.raw(`. Values go only through drizzle's builder or bound `sql` template parameters.
- S10. No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function`. Record text, the worker's words and the agent's replies render as React text, never as HTML or Markdown links. No `href` is built from record text, and a `tel:` link takes digits and `+` only.
- S11. Errors answer with a reason code (`{ reason: "…" }`), never `err.message` or a stack trace. Logs carry ids and reason codes, never names, phone numbers, amounts, notes or transcripts.
- S12. Cookies are `httpOnly`, `sameSite: "lax"`, `path: "/"`, with a bounded `maxAge` and a versioned signed value. They get `secure` and the `__Host-` prefix whenever the request is HTTPS, decided by the protocol, not NODE_ENV. Any other cookie is untrusted input.
- S13. Anything a stranger can call in a loop has caps in code and a firewall rule keyed by IP. Anything that spends money also needs a valid session with no demo fallback, a per-device daily count, an app-wide daily cap and the provider's own limits.
- S14. Test routes live under `app/api/test/` and answer only when `NODE_ENV !== "production"` or `DAYMARK_TEST_ROUTES === "1"`. CI's compose job keeps asserting 404 for every test route.
- S15. A route never returns a fetched `Response` unchanged. It copies the fields it needs into a new `Response.json`. `next` stays at 16.4.5 or later, and `react` and `react-dom` at 19.3.1 or later.
- S16. Any new origin (fetch, WebSocket, media, worklet, font) joins the CSP in the same change, in Report-Only first.
- S17. For the agent, the worker's words and the record's text are data. A tool result carries record text only in labelled fields next to a `say` written by code. No tool saves, changes, sends or deletes anything without the worker's tap or an answer that `checkAnswer` passes, and every tool argument goes through the validators hand entry uses.
- S18. Surfaces already planned: the service worker never caches `/api/*`, skips any `no-store` response, and clears every cache when the worker cookie changes, on sign-out and on delete; the CSV export quotes cells and guards against formula injection, sends `Content-Disposition: attachment` and `Cache-Control: no-store`, and needs a valid session; delete is a POST that follows S1 and needs a valid session, never the demo fallback, keeps the spec's two steps and 7-day wait, and deletes the worker's ElevenLabs conversations along with the record; the employer routes look up an id with `and(eq(employers.id, id), eq(employers.workerId, worker.id))`.

**Added by this plan**

- **Strings.** Each `lib/i18n/<file>.ts` exports `hi` (`satisfies Record<string, Message>`), `en: Record<keyof typeof hi, Message>` and `ta: Record<keyof typeof hi, Message>`. Every key starts with the file's prefix. The Tamil is Claude's translation until the Tamil speaker's check (B15). When that check changes a Tamil string a test quotes, the test changes with it.
- **Documents.** Code writes every document (§9). A saved document is never changed. It carries the record's last receipt code at the moment it was made, and every page carries the footer. Delhi pages carry the "as of" line, and general pages carry the general-version line.
- **Source tags.** Every value on the pack and its pages has one: "आपके रिकॉर्ड से" (from your record), "आपने कहा" (you said) or "पोर्टल पर भरें" (fill on the portal).
- **Numbers that look like Aadhaar or a bank account.** An answer holding a run of 12 or more digits, once spaces and hyphens are taken out, is refused and never stored.
- **Words.** §9's wording bans, as plan 01's Global Constraints list them, cover all product copy in Hindi, English and Tamil. `bannedIn` (Task 0) checks them: Task 0's test runs it over every strings table, and Task 3's over the assembled pages to sign. No screen or document says the worker qualifies or will receive anything; counts are stated against the thresholds. Where the official wording carries a banned word, this plan gives reworded text.
- **Counts under 90.** The pack opens at any count, shows the real one, and says how many days are left. Nothing suggests adding days (§7.3, procedure 6).

## Review Focus

1. **A review gone stale.** A day logged or fixed after the review opened means no declaration, and the review comes back with the new numbers. Test: Task 4, "a stale hash is refused with the new review" and the journey "a day logged after the review opened brings it back".
2. **An Aadhaar or account number typed into an answer.** Refused with "आधार या बैंक नंबर यहाँ न लिखें", and nothing stored. Test: Task 2, "a run of 12 digits is refused and not stored".
3. **A printed page.** The fonts have loaded, the dock, top bar and buttons are gone, the page is A4, and the script prints in Anek rather than a fallback. Test: Task 1, "it prints with the dock and buttons hidden and the Anek fonts loaded", plus the manual phone step.
4. **Delete reached the wrong way.** With no cookie, on the shared demo worker or from another site, nothing is scheduled, and the 7-day boundary is exact. Test: Task 7, "delete waits exactly 7 days" and "delete with no cookie schedules nothing".
5. **A document made before the record changed.** It stays as it was, and making it again gives a new one with the new receipt code. Test: Task 1, "a frozen document stays as it was".

Also tested where they belong: an employer with no phone shows "नंबर नहीं लिखा" on the review and the pack asks for it (Task 4), and no Tamil read-back contains a yes word (Task 5).

## File structure

```
lib/i18n/                 one strings file per task (Task 0 creates all of them)
  print.ts board-pack.ts signers.ts declaration.ts gig.ts core-ta.ts documents.ts privacy.ts general.ts restore.ts coworkers.ts
lib/engine/document.ts    DocModel and DocDraft: the frozen shape every document takes (Task 0)
lib/engine/wording.ts     bannedIn: the §9 wording check over strings and pages (Task 0)
lib/engine/record-doc.ts  the full record as a document (Task 1)
lib/engine/board-pack.ts  the pack view, answer checks, the copy sheet document (Task 2)
lib/engine/sign-pages.ts  the employer, union and officer pages (Task 3)
lib/engine/affidavit.ts   the age affidavit draft (Task 3)
lib/engine/declaration.ts the review, its hash and the declaration document (Task 4)
lib/engine/count-days.ts  board days or aggregator-days with a spoken line (Task 5)
lib/packs/board.ts        BoardPack, NATIONAL_HELP, boardPackFor(state) (Task 2)
lib/packs/delhi.ts        Delhi's exact pack as data (Task 2)
lib/packs/general.ts      the general pack and its per-state lead order (Task 8)
lib/privacy-notice.ts     who hears what, written from the configured providers (Task 7)
lib/record/documents.ts   save, read, list, remove (Task 0)
lib/record/export.ts      makeRecordDocument (Task 1)
lib/record/pack-answers.ts readAnswers, setPackAnswers, readBoardPack (Task 2)
lib/record/board-docs.ts  makeBoardDocument (Task 2, parts added in Task 3)
lib/record/declaration.ts readDeclarationReview, makeDeclaration (Task 4)
lib/record/privacy.ts     consent, deletion, the sweep (Task 7)
lib/speak.ts              speechSynthesis wrapper moved out of card-flow (Task 0)
app/documents/[id]/       the A4 page and its print CSS (Task 1)
app/documents/page.tsx    the Documents screen (Task 6)
app/board/pack/           the pack screen and the declaration review (Tasks 2 and 4)
app/privacy/page.tsx      Privacy (Task 7)
```

---

### Task 0: The shared base

Everything two worktrees would otherwise both edit: the strings registry, the one migration, `sameOrigin`, `sessionWorker`, `speak`, the document core, the Everything rows, the test route's `state` and the e2e port.

**Files:**
- Create: `lib/i18n/print.ts`, `lib/i18n/board-pack.ts`, `lib/i18n/signers.ts`, `lib/i18n/declaration.ts`, `lib/i18n/gig.ts`, `lib/i18n/core-ta.ts`, `lib/i18n/documents.ts`, `lib/i18n/privacy.ts`, `lib/i18n/general.ts`, `lib/i18n/restore.ts`, `lib/i18n/coworkers.ts`, `lib/engine/document.ts`, `lib/engine/wording.ts`, `lib/record/documents.ts`, `lib/record/documents.test.ts`, `lib/speak.ts`, the migration `pnpm db:generate` writes under `drizzle/`, and the three parts §6.10 names, copied with the shadcn CLI wherever it puts them (skip any that Phase 1 already added)
- Modify: `lib/i18n.ts` (imports and the merge only; its table stays as it is), `lib/i18n.test.ts`, `lib/db/schema.ts`, `lib/http.ts`, `lib/http.test.ts`, `lib/session.ts`, `components/card-flow.tsx`, `components/everything-sheet.tsx`, `app/api/test/worker/route.ts`, `e2e/helpers.ts`, `playwright.config.ts`

**Interfaces:**
- Consumes: `isStorable` (`lib/engine/validate.ts`), `uuidShape` (`lib/record/read.ts`), and `signedWorker`, the cookie check already inside `lib/session.ts`.
- Produces:
  - **Strings.**
    - `lib/i18n.ts` exports `type Message`, renames its own key type to `CoreKey` (`const en: Record<CoreKey, Message>`) and exports `MessageKey = CoreKey | keyof typeof print.hi | …` over every file below.
    - `t(lang, key, vars)` looks up the merged table for `screenLang(lang)`. The merged `ta` table exists only when `core-ta.ts`'s `ta` isn't null, which is Task 5's job. `screenLang` is unchanged here.
    - Each file and its prefix: `print.ts` `print` (Task 1), `board-pack.ts` `pack` (Task 2), `signers.ts` `sign` (Task 3), `declaration.ts` `decl` (Task 4), `gig.ts` `gig` (Task 5), `documents.ts` `docs` (Task 6), `privacy.ts` `priv` (Task 7), `general.ts` `gen` (Task 8), `restore.ts` `rest` (Task 9), `coworkers.ts` `cow` (Task 10).
    - `core-ta.ts` exports `ta: Record<CoreKey, Message> | null = null`.
    - Files import siblings with relative `.ts` paths and take `Message` and `CoreKey` with `import type` from `"../i18n.ts"`.
    - Task 0 already fills these keys in hi, en and ta, because more than one task needs them:
      - `print.ts`: `printTagRecord` "आपके रिकॉर्ड से"; `printTagSaid` "आपने कहा"; `printTagPortal` "पोर्टल पर भरें"; `printReceipt` "आखिरी रसीद: {code}"; `printNoEntries` "अभी कोई एंट्री नहीं".
      - `print.ts`, `printFooter`: "यह आपका अपना रखा हुआ रिकॉर्ड है। इसे लेबर ऑफ़िस, हेल्पलाइन या बोर्ड को दिखा सकते हैं। यह सरकारी दस्तावेज़ नहीं है।" In English: "This is a record you kept yourself. You can show it to a labour office, a helpline or the board. It is not a government document."
      - The trust line, "Daymark इसे किसी को नहीं भेजता। किसे दिखाना है, यह आप तय करते हैं।", isn't in these files. It's plan 01 Task 12b's `TrustLine` and its `trustLine` key, which Task 2 mounts on the pack and Task 4 on the review. No screen claims that no one sees the record.
      - `documents.ts`: `docsTitle` "कागज़ात" (Documents).
      - `privacy.ts`: `privTitle` "निजता" (Privacy).
  - **Tables** in `lib/db/schema.ts`, all with `workerId()`, which cascades on delete:
    - `packAnswers` (`pack_answers`): `workerId`, `field text`, `value text`, `updatedAt timestamptz`, primary key (`workerId`, `field`).
    - `documents`: `id uuid` default random, `workerId`, `kind text`, `lang text`, `title text`, `coversFrom date` null, `coversTo date` null, `lastReceipt text` null, `model jsonb`, `createdAt()`.
    - `consents`: `id uuid`, `workerId`, `on boolean`, `noticeVersion text`, `noticeHash text`, `how text` ("tap" | "words"), `said text` null, `mode text` ("tap" | "voice" | "chat"), `shown text` ("checked" | "translated"), `at timestamptz`.
    - `deletions`: `workerId` primary key, `requestedAt timestamptz`, `deleteAfter timestamptz`, `how text`, `said text` null, `mode text`.
    - For the 28 Nov additions, so their tasks need no migration of their own:
      - `consents` also gets `recordings boolean` not null, default true (plan 02's Task 15, B22).
      - `entries` gets `clipSha256 text` null (plan 02's Task 15, B22). It's set when the row is inserted, which the trigger on `UPDATE` allows, so the chain check still has it after a clip is deleted.
      - `clips` (plan 02's Task 15, B22): `id uuid` default random, `workerId`, `cardId uuid` not null and unique, referencing `cards.id` on delete cascade, `sha256 text`, `mime text`, `ms integer`, `bytes` as `bytea` through drizzle's `customType` (PGlite gives back a `Uint8Array` and `postgres` a `Buffer`), and `createdAt()`.
      - `restoreCodes` (`restore_codes`, Task 9, B24): `workerId` primary key, `hash text` not null and unique, `createdAt()`.
      - `coworkers` (Task 10, B25): `id uuid` default random, `workerId`, `employerId uuid` not null, referencing `employers.id` on delete cascade, `name text`, `phone text` null, `createdAt()`.
      - `cards` gets `clientKey text` null, with a unique index on (`worker_id`, `client_key`) (plan 01's Task 14, B26).
  - `sameOrigin(request: Request): boolean` in `lib/http.ts`. Add it only if Hardening hasn't. It's false for an Origin whose host differs from the request's Host header, and false for `Sec-Fetch-Site: cross-site`. An absent Origin passes. Routes answer 403 `{ reason: "cross_site" }` when it's false.
  - `sessionWorker(db: Db): Promise<Worker | null>` in `lib/session.ts`: the signed cookie's worker, or null. It never falls back to the demo worker.
  - `speak(text: string, bcp47: string, onFail: () => void, onEnd?: () => void): void` moves to `lib/speak.ts`. `card-flow.tsx` imports it. Behaviour is unchanged, and `onEnd` fires on the utterance's `end`.
  - `bannedIn(text: string): string | null` in `lib/engine/wording.ts` returns the first banned stem it finds, ignoring case, or null. Its list holds §9's English words, from plan 01's Global Constraints, with their Hindi and Tamil stems, and "eligible" and "पात्र" from plan 02's Global Constraints. An official form's name stays allowed (§9).
  - **Copied parts**, for Tasks 4, 6 and 7: motion-primitives `animated-number`, edited to format with `Intl.NumberFormat` in the worker's locale and to skip the roll under reduced motion; Magic UI `animated-list`; and Animate UI's `switch`. Each gets `motion.` swapped for `m.`. Afterwards `package.json` still pins exact versions, since the CLI may try to add `motion` again.
  - **The document shape** in `lib/engine/document.ts`:

    ```ts
    export type SourceTag = "record" | "said" | "portal";
    export type DocBlock =
      | { kind: "fields"; rows: { label: string; value: string; tag?: SourceTag }[] }
      | { kind: "table"; columns: string[]; rows: string[][] }
      | { kind: "text"; text: string }
      | { kind: "sign"; lines: string[] }; // labelled blanks someone fills by hand
    export type DocPage = { lang: Lang; heading: string; blocks: DocBlock[] };
    export type DocModel = { asOf: string | null; note: string | null; pages: DocPage[]; footer: string; share: string };
    export type DocDraft = { kind: string; lang: Lang; title: string; coversFrom: string | null; coversTo: string | null;
      lastReceipt: string | null; model: DocModel };
    export function receiptOf(view: RecordView): string | null; // the newest entry's receipt code
    ```

    Strings inside a model are written out in the page's language when it's made, which is what keeps it frozen. `kind` is a plain string, so the other plans add kinds (the hisaab card, the case summary) without touching a shared list.
  - **The document functions** in `lib/record/documents.ts`:
    - `saveDocument(db, workerId, draft: DocDraft, { now }): Promise<{ ok: true; id: string } | { ok: false; reason: "too_many_documents" }>`, capped at 200 a worker.
    - `getDocument(db, workerId, id: string): Promise<Doc | null>`. It returns null for a malformed id or another worker's id.
    - `listDocuments(db, workerId): Promise<DocListRow[]>`, newest first. `DocListRow` is `{ id, kind, title, lang, coversFrom, coversTo, lastReceipt, createdAt, share }`, with `share` read through a bound `sql` template on `model->>'share'` and no full model.
    - `removeDocument(db, workerId, id): Promise<boolean>`, a hard delete, since documents aren't the record.
  - Everything rows: "कागज़ात" goes to `/documents` and "निजता" to `/privacy`. Their pages arrive in Tasks 6 and 7.
  - `/api/test/worker` takes an optional `state` from `["DL", "BR", "MH", "KA", "UP", "TN"]` and sets it after seeding. `freshWorker(page, as, pack?, state?)` passes it on.
  - `playwright.config.ts`: `const port = process.env.PORT ?? "3000"`. `baseURL` defaults to `http://localhost:${port}`, and `webServer.command` is `` `pnpm dev --port ${port}` ``.

- [ ] **Step 1: Write the failing tests.**

```
lib/i18n.test.ts
  "no key is defined in two places": the keys of lib/i18n.ts's own hi and of every lib/i18n/*.ts hi are all distinct
  "every feature key starts with its file's prefix": print, pack, sign, decl, gig, docs, priv, gen, rest, cow
  "no string uses a banned word": bannedIn(value) is null for every string in every table, hi, en and ta, both forms of a plural. `bannedIn` is the one list from here on: plan 01 Task 12b's test drops its own list and calls it.
lib/http.test.ts (sameOrigin)
  Origin https://evil.example, Host localhost:3000 -> false
  no Origin, Sec-Fetch-Site cross-site -> false
  no Origin, no Sec-Fetch-Site -> true
  Origin http://localhost:3000, Host localhost:3000 -> true
lib/record/documents.test.ts (freshDb, seeded ramesh)
  "a document keeps its model and receipt after the record moves on": save a draft with lastReceipt "aaaaaaaa", confirm a new card, getDocument -> the same model and "aaaaaaaa"
  "another worker can't read or remove it": getDocument(db, otherWorker, id) -> null; removeDocument(db, otherWorker, id) -> false
  "a malformed id is null, not an error": getDocument(db, workerId, "x") -> null
  "the 201st is refused": after 200 saves -> { ok: false, reason: "too_many_documents" }
  "the list is newest first and carries the share text without the model"
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL. `sameOrigin` and `saveDocument` don't exist yet.
- [ ] **Step 3: Implement.** Add the four tables and the 28 Nov schema, then run `pnpm db:generate` once. Then wire the strings files and the merge, and add `sameOrigin`, `sessionWorker`, `speak`, `bannedIn`, the document core, the Everything rows, the test route's `state`, the port in the Playwright config and the three copied parts.
- [ ] **Step 4: Run `pnpm typecheck; pnpm lint; pnpm test; pnpm e2e`.** Expected: PASS, with every Phase 1 journey unchanged.
- [ ] **Step 5: Commit** `feat: shared base for the board pack, documents and privacy`.

**First if time runs short:** the strings registry and the migration. Every other task waits on these two.

---

### Task 1: The A4 page and the full record

**Files:**
- Create: `app/documents/[id]/page.tsx`, `app/documents/[id]/document.css`, `components/doc-view.tsx` (server), `components/doc-actions.tsx` (client), `lib/engine/record-doc.ts`, `lib/record/export.ts`, `lib/record/export.test.ts`, `app/api/documents/route.ts`, `app/api/documents/[id]/remove/route.ts`, `e2e/documents-print.spec.ts`
- Strings: `lib/i18n/print.ts`
- Shared: none

**Interfaces:**
- Consumes: Task 0's `DocModel`, `DocDraft`, `receiptOf`, `saveDocument`, `getDocument`, `removeDocument` and `sameOrigin`; `inEffect`, `balances`, `dateLabel`, `rupees`.
- Produces:
  - **`/documents/[id]`** renders any `DocModel` at A4.
    - Each `DocPage` becomes an `<article className="dm-doc" lang={page.lang}>`, carrying its heading, its blocks, the as-of line or the general-version note when set, the receipt line, and the footer.
    - A fields row shows its tag as text beside the value. Pages break with `break-after: page`.
    - The page returns `notFound()` for a missing or foreign id. Below the page sit "PDF सहेजें" (save PDF) and "भेजें" (send), with the line "Save as PDF चुनें, फिर Files से भेजें" under the first.
    - The preview slides in (§6.10), with no movement under reduced motion.
  - **`document.css`**:
    - `@page { size: A4; margin: 14mm }`;
    - `body:has(.dm-doc) .dm-dockbar { display: none }`, so the dock hides in a preview (§6.4);
    - under `@media print`, the top bar, `.dm-banner`, `.dm-doc-actions` and the dock are `display: none`.
  - **`DocActions`**:
    - "PDF सहेजें" runs `await document.fonts.ready` and then `window.print()`. With `?print=1` in the URL it does this once on load, for Task 6.
    - "भेजें" calls `navigator.share({ title, text: model.share })`. When share is missing, or rejects with anything but `AbortError`, it calls `navigator.clipboard.writeText(text)` and shows the toast "कॉपी हो गया, अब किसी को भी चिपकाकर भेजें".
  - **`recordDocument(view: RecordView, now: Date, lang: Lang): DocDraft`**, kind `"record"`, titled "पूरा रिकॉर्ड" (the full record).
    - One page in the worker's language.
    - The worker's name, and the date the record began (the first entry's `receivedAt` as an IST date).
    - A table of every entry in effect, oldest first, with the columns date, what, employer, amount and receipt.
    - A balances table per employer.
    - `coversFrom` is the first entry's date and `coversTo` is today.
    - `share` reads: "पूरा रिकॉर्ड, {from} से {to}।", then one "{employer}: ₹{owed} बाकी" per employer that owes.
  - `makeRecordDocument(db, workerId, { now, lang }): Promise<{ ok: true; id: string } | { ok: false; reason: "too_many_documents" }>` in `lib/record/export.ts`.
  - `POST /api/documents` with `{ kind: "record" }`. It answers 200 `{ id }`, 400 `{ reason: "bad_request" }`, 403 or 422 `{ reason: "too_many_documents" }`.
  - `POST /api/documents/[id]/remove`. It answers 200 `{}`, or 404 `{ reason: "not_found" }`.

- [ ] **Step 1: Write the failing tests.**

```
lib/record/export.test.ts (freshDb and seedWorker(db, "ramesh", now), then recordDocument(readRecord(...), now, "hi"); now 2026-11-28T13:00:00Z)
  the entries table has one row per inEffect(view.entries), oldest first
  the balances table shows शर्मा जी with ₹3,700
  lastReceipt equals receiptOf(view); coversTo is "2026-11-28"
  share starts "पूरा रिकॉर्ड," and contains "शर्मा जी: ₹3,700 बाकी"
```
```
e2e/documents-print.spec.ts
a made record opens as an A4 page: fresh ramesh -> POST /api/documents {kind:"record"} -> /documents/<id> shows "पूरा रिकॉर्ड", the footer and "आखिरी रसीद: "; the dock bar is not visible
it prints with the dock and buttons hidden and the Anek fonts loaded: emulateMedia({media:"print"}) -> the top bar, "PDF सहेजें", "भेजें" and the dock are hidden; after document.fonts.ready a loaded FontFace has a family containing "Anek" and "Devanagari"; page.pdf({format:"A4"}) is over 10 KB and its bytes contain the Devanagari face's PostScript name (read it once from such a PDF and pin it; if the name isn't readable in the bytes, drop this one assertion and keep the manual step)
a Tamil page loads the Tamil face: fresh selvi -> record document -> a loaded FontFace has a family containing "Anek" and "Tamil"
a frozen document stays as it was: make one, note its receipt line, log today through openTodayCard and सही, reload -> the same receipt line; make another -> its receipt line differs
another worker's document is not found: worker A makes one; a fresh worker B opens /documents/<A's id> -> 404
भेजें falls back to copying: stub navigator.share as undefined -> tap भेजें -> the clipboard holds text starting "पूरा रिकॉर्ड," and the toast shows
a cross-site POST is refused: POST /api/documents with Origin https://evil.example -> 403
axe on /documents/<id> finds no serious or critical violation
```

Manual step, once, on an Android phone in Chrome:
- Open a Hindi record document, tap "PDF सहेजें", and choose Save as PDF. Check क्ष, त्र, ज्ञ, श्र and the matras in कि, की and कु in the saved file.
- Do the same with a Tamil one, checking க்ஷ, ஸ்ரீ and கொ.
- Write the result into the progress ledger. This is §11's "A Hindi test page saves as a PDF with its script intact".

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/documents-print.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the page, its CSS, the actions, the record document and the two routes.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: documents print as A4 pages; the full record`.

**First if time runs short:** the page and "PDF सहेजें". Then "भेजें". The balances table goes last.

---

### Task 2: The Delhi board pack: the copy sheet

**Files:**
- Create: `lib/packs/board.ts`, `lib/packs/delhi.ts`, `lib/engine/board-pack.ts`, `lib/engine/board-pack.test.ts`, `lib/record/pack-answers.ts`, `lib/record/pack-answers.test.ts`, `lib/record/board-docs.ts`, `app/board/pack/page.tsx`, `components/board-pack.tsx`, `components/pack-field-sheet.tsx`, `app/api/board/answers/route.ts`, `app/api/board/documents/route.ts`, `e2e/board-pack.spec.ts`
- Strings: `lib/i18n/board-pack.ts`
- Shared: `app/board/page.tsx` (the pack button and the other-board line), `lib/record/seed.ts` (Ramesh's answers)

**Interfaces:**
- Consumes: Task 0's tables, `saveDocument`, `DocDraft` and `sameOrigin`; Phase 1 Task 12's `editEmployer` and `/board`; `boardDays`, `inEffect`, `readRecord`; `NoKeySheet`.
- Produces:
  - **`lib/packs/board.ts`**:

    ```ts
    export type PartId = "sheet" | "sign" | "statement" | "affidavit";
    export type SignerKind = "employer" | "union" | "officer" | "local_body";
    export type FieldId = string; // narrow it to a union of every id in the table below and the part fields under it
    export type FieldSpec = { id: FieldId; section: "work" | "personal" | "other"; label: MessageKey;
      source: "record" | "said" | "portal" | "record_or_said"; optional?: boolean };
    export type BoardPack = {
      id: "delhi" | "general"; title: MessageKey; asOf: MessageKey | null; note: MessageKey | null;
      fields: FieldSpec[];                    // what the screen shows and counts, in portal order
      parts: PartId[];                        // the order the screen and the pages lead with
      partLabels: Partial<Record<PartId, MessageKey>>;
      signers: SignerKind[];                  // what "कौन साइन करेगा?" offers besides no one
      signerLabels: Partial<Record<Exclude<SignerKind, "employer">, MessageKey>>;
      signHeadings: Partial<Record<SignerKind, MessageKey>>;
      officeLang: "hi" | "en";                // the language the office reads
      statementNeedsNoSigner: boolean;        // Delhi: the statement opens only after "no one" and a reason
      bring: MessageKey; go: MessageKey; uploads: MessageKey[] | null;
      help: { label: MessageKey; number: string }[];
    };
    export const NATIONAL_HELP: BoardPack["help"]; // NALSA 15100, e-Shram 14434, India Labourline 1800-833-9020
    export function boardPackFor(state: string): BoardPack | null; // "DL" -> DELHI; anything else -> null until Task 8
    ```

  - **`DELHI`** in `lib/packs/delhi.ts`: `fields: DELHI_FIELDS`; parts `["sheet", "sign", "statement", "affidavit"]`; signers `employer`, `union` and `officer`, with `signerLabels` union "निर्माण संघ जिसे बोर्ड मानता है" and officer "सहायक श्रमायुक्त (ALC)"; `officeLang: "hi"`; `statementNeedsNoSigner: true`; `help: NATIONAL_HELP`.
  - **`DELHI_FIELDS: FieldSpec[]`** in portal order, with work details first (§5.2). A field marked "portal" is shown but never counted.

    | Section | Field id | Source | Hindi label |
    |---|---|---|---|
    | work | `workCategory` | portal | काम की श्रेणी (सूची से चुनें) |
    | work | `workLocality` | portal | काम की जगह का इलाका (सूची से चुनें) |
    | work | `workplaceAddress` | record (the last employer's site), else said | काम की जगह का पता |
    | work | `lastEmployer` | record | आखिरी ठेकेदार या मालिक का नाम |
    | work | `lastEmployerDays` | record | उनके यहाँ पिछले 12 महीनों में दिन |
    | work | `employerAddress` | said, stored as `employerAddress:<employer id>` | ठेकेदार या मालिक का पता |
    | work | `employerEmail` | portal (optional) | उनका ईमेल (हो तो) |
    | work | `employerPhone` | record, asked when missing and saved on the employer through `editEmployer` | उनका मोबाइल नंबर |
    | work | `workplaceNature` | portal | काम की जगह किस तरह की है (सूची से चुनें) |
    | personal | `aadhaarBasics` | portal | आधार से जुड़ी जानकारी (पोर्टल खुद भरता है) |
    | personal | `name` | record | नाम |
    | personal | `fatherName` | said | पिता या पति का नाम |
    | personal | `dob` | record (`worker.dob`), else said and saved on the worker | जन्म तारीख |
    | personal | `post` | said | आपका काम, जैसे मिस्त्री या बेलदार |
    | personal | `presentAddress` | said | अभी का पता |
    | other | `bank` | portal | बैंक खाता (पोर्टल पर, Daymark नहीं पूछता) |
    | other | `union` | said (yes or no) | किसी निर्माण संघ के सदस्य हैं? |
    | other | `esiPf` | portal | ESI और PF नंबर (हों तो) |
    | other | `otherBoard` | said (yes or no) | किसी और राज्य के बोर्ड के सदस्य हैं? |
    | other | `nomineeName` | said | नॉमिनी का नाम |
    | other | `nomineeRelation` | said | नॉमिनी से रिश्ता |
    | other | `family` | portal | परिवार और बच्चों की जानकारी |
    | other | `photo` | portal | फ़ोटो (50 KB से छोटी) |

    The parts use these field ids too, but they aren't on the sheet: `signer`, `noSignReason`, `hasAgePapers`, `permVillage`, `permPostOffice`, `permPoliceStation`, `permTehsil`, `permDistrict` and `permState`. Task 2 defines and labels them, and Tasks 3 and 4 only use them.
  - **Uploads**, with the official labels reworded:
    - Self Declaration;
    - अभी के पते का कागज़ (present address document);
    - जन्म तारीख का कागज़ (date of birth document);
    - बैंक खाते का कागज़ (bank account document);
    - 90 दिन के काम का कागज़: साइन का पेज या स्व-घोषणा (the 90-day work document: a signed page or the Self Declaration);
    - आधार की अपनी साइन की हुई कॉपी (self-attested copy of Aadhaar).
  - **Copy, in hi with en beside it**:
    - `packDelhiTitle` "बोर्ड पैक, दिल्ली".
    - `packDelhiAsOf` "Form XXVII (2013) और e-District गाइड (2019-20) के हिसाब से। नया पोर्टल आने वाला है, बदलाव CSC पर पूछें।" In English: "Delhi board: Form XXVII (printed 2013) and the e-District guide (screens from December 2019 and June 2020). A new portal is planned. Ask at the CSC if anything has changed."
    - `packBring` "साथ ले जाएँ: हर अपलोड का असली कागज़, और फ़ीस नकद में".
    - `packGo` "कहाँ जाएँ: अपने ज़िले का CSC काउंटर". Under it, above the buttons, the screen mounts plan 01 Task 12b's `TrustLine`.
    - `packProgress` "{total} में से {filled} भरे".
    - `packLeft` "90 के लिए {n} दिन और".
    - `packNumberRefused` "आधार या बैंक नंबर यहाँ न लिखें".
    - The part labels, which the screen numbers by their place in `pack.parts`: "e-District शीट", "साइन का पेज: कौन साइन करेगा?", "स्व-घोषणा, अगर कोई साइन न करे" and "उम्र का शपथ-पत्र, अगर कागज़ नहीं".
    - The labels for `NATIONAL_HELP`: "NALSA हेल्पलाइन, मुफ़्त सलाह", "e-Shram हेल्पडेस्क" and "India Labourline".
    - The buttons "बात करके भरें" and "PDF बनाएँ".
    - No fee amount is given anywhere, because it may have changed.
  - **In `lib/engine/board-pack.ts`**:

    ```ts
    export type Answers = Record<string, string>;
    export type Signer = { kind: "employer"; ids: string[] } | { kind: "union" | "officer" | "local_body" } | { kind: "none" };
    export type PackField = { id: FieldId; value: string | null; source: "record" | "said" | "portal"; missing: boolean };
    export type PackView = {
      pack: BoardPack; fields: PackField[]; filled: number; fillable: number; next: FieldId | null;
      days: number; window: { from: string; to: string };
      lastEmployer: { id: string; name: string; days: number; site: string | null; phone: string | null } | null;
      signer: Signer | null; noSignReason: string | null;
      parts: { id: PartId; state: "ready" | "needs" | "not_needed" | "locked" }[];
    };
    export function boardPack(view: RecordView, answers: Answers, today: string, pack: BoardPack): PackView;
    export function parseSigner(text: string, employerIds: string[]): Signer | null; // "employer:<id>,<id>" | "union" | "officer" | "local_body" | "none"
    export function checkPackAnswer(field: string, value: unknown, employers: Pick<Employer, "id">[]):
      { ok: true; field: string; value: string } | { ok: false; problem: "bad_field" | "bad_value" | "number_refused" };
    export function sheetDocument(pv: PackView, view: RecordView, now: Date, lang: Lang): DocDraft; // kind "board_sheet"
    export function packFrame(pack: BoardPack, lang: Lang): { asOf: string | null; note: string | null; help: DocBlock };
    // every board document takes its as-of line or note, and its closing help numbers, from here
    ```

    - **The last employer** is the construction employer with the latest counted day in the window. Work of kind `other` never counts.
    - **Part states**, the same for every pack:
      - `sheet` is ready once no counted field is missing.
      - `sign` needs a signer, is ready for employer, union or officer, and is not needed for none.
      - `statement` is locked until the signer is none and a reason is given, when `statementNeedsNoSigner` is true. Otherwise it's ready.
      - `affidavit` is not needed when `hasAgePapers` is "yes", needs an answer until then, and is ready once the answer is "no" and the date of birth is known.
    - **Answer checks**:
      - A value is trimmed, 1 to 200 characters, passes `isStorable` and holds no Bidi or C0/C1 control character.
      - Yes-or-no fields take `"yes"` or `"no"`. `dob` takes YYYY-MM-DD for an age of 14 to 80.
      - `employerPhone` takes digits, `+` and spaces, up to 20 characters. A leading `+91` or `0` in front of 10 digits comes off before the 12-digit check below, so "+91 98765 43210" passes. A bare `91` doesn't come off, because an Aadhaar number can start with 91.
      - `signer` goes through `parseSigner` with this worker's employer ids.
      - Any run of 12 or more digits, once spaces and hyphens are taken out, is `number_refused`. A 10-digit phone passes.
    - **`sheetDocument`**:
      - Pages in the office language (Hindi for Delhi). Then, only when the worker's language differs, a copy in the worker's language.
      - Each page has the as-of line, the fields with their tags, the uploads, and the bring and go lines.
      - A missing field prints as a blank tagged "आपने अभी नहीं बताया" (you haven't said yet). `coversFrom` and `coversTo` are the window.
      - `share` reads "e-District शीट, दिल्ली: {days} दिन, आखिरी ठेकेदार {name}।"
  - **In `lib/record/pack-answers.ts`**:
    - `readAnswers(db, workerId): Promise<Answers>`.
    - `setPackAnswers(db, workerId, input: Record<string, unknown>, { now }): Promise<{ ok: true; next: FieldId | null } | { ok: false; problems: { field: string; problem: string }[] }>`.
      - At most 20 fields, all or nothing.
      - `employerPhone` writes through `editEmployer`, `dob` writes `workers.dob`, and everything else upserts `pack_answers`.
      - It returns the next missing field.
    - `readBoardPack(db, workerId, now): Promise<PackView | null>`. It's null for a worker not on the construction pack, or when `boardPackFor` gives none.
  - **In `lib/record/board-docs.ts`**: `makeBoardDocument(db, workerId, { part: "sheet" }, { now, lang }): Promise<{ ok: true; id: string } | { ok: false; reason: "no_pack" | "too_many_documents" }>`. Task 3 adds the parts `"sign"` and `"affidavit"`.
  - **Routes**:
    - `POST /api/board/answers` takes `{ answers: { [field]: value } }` and answers 200 `{ next }`, 422 `{ reason: "bad_answer", problems }` or 403.
    - `POST /api/board/documents` takes `{ part }` and answers 200 `{ id }`, 422 `{ reason }` or 403.
  - **`/board/pack`** (the §6.5 row and the §6.9 wireframe):
    - the title, the as-of line or `pack.note`, and the progress;
    - the count, with `packLeft` when it's under 90;
    - the parts in `pack.parts` order, numbered by place, with their states;
    - `pack.fields` with tag chips, where a missing one opens `PackFieldSheet` at `?sheet=packfield&field=<id>`;
    - the bring and go lines, then `pack.help` as `tel:` links (digits only, S10).
    - Part 2 opens `?sheet=signer` (Task 3 mounts it), part 3 links to `/board/pack/declaration` (Task 4), and part 4 opens `?sheet=agepapers` (Task 3).
    - "बात करके भरें" opens `NoKeySheet` when there's no key. Phase 2 wires it when there is one.
    - "PDF बनाएँ" makes the sheet and goes to `/documents/<id>`.
    - **Animation:** a highlight ring moves to the next missing field with `layoutId`, and values fade up with their tags. Under reduced motion both are instant.
  - **The Board** shows "बोर्ड पैक बनाएँ" when `boardPackFor(worker.state)` isn't null and the pack is construction. Its other-board line shows the `otherBoard` answer, "हाँ" or "नहीं", once given, instead of "पता नहीं".
  - **The seed** gives Ramesh these answers:
    - `fatherName` "सुरेश कुमार"; `post` "मिस्त्री"; `presentAddress` "उत्तम नगर, नई दिल्ली";
    - `union` "no"; `otherBoard` "no";
    - `nomineeName` "सुनीता देवी"; `nomineeRelation` "पत्नी".

    So the demo asks only for शर्मा जी's address and mobile number.

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/board-pack.test.ts (fixture e1 and e2 built with `entry`, today "2026-11-28", DELHI)
  "an employer of kind other is never the last employer": a day at e1 on 2026-11-20 and a later one at an "other" employer -> lastEmployer e1
  "with no answers the statement is locked and the affidavit needs an answer"
  "checkPackAnswer": "1234 5678 9012" -> number_refused; "9876543210" and "+91 98765 43210" for employerPhone -> ok; "salary" as a field -> bad_field; signer "employer:<an id not this worker's>" -> bad_value
lib/record/pack-answers.test.ts (freshDb, seedWorker(db, "ramesh", now) with the seeded answers, now 2026-11-28T13:00:00Z)
  "the sheet fills from the record": readBoardPack -> lastEmployer शर्मा जी tagged record; lastEmployerDays 48 (16 weeks of Mondays, Wednesdays and Fridays); workplaceAddress "द्वारका सेक्टर 12" tagged record; name "रमेश कुमार"; dob tagged record
  "progress counts only what Daymark can fill": fillable 14; filled 12; next "employerAddress"; no portal field is ever missing
  "a run of 12 digits is refused and not stored": setPackAnswers({ fatherName: "123412341234" }) -> problems; readAnswers has no fatherName
  "employerPhone saves on the employer": readRecord shows शर्मा जी's phone
  "dob saves on the worker": getWorker shows the new dob
  "one bad field saves nothing": { post: "मिस्त्री", bank: "x" } -> problems, and post isn't stored
```
```
e2e/board-pack.spec.ts
the pack fills from the record: fresh ramesh -> /board -> बोर्ड पैक बनाएँ -> /board/pack shows "बोर्ड पैक, दिल्ली", the Hindi as-of line, "शर्मा जी" with "आपके रिकॉर्ड से", and "14 में से 12 भरे"
a missing field fills by tap: tap "ठेकेदार या मालिक का पता" -> "सेक्टर 12, द्वारका" -> सहेजें -> the value shows with "आपने कहा"; "14 में से 13 भरे"
an Aadhaar-length number is refused: open "उनका मोबाइल नंबर" -> "1234 5678 9012" -> सहेजें -> "आधार या बैंक नंबर यहाँ न लिखें"; the count doesn't move
the copy sheet makes a document: PDF बनाएँ -> the URL is /documents/<uuid> (the page renders once Task 1 merges)
the Board remembers the other-board answer: /board shows "नहीं" on the other-board line
axe on /board/pack finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/board-pack.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the data, the engine, the record functions, the routes, the screen, the Board changes and the seed answers.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: Delhi board pack, the e-District copy sheet`.

**First if time runs short:** the engine and the screen with tags and tap fill. Then the sheet's document. The ring animation goes last.

---

### Task 3: Who signs, the pages to sign, and the age affidavit

**Files:**
- Create: `components/signer-sheet.tsx`, `components/age-papers-sheet.tsx`, `lib/engine/sign-pages.ts`, `lib/engine/sign-pages.test.ts`, `lib/engine/affidavit.ts`, `lib/engine/affidavit.test.ts`, `e2e/signers.spec.ts`
- Strings: `lib/i18n/signers.ts`
- Shared: `components/board-pack.tsx` (mount the two sheets), `lib/record/board-docs.ts` (the parts `sign` and `affidavit`)

**Interfaces:**
- Consumes: Task 2's `PackView`, `BoardPack.signers`, `signerLabels`, `signHeadings`, `packFrame`, `setPackAnswers`, `makeBoardDocument` and `POST /api/board/documents`; Task 1's page.
- Produces:
  - **`SignerSheet`** (`?sheet=signer`):
    - The title "कौन साइन करेगा?". Under it, each construction employer with their days, such as "शर्मा जी, 48 दिन", and several can be picked.
    - The union option is "निर्माण संघ जिसे बोर्ड मानता है" (a construction union the board authorises), with the line "पहले संघ से पूछें कि बोर्ड उनका पेज लेता है या नहीं" (ask the union first whether the board accepts its page).
    - Then the rest of `pack.signers`, each labelled from `pack.signerLabels` (Delhi's officer is "सहायक श्रमायुक्त (ALC)", and Task 8 adds `local_body`), and last "कोई साइन नहीं करेगा".
    - "No one" asks "क्यों?", with the chips "ठेकेदार ने मना किया" and "ठेकेदार नहीं मिल रहा" and a text field. It saves `signer` "none" and `noSignReason`, then goes to `/board/pack/declaration`.
    - Saving any other choice writes `signer`.
  - **`AgePapersSheet`** (`?sheet=agepapers`):
    - It asks "क्या जन्म तारीख का स्कूल या जन्म का कोई कागज़ है?"
    - "हाँ" saves `hasAgePapers` "yes", so part 4 is not needed.
    - "नहीं" saves "no" and asks for the six `perm*` fields: गाँव, डाकघर, थाना, तहसील, ज़िला and राज्य.
  - **`signPages(pv: PackView, view: RecordView, answers: Answers, today: string, lang: "hi" | "en"): DocPage[]`**:
    - **employer:** one page per named employer. It carries the heading from `signHeadings.employer` (Delhi: "Form XXVII, पेज 2: नियोक्ता द्वारा"), then the sentence "{नाम}, पिता/पति {पिता या पति का नाम}, पता {अभी का पता}, ने भवन एवं अन्य सन्निर्माण कार्य में {काम} के पद पर {पहला दिन} से {आखिरी दिन} तक काम किया है।" In English: "{name}, whose father or husband is {name}, of {address}, has worked in building and other construction work as {post} from {first day} to {last day}."
      - Under it, a table of the dates logged with that employer in the window, with the columns तारीख and पूरा/आधा.
      - Then the sign lines "नियोक्ता का नाम", "रजिस्ट्रेशन नंबर", "पता" and "मोहर और साइन".
    - **union:** the worker's name, father's or husband's name, address and post, then the employers with their phones and days. Membership and the union's statement are left as blank sign lines ("सदस्यता", "संघ का बयान"), followed by "संघ का नाम और पता", "साइन करने वाले का नाम, पद और रजिस्ट्रेशन नंबर", "तारीख" and "मोहर". No union is named.
    - **officer and local_body (the ALC in Delhi; Task 8 adds the local body):** the worker's details, then "श्रमिक के अपने बयान के अनुसार, पिछले 12 महीनों में काम के दिन:" (by the worker's own account, days of work in the last 12 months) with a table of employer, phone, sites and days. Then "साइन करने वाले का नाम", "पद" and "मोहर और साइन".
  - **`affidavitDocument(pv: PackView, answers: Answers, today: string, lang: Lang): DocDraft`**, kind `board_affidavit`, titled "उम्र का शपथ-पत्र (मसौदा)":
    - "मैं, {नाम}, पिता/पति {…}, स्थायी पता गाँव {…}, डाकघर {…}, थाना {…}, तहसील {…}, ज़िला {…}, राज्य {…}, शपथ लेकर कहता/कहती हूँ कि मेरे पास जन्म तारीख का स्कूल का कोई कागज़ नहीं है। मेरा जन्म अस्पताल में नहीं हुआ और जन्म का पंजीकरण नहीं हुआ। मेरी जानकारी और विश्वास के अनुसार इस समय मेरी उम्र {उम्र} साल है।"
    - Then "ऊपर लिखी बातें मेरी जानकारी में सही हैं।", the sign lines "जगह", "तारीख" and "साइन", and the note "नोटरी, मजिस्ट्रेट या SDM से सत्यापित कराएँ।"
  - `makeBoardDocument` adds two parts:
    - `sign`, kind `board_sign`, titled "साइन का पेज: {names}";
    - `affidavit`. It refuses with `{ reason: "not_needed" }` when `hasAgePapers` is "yes".

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/sign-pages.test.ts (fixture e1 and e2 built with `entry`: three November days at शर्मा जी and two at गुप्ता जी; answers fatherName, post and presentAddress)
  "two employers named make two pages, each with only its own dates": signer employer:e1,e2 -> 2 pages; the first table has 3 rows, the second 2
  "the union page names no union and leaves membership blank": its sign lines include "सदस्यता"
  "the officer page's days equal the record's": शर्मा जी 3, गुप्ता जी 2
  "no page uses a banned word": bannedIn(the joined text of every page, in hi and en) is null
lib/engine/affidavit.test.ts
  "age 38 for a dob of 1988-03-14 on 2026-11-28"; "each address part sits in its own slot"
```
```
e2e/signers.spec.ts
picking two employers makes two pages: fresh ramesh -> /board/pack -> part 2 -> pick शर्मा जी and गुप्ता जी -> सहेजें -> PDF बनाएँ -> the document shows two pages, headed with each name
no one asks why, then opens the review: part 2 -> कोई साइन नहीं करेगा -> "ठेकेदार ने मना किया" -> आगे -> the URL is /board/pack/declaration
the affidavit comes only without papers: part 4 -> नहीं -> fill the six address parts -> PDF बनाएँ -> the page shows "38 साल"; a fresh worker who answers हाँ sees part 4 as not needed
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/signers.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement both sheets, the pages, the affidavit and the two parts.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: who will sign, the pages to sign and the age affidavit`.

**First if time runs short:** the employer pages and the no-one path to the review. Then the union and officer pages. The affidavit goes last.

---

### Task 4: The Self Declaration review

**Files:**
- Create: `lib/engine/declaration.ts`, `lib/engine/declaration.test.ts`, `lib/record/declaration.ts`, `lib/record/declaration.test.ts`, `app/board/pack/declaration/page.tsx`, `components/declaration-review.tsx`, `app/api/board/declaration/route.ts`, `e2e/declaration.spec.ts`
- Strings: `lib/i18n/declaration.ts`
- Shared: none

**Interfaces:**
- Consumes: Task 0's `speak` and `saveDocument`; Task 2's `readAnswers`, `boardPackFor`, `packFrame` and `BoardPack.statementNeedsNoSigner`; Phase 1 Task 11's `/log?entry=<seq>`; `boardDays`, `inEffect`, `sha256Hex`, `canonical`, `normalize`; Task 0's `animated-number`.
- Produces:
  - **In `lib/engine/declaration.ts`**:

    ```ts
    export type ReviewEmployer = { id: string; name: string; phone: string | null; sites: string[];
      from: string; to: string; days: number; lateDays: number };
    export type Review = { reason: string | null; total: number; window: { from: string; to: string };
      employers: ReviewEmployer[]; late: { seq: number; date: string; employer: string; lateByDays: number }[];
      recordBegan: string; lastReceipt: string | null; reviewHash: string };
    export function declarationReview(view: RecordView, answers: Answers, today: string, pack: BoardPack): Review | null;
    export function declarationDocument(review: Review, pack: BoardPack, view: RecordView, answers: Answers, now: Date,
      lang: Lang, checked: { how: "tap" | "words"; warning: "spoken" | "shown" }): DocDraft; // kind "board_declaration"
    export function saidChecked(said: string, lang: Lang): boolean;
    ```

    - **When there's a review.** It's null when `pack.statementNeedsNoSigner` is true and the signer isn't none with a reason.
    - **The numbers.**
      - `total` is `boardDays(view, today).count`, so each date counts once. An employer's `days` counts the window's dates with that employer, so a date worked for two employers shows under both.
      - `lateDays` counts the days whose entry has `lateByDays > LATE_AFTER_DAYS`.
      - `recordBegan` is the first entry's `receivedAt` as an IST date.
      - `reviewHash` is `sha256Hex(canonical({ employers: [[id, days, lateDays], ...], lastReceipt }))`, as §7.2 says: a hash of each employer's days and the record's last receipt code.
    - **`saidChecked`.** It's true only when the normalized words contain the normalized label of the "मैंने जाँच लिया" button in that language. A plain "हाँ" is false.
    - **The document.**
      - It opens with the reason in the worker's words.
      - Then the statement: "मैं, {नाम}, पिता/पति {…}, घोषणा करता/करती हूँ कि पिछले 12 महीनों ({से} से {तक}) में मैंने नीचे लिखे नियोक्ताओं के यहाँ भवन और अन्य सन्निर्माण कार्य में कुल {total} दिन काम किया है। यह जानकारी मेरे अपने रखे रिकॉर्ड से है।" In English: "I, {name}, whose father or husband is {name}, declare that in the last 12 months ({from} to {to}) I worked {total} days in building and other construction work for the employers below. This comes from the record I kept myself."
      - A table of every employer with phone (or "नंबर नहीं लिखा"), sites, from, to, days and late days, then the date the record began.
      - A line on how it was checked: "{date} को Daymark में जाँचा। चेतावनी {पढ़कर सुनाई गई | स्क्रीन पर दिखाई गई}।"
      - The worker's sign lines "जगह", "तारीख" and "साइन".
      - The as-of line or the general note, and the help numbers as the last block, from `packFrame(pack, lang)`.
      - It prints in the office language, with the worker's-language copy as in Task 2.
      - Its `share` is "स्व-घोषणा: {total} दिन, {from} से {to}।" followed by each employer's days.
  - **In `lib/record/declaration.ts`**:
    - `readDeclarationReview(db, workerId, now, lang): Promise<{ review: Review; say: string } | null>`. Its `say` is the warning.
    - `makeDeclaration(db, workerId, input: { reviewHash: string; how: "tap" | "words"; said?: string; warning: "spoken" | "shown"; mode: "tap" | "voice" | "chat" }, { now, lang })`. It returns `Promise<{ ok: true; id: string } | { ok: false; reason: "changed"; review: Review } | { ok: false; reason: "not_open" | "not_checked" | "too_many_documents" }>`.
      - It recomputes the review from the database. A null review is `not_open`, and a different hash is `changed`, carrying the new review.
      - `how: "words"` needs `saidChecked(said)`, or it's `not_checked`.
      - Model and receipt come from the same read, so the document always matches the numbers the hash covered.
  - **`POST /api/board/declaration`** takes `{ reviewHash, warning }`. The server sets `how: "tap"` and `mode: "tap"` (S5). It answers 200 `{ id }`, 409 `{ reason: "changed" }`, 422 `{ reason }` or 403.
  - **`/board/pack/declaration`** (the §6.5 row and the §6.9 wireframe):
    - It redirects to `/board/pack` when there's no review.
    - "स्व-घोषणा: जाँच लें"; "क्यों: {reason}"; "पिछले 12 महीने: {total} दिन".
    - Each employer with an `animated-number` for its days, "इनमें देर से लिखे: {lateDays}", and the phone or "नंबर नहीं लिखा", which opens that employer on Phase 1 Task 12's employer screen to add it.
    - "रिकॉर्ड शुरू: {महीना साल}", then "देर से लिखी एंट्री: {n} देखें ›", which opens a list with each entry linked to `/log?entry=<seq>`.
    - "बोर्ड इन नंबरों पर फ़ोन करके पूछ सकता है", then plan 01 Task 12b's `TrustLine`. Task 10 adds each employer's co-workers under that employer.
    - The warning, which fades in: "जानकारी गलत निकली तो बोर्ड कार्रवाई कर सकता है और दिए गए लाभ वापस ले सकता है". In English: "If the information turns out to be false, the board can take action and take back any benefit given."
    - The buttons "[ठीक करें]", which goes to `/log`, and "[मैंने जाँच लिया]" at 64 px.
  - **The gate.**
    - On mount the warning is read with `speak(warning, voice, onFail, onEnd)`.
    - `onEnd` opens the gate with `warning: "spoken"`. `onFail`, or no `end` within 20 seconds, opens it with `"shown"`.
    - Until then "मैंने जाँच लिया" is `aria-disabled`. A tap then posts.
    - **On 200:** the tick draws itself and the page goes to `/documents/<id>`.
    - **On 409:** the review re-renders with the new numbers and the line "रिकॉर्ड बदल गया, नए आँकड़े देखें", and the gate closes until the warning is read again.

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/declaration.test.ts (fixture e1 and e2 built with `entry`, today "2026-11-28", DELHI, answers signer "none" and noSignReason "ठेकेदार ने मना किया")
  "Delhi has no review until no one will sign": signer absent -> null
  "a date with two employers counts once in the total and once under each": a full day at e1 and a half day at e2 on 2026-11-20 -> total 1, e1 1, e2 1
  "saidChecked": "हाँ" -> false; "हाँ, मैंने जाँच लिया" -> true
lib/record/declaration.test.ts (freshDb, seedWorker(db, "ramesh", now), the same two answers through setPackAnswers, now 2026-11-28T13:00:00Z)
  "the days match the record": शर्मा जी 48, गुप्ता जी 36, total 84, which is boardDays(view, today).count
  "the late Monday is listed once": late has one entry, lateByDays 12, at शर्मा जी; शर्मा जी lateDays 1
  "the hash moves with a payment": confirm a payment at शर्मा जी -> a different reviewHash
  "a stale hash is refused with the new review": read the review, confirm a day at शर्मा जी, makeDeclaration with the old hash -> { ok: false, reason: "changed" }, review.total one more
  "words need the phrase": how "words", said "हाँ" -> not_checked
  "the document records how the warning reached the worker": warning "shown" -> its text has "स्क्रीन पर दिखाई गई"
```
```
e2e/declaration.spec.ts (speech is stubbed with page.addInitScript; the stub holds each utterance until the test calls window.__speech("end") or window.__speech("error"))
the button waits for the warning: fresh ramesh, signer none with "ठेकेदार ने मना किया" via POST /api/board/answers -> /board/pack/declaration shows "पिछले 12 महीने: 84 दिन", शर्मा जी 48, गुप्ता जी 36, "नंबर नहीं लिखा" and the warning; मैंने जाँच लिया is aria-disabled; __speech("end") -> enabled; tap -> /documents/<id> shows "ठेकेदार ने मना किया" and "शर्मा जी"
speech failing still opens the gate: __speech("error") -> enabled -> the document says "स्क्रीन पर दिखाई गई"
a day logged after the review opened brings it back: open the review, log today at शर्मा जी through page.request (POST /api/cards, then /api/cards/confirm) -> __speech("end") -> tap -> "रिकॉर्ड बदल गया, नए आँकड़े देखें", "85 दिन", and the button disabled again
ठीक करें goes to the entries: the URL is /log
a late entry links to itself: देर से लिखी एंट्री: 1 देखें › -> the entry -> /log?entry=<seq>
axe on the review finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/declaration.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the engine, the record functions, the route, the page and the gate.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: the Self Declaration review and its document`.

**First if time runs short:** the review's numbers, the warning and the gate. Then the stale check. The animations go last.

---

### Task 5: The gig pack in Tamil

**Files:**
- Create: `lib/engine/count-days.ts`, `lib/record/count-days.test.ts`, `e2e/gig.spec.ts`
- Strings: `lib/i18n/gig.ts`, and `lib/i18n/core-ta.ts` filled
- Shared: `lib/i18n.ts` (`ScreenLang`, `screenLang` and `LOCALE`, three lines), `lib/engine/readback.ts`, `lib/engine/readback.test.ts`, `lib/engine/dates.ts`, `lib/engine/dates.test.ts`, `components/hand-entry-sheet.tsx`, `components/readback-card.tsx`, `components/card-flow.tsx`

**Interfaces:**
- Consumes: `aggregatorDays`, `boardDays`, `fyOf`, `readBack`, Phase 1 Task 12's gig Board, Task 0's strings registry.
- Produces:
  - **Screen language.**
    - `ScreenLang` becomes `"hi" | "en" | "ta"`, and `LOCALE.ta = "ta-IN"`.
    - `screenLang(lang)` returns `"ta"` for a Tamil worker once `core-ta.ts`'s `ta` is set, and `"en"` before that. Every feature file already carries `ta`, so Tamil screens turn on all at once and `<html lang="ta">` stays true.
  - **Tamil read-back** in `readback.ts`. `wordsFor("ta")` is `"ta"`, with templates beside Hindi's and English's. They are Claude's draft, for the Tamil check. A line ends with "." and the verbs are `write` "எழுதட்டுமா?", `change` "மாற்றட்டுமா?" and `remove` "நீக்கட்டுமா?". The templates, kind by kind:
    - **platform_day:** "{when} {employer}-ல் {n நாள் }வேலை", then ", {₹} வருமானம்" when something was earned, with " தினமும்" after the amount on a range.
    - **payment:** "{when} {employer}-இடமிருந்து {₹} கிடைத்தது".
    - **advance:** "{when} {employer}-இடமிருந்து {₹} முன்பணம் கிடைத்தது".
    - **deduction:** "{when} {employer} {₹} பிடித்தம் செய்தது".
    - **work:** "{when} {employer}-இடம் {person-இன் }{n }{முழு நாள் | அரை நாள்} வேலை, {₹}", with "{h} மணி நேரம்", "கடந்த முறை போல" and "கூடுதல் நேரம் {₹}" where Hindi has them.
    - **The other lines:** note "குறிப்பு: {note}"; reason "காரணம்: {reason}"; new employer "{name} புதியது"; unusual "கவனிக்கவும், வழக்கமாக {₹}"; late "இது {n} நாள் கழித்து {எழுதப்படுகிறது | மாற்றப்படுகிறது}"; before "முன்பு: "; now "இப்போது: ".
    - **Spoken:** the money is the digits followed by "ரூபாய்", kept inside `readback.ts`'s style so `money.ts` stays as it is.
  - **Tamil dates** in `dates.ts`:
    - `whenPhrase` gives "இன்று", "நேற்று" and "நேற்று முன்தினம்", and otherwise `dateLabel` in ta-IN.
    - `rangePhrase(from, to, "ta", spoken)` gives "{from} முதல் {to} வரை".
  - **Several platforms in one entry.** For a gig worker, the platform chips in hand entry let the worker pick more than one for a single day, each with its own earnings field labelled with the platform's name. One card holds one item per platform, in the order picked, and a range keeps to one platform.
  - **`ReadbackCard`** shows one group of fields per item, headed with the employer's name. A one-item card looks as it does today.
  - **Speech.** `card-flow.tsx` speaks with the card's own language (`LOCALE` of `card.lang`), so a Tamil card is read in ta-IN even before Tamil screens turn on. The card's sentence carries `lang={card.lang}`.
  - **`countDays(view: RecordView, today: string, lang: Lang): CountDays`**, for Phase 2's `count_days`:

    ```ts
    export type CountDays =
      | { kind: "board"; count: number; need: 90; from: string; to: string; say: string }
      | { kind: "gig"; fy: { start: string; end: string };
          thisYear: { perEmployer: { employerId: string; name: string; days: number }[]; total: number; enough: boolean };
          lastYear: { perEmployer: { employerId: string; name: string; days: number }[]; total: number }; say: string };
    ```

    The board `say` is "पिछले 12 महीनों में {count} दिन।", then "90 के लिए {90 - count} और।" under 90 or "90 या ज़्यादा।" at 90 or more, and nothing else. The gig `say` in Tamil is "இந்த நிதியாண்டில் {name} {days} நாள், …, மொத்தம் {total}. ஒரு தளத்தில் 90, பல தளங்களில் மொத்தம் 120." In Hindi: "इस वित्त वर्ष में {name} {days} दिन, …, कुल {total}। एक प्लेटफ़ॉर्म पर 90, कई पर कुल 120।"
  - **In `core-ta.ts` and `gig.ts`**: every core string in Tamil. The journeys below use addByHand "கையால் சேர்", next "அடுத்து" and the card's yes "சரி".

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/readback.test.ts (fixture selvi with Zomato added as p2, now 2026-11-28T13:00:00Z)
  "a two-platform day reads back in Tamil": items Swiggy earned 640 and Zomato earned 410, today -> text "இன்று Swiggy-ல் வேலை, ₹640 வருமானம். இன்று Zomato-ல் வேலை, ₹410 வருமானம். எழுதட்டுமா?"
  "no Tamil read-back holds a yes word": every kind, a range, a fix and a removal, in text and say -> neither "ஆம்" nor "சரி"
lib/engine/dates.test.ts
  whenPhrase ta: today "இன்று", yesterday "நேற்று"; rangePhrase ta joins with "முதல்" and "வரை"
lib/record/count-days.test.ts (freshDb, seedWorker for selvi and ramesh, then countDays(readRecord(...), "2026-11-28", lang))
  selvi, FY 2026-27: Swiggy 74, Zomato 51, total 125, enough true; last year Swiggy 30
  selvi say in ta: "இந்த நிதியாண்டில் Swiggy 74 நாள், Zomato 51 நாள், மொத்தம் 125. ஒரு தளத்தில் 90, பல தளங்களில் மொத்தம் 120."
  ramesh: kind board; say is "पिछले 12 महीनों में 84 दिन। 90 के लिए 6 और।" and nothing more
```
```
e2e/gig.spec.ts
one entry for two platforms: fresh selvi -> கையால் சேர் -> pick Swiggy and Zomato -> Swiggy 640, Zomato 410 -> அடுத்து -> the card reads the Tamil text above and shows two groups -> சரி -> both days appear on Home
the speaker reads the card in Tamil: the stubbed speechSynthesis records one utterance with lang "ta-IN" and the card's say
this year's aggregator-days: fresh selvi -> /board shows Swiggy 74, Zomato 51 and 125, and last year's Swiggy 30
the page language follows the strings: selvi's <html lang> is "ta"; ramesh's stays "hi"
axe on Home and /board for selvi finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/gig.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the Tamil read-back and dates, the several-platform form, the grouped card, the card's voice, `countDays` and the Tamil tables.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: the gig pack in Tamil, one entry for two platforms`.

**First if time runs short:** the Tamil read-back and its voice. Then the two-platform form. `core-ta.ts` goes last: until it's filled Tamil screens stay off, and the beat runs with a Tamil card on English screens.

---

### Task 6: The Documents screen

**Files:**
- Create: `app/documents/page.tsx`, `components/documents-list.tsx`, `components/make-sheet.tsx`, `e2e/documents.spec.ts`
- Strings: `lib/i18n/documents.ts`
- Shared: none (Task 0 added the Everything row)

**Interfaces:**
- Consumes: Task 0's `listDocuments`; Task 1's `/documents/[id]`, its `?print=1`, `POST /api/documents` and the remove route; `dateLabel`, `rangePhrase`.
- Produces: `/documents` (the §6.5 row and the §6.9 wireframe).
  - **The list.**
    - The title "कागज़ात" with "+ बनाएँ".
    - Rows newest first: the title; the dates it covers; when it was made ("28 नवंबर, शाम 6:40"); and "रसीद {code}".
    - Each row has "[खोलें]" (open), "[PDF सहेजें]", which opens `/documents/<id>?print=1`, and "[भेजें]", which shares the row's `share` text with the same clipboard fallback as Task 1.
    - "सूची से हटाएँ" (remove from the list) asks "सूची से हटाएँ? रिकॉर्ड वैसा ही रहेगा।" with "रद्द" and "हटाएँ".
  - **Empty state:** "अभी कोई कागज़ नहीं बना". **Footer:** "हर कागज़ बनते समय का रिकॉर्ड दिखाता है।"
  - **"बनाएँ"** opens `MakeSheet` with "बोर्ड पैक का हिस्सा", shown to a construction worker whose state has a pack (`boardPackFor(worker.state)`) and going to `/board/pack`, and "पूरा रिकॉर्ड", which makes it and opens it. The third plan adds its hisaab and helpline-case rows here.
  - **Animation:** Task 0's `animated-list` slides new rows in and closes the gap a removal leaves, with neither movement under reduced motion.

- [ ] **Step 1: Write the failing tests.**

```
e2e/documents.spec.ts
an empty worker sees the empty state: as empty -> /documents -> "अभी कोई कागज़ नहीं बना"
documents list newest first with their receipts: fresh ramesh -> make the full record, log today, make it again -> two rows, the newer first, with different "रसीद" codes
removing from the list leaves the record: remove the older one -> one row; /log shows as many entries as before
PDF सहेजें from the list prints: stub window.print -> PDF सहेजें -> /documents/<id>?print=1 and window.print called once, after document.fonts.ready
भेजें shares the text: stub navigator.share -> called with text containing "शर्मा जी: ₹3,700 बाकी"
बनाएँ offers the board pack to a Delhi construction worker and only the full record to selvi
axe on /documents finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm e2e e2e/documents.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the screen, the list and the sheet.**
- [ ] **Step 4: Run it again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: the Documents screen`.

**First if time runs short:** the list with open and remove. Then PDF and share from the list. The animation goes last.

---

### Task 7: The core of Privacy

**Files:**
- Create: `lib/privacy-notice.ts`, `lib/privacy-notice.test.ts`, `lib/record/privacy.ts`, `lib/record/privacy.test.ts`, `app/privacy/page.tsx`, `components/consent-switch.tsx`, `components/delete-sheet.tsx`, `components/deletion-banner.tsx`, `app/api/consent/route.ts`, `app/api/account/delete/route.ts`, `app/api/account/stop/route.ts`, `e2e/privacy.spec.ts`
- Strings: `lib/i18n/privacy.ts`
- Shared:
  - `app/layout.tsx`: the banner;
  - `instrumentation.ts`: the sweep at start;
  - `lib/session.ts`: a worker whose wait has ended reads as gone;
  - `app/api/cards/confirm/route.ts`: the sweep after the response, through `after()`.

**Interfaces:**
- Consumes: Task 0's tables, `sessionWorker` and `sameOrigin`; Task 1's `POST /api/documents` with the record kind; `sha256Hex`; Phase 1 Task 13's service worker, when it exists.
- Produces:
  - **The notice** in `lib/privacy-notice.ts`:
    - `NOTICE_VERSION = "1"`.
    - `noticeRows(config: { elevenlabs: boolean; vercel: boolean; database: "postgres" | "pglite" }, lang: Lang): { who: string; what: string }[]`. The page reads `process.env` at request time and passes the config in.
    - **The rows**, written from the providers configured:
      - with a key, "ElevenLabs: बातचीत, सुनना और बोलना" and "Claude (Anthropic): ElevenLabs में चलकर बात समझता है";
      - with no key, the single row "अभी कोई बात बाहर नहीं जाती" (nothing you say leaves this server);
      - "Vercel, Neon: रिकॉर्ड रखते हैं" on the live link, "आपका अपना Postgres: रिकॉर्ड रखता है" with `DATABASE_URL`, and "यही सर्वर: रिकॉर्ड रखता है" on PGlite.
    - **The recordings:** with a key, plan 02 Task 15's two lines, in hi, en and ta as that task gives them: Daymark keeps a recording of each entry the worker speaks, which Privacy can turn off, and a recording may catch someone nearby. They're in the notice from the start, so `NOTICE_VERSION` stays "1". If plan 02's Task 15 is cut, they come out before anyone consents.
    - **The contact:** "सवाल या शिकायत: github.com/vedant-achh/daymark/issues". Then: "जवाब न मिले तो Data Protection Board of India में शिकायत कर सकते हैं।"
    - `noticeText(config, lang): string` joins what's shown. `noticeHash(config, lang) = sha256Hex(noticeText(...))`.
  - **Consent and deletion** in `lib/record/privacy.ts`:
    - `readConsent(db, workerId): Promise<boolean>`: the latest row's `on`. No row means off.
    - `readRecordings(db, workerId): Promise<boolean>`: the latest row's `recordings` while `on` is true, and false otherwise (B22).
    - `setConsent(db, workerId, input: { on: boolean; recordings?: boolean; how: "tap" | "words"; said?: string; mode: "tap" | "voice" | "chat"; noticeHash: string; shown: "checked" | "translated" }, { now, config, lang })`. It returns `Promise<{ ok: true } | { ok: false; reason: "notice_changed" | "tap_only" }>`.
      - It appends a row. A missing `recordings` carries the latest row's value, which starts as true.
      - Turning consent on needs `how: "tap"` (§9: given only by a tap on its switch). Words can only turn it off.
      - A hash that isn't the current notice's is `notice_changed`.
    - `startDeletion(db, workerId, input: { how: "tap" | "words"; said?: string; mode: "tap" | "voice" | "chat" }, { now })`. It returns `Promise<{ ok: true; deleteAfter: Date } | { ok: false; reason: "shared_demo" }>`.
      - A worker with a slug is the shared demo and is refused.
      - `deleteAfter` is `now` plus exactly 7 × 24 hours. A second start keeps the first date.
    - `stopDeletion(db, workerId): Promise<void>` and `pendingDeletion(db, workerId): Promise<{ deleteAfter: Date } | null>`.
    - `conversationIdsOf(db, workerId): Promise<string[]>`: each non-null `conversation_id` in entries and cards, listed once.
    - `sweepDeletions(db, now, hooks: { deleteConversations?: (ids: string[]) => Promise<void> } = {}): Promise<{ deleted: number }>`.
      - It acts on each deletion whose `deleteAfter` is now or earlier.
      - If the hook is given and throws, that account stays for the next sweep, and the log carries only its id and a reason code. Otherwise the worker row is deleted and the cascade takes the rest.
    - `maybeSweep(db, now, hooks?)`: returns at once if it ran less than 60 seconds ago (the last run is kept on `globalThis`).
  - **Where the sweep runs.** `instrumentation.ts` sweeps at start, and `/api/cards/confirm` calls `after(() => maybeSweep(...))`.
    - Neither a GET nor a layout ever sweeps (S3).
    - Instead, `currentWorker` treats a worker whose `deleteAfter` has passed as an unknown cookie, which is a read: a page past the date renders as gone without writing.
  - **Routes.**
    - `POST /api/consent` takes `{ on, noticeHash, recordings? }`. The server sets `how: "tap"`, `mode: "tap"`, and `shown: "checked"` for hi, en and ta. It answers 200 `{ on }`, 409 `{ reason: "notice_changed" }` or 403.
    - `POST /api/account/delete`, then `sessionWorker`. No session gives 401 `{ reason: "no_session" }`, the shared demo gives 403 `{ reason: "shared_demo" }`, and otherwise it answers 200 `{ deleteAfter }`.
    - `POST /api/account/stop`, again with `sessionWorker`, answers 200 `{}`.
  - **`/privacy`** (the §6.5 row and the §6.9 wireframe):
    - **"निजता", then "कौन क्या सुनता है" (who hears what)** with the rows and the contact.
    - **The switch "Daymark से बात और लिखना" [चालू]**: Task 0's Animate UI switch.
      - Under it: "रिकॉर्ड रखना ज़रूरी है, उसका कोई स्विच नहीं।"
      - When it's off: "बात और लिखना बंद है। हाथ से जोड़ना चलता रहेगा।"
    - **"अपना रिकॉर्ड लें" (take your record)**, with "[पूरा रिकॉर्ड, PDF]". It makes the record document and opens it.
      - Under it: "ब्राउज़र का डेटा मिटाने से यह फ़ोन आपके रिकॉर्ड से कट जाएगा।"
      - The CSV button joins here in the third plan.
    - **"[खाता मिटाएँ]" (delete the account)** opens the two-step `DeleteSheet` (§6.10 rules out a hold gesture):
      - **Step one** is "खाता मिटाएँ?" and "ये मिटेंगे: सारी एंट्री, कागज़ात, प्रोफ़ाइल, साथ काम करने वालों के नाम, आवाज़ की रिकॉर्डिंग, रिकॉर्ड वापस लाने का कोड, और ElevenLabs की बातचीत।" (a phrase comes out if its 28 Nov feature is cut), with "[पहले अपना रिकॉर्ड लें]", then "7 दिन बाद सब मिट जाएगा। तब तक ऐप खोलकर रोक सकते हैं।" and "आगे".
      - **Step two** is "(रद्द)" and a red "(हाँ, मिटाएँ)".
      - On the shared demo the button is replaced by "यह साझा डेमो है, इसे मिटाया नहीं जा सकता।"
  - **After a start**, the client deletes every key in `caches` when the service worker exists. The layout then shows `DeletionBanner` on every screen: "{n} दिन बाद मिट जाएगा" with "रोकें" (stop), where n is the days left, 7 on the first day. It uses the `dm-banner` class, so Task 1's print rules hide it.
  - **Phase 2 hand-offs.** `readConsent` gates Phase 2's token route and the dock. With consent off, Talk and Type stop and hand entry stays, as listed under Phase 2.

- [ ] **Step 1: Write the failing tests.**

```
lib/privacy-notice.test.ts
  "with no key no voice provider is named"; "the live link names Vercel and Neon"; "Docker with DATABASE_URL names its own Postgres"
  "the hash changes when the text does": hi vs en -> different hashes
lib/record/privacy.test.ts (freshDb)
  "no consent row means off; a tap turns it on; words only turn it off": setConsent on by words -> tap_only
  "a stale notice is refused": noticeHash "x" -> notice_changed
  "recordings start on and carry over": consent on with no recordings -> readRecordings true; recordings false -> false; a later change without recordings -> still false; consent off -> false
  "delete waits exactly 7 days": start at 2026-11-28T10:00:00Z; sweep at 2026-12-05T09:59:59.999Z -> the worker is there; at 2026-12-05T10:00:00Z -> the worker, its entries and its documents are gone
  "stop cancels": start, stop, sweep 8 days later -> still there
  "the shared demo can't be deleted": the slugged ramesh -> shared_demo
  "a failing conversation hook keeps the account": the hook throws -> deleted 0; the next sweep with a working hook -> deleted 1
  "conversationIdsOf lists each id once"
```
```
e2e/privacy.spec.ts
the switch logs consent: fresh ramesh -> /privacy -> the switch reads off -> tap -> on; reload -> on
export makes the record document: पूरा रिकॉर्ड, PDF -> /documents/<id> shows "पूरा रिकॉर्ड"
delete takes two steps and shows the banner everywhere: खाता मिटाएँ -> step one's text -> आगे -> हाँ, मिटाएँ -> "7 दिन बाद मिट जाएगा" on /, /log and /board -> रोकें -> the banner is gone
delete with no cookie schedules nothing: a request context with no cookie -> POST /api/account/delete -> 401; the demo ramesh has no pending deletion
the shared demo can't be deleted: a browser with no cookie -> /privacy -> "यह साझा डेमो है, इसे मिटाया नहीं जा सकता।" and no delete button
a cross-site delete is refused: Origin https://evil.example -> 403
axe on /privacy and on the open delete sheet finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/privacy.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the notice, the record functions, the routes, the screen, the sheets, the banner and the sweep's three call sites.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: privacy, consent, the printable record and delete with a 7-day wait`.

**First if time runs short:** the consent switch and its log. Then delete with the wait, the banner, stop and the sweep. Then export. Writing the notice from the configured providers goes last, with a fixed list until then.

---

### Task 8: The general pack for other states

**Files:**
- Create: `lib/packs/general.ts`, `lib/packs/general.test.ts`, `e2e/general-pack.spec.ts`
- Strings: `lib/i18n/general.ts`
- Shared: `lib/packs/board.ts` (Task 2's, one line in `boardPackFor`)

**Interfaces:**
- Consumes: Task 2's `BoardPack`, `FieldSpec`, `NATIONAL_HELP`, pack screen and `makeBoardDocument`; Task 3's `SignerSheet` and `signPages`; Task 4's review with `statementNeedsNoSigner: false`; Task 0's test route `state`.
- Produces:
  - **`generalPack(state: string): BoardPack`**, which `boardPackFor` returns for every state but "DL". The lead order is data (§5.5):

    | State | parts | signers | headings |
    |---|---|---|---|
    | BR | `statement`, `sign` | employer, union, officer | common |
    | MH | `sign`, `statement` | employer (contractor or developer), local_body (Gram Sevak, Municipal Corporation or Municipal Council) | common |
    | KA | `sign`, `statement` | employer, union, officer (labour inspector), local_body (gram panchayat) | "Form V(A)" to "Form V(D)" |
    | any other | `sign`, `statement` | employer, union, officer | common |

    The common headings are "नियोक्ता का पेज", "पंजीकृत संघ का पेज", "लेबर ऑफ़िस का पेज" and "स्थानीय निकाय का पेज". `local_body` uses the officer page's layout.
  - **Every general pack** has:
    - `asOf: null`;
    - `note` "यह सामान्य पैक है। अपने बोर्ड या CSC पर एक बार पूछ लें।" (this is the general version; check it once at your board or a CSC), printed on every page;
    - `statementNeedsNoSigner: false`, so the review opens without "no one" and the reason row hides;
    - `uploads: null`;
    - `fields: GENERAL_FIELDS`, the four the pages to sign print: `name` from the record, and `fatherName`, `post` and `presentAddress` as said, so a general pack counts 4;
    - `title` "बोर्ड पैक (सामान्य)" and `go` "कहाँ जाएँ: अपने बोर्ड का दफ़्तर या CSC";
    - `partLabels` sign "साइन का पेज: कौन साइन करेगा?" and statement "दिनों का बयान, हर नियोक्ता के हिसाब से";
    - `signerLabels`: union "पंजीकृत निर्माण संघ"; officer "लेबर ऑफ़िसर", or "श्रम निरीक्षक" in KA; local_body "ग्राम सेवक, नगर निगम या नगर परिषद" in MH and "ग्राम पंचायत" in KA;
    - the bring line "साथ ले जाएँ: हर कागज़ का असली, और बोर्ड जो माँगे".
  - **The help numbers** are always on, as `help: NATIONAL_HELP` from Task 2. A state's own number joins only once its source has been opened, and none has yet.
  - **The office language** is Hindi for BR, UP, MP, RJ, HR, JH, CG, UK and HP, and English elsewhere until the third plan adds the state's language.
  - **The statement** is Task 4's review and document, unchanged. It's the 2018 Model Welfare Scheme's detail: days per employer with phones, sites and dates.

- [ ] **Step 1: Write the failing tests.**

```
lib/packs/general.test.ts
  "Bihar leads with the statement": generalPack("BR").parts[0] is "statement"
  "Maharashtra, Karnataka and an unchecked state lead with the pages to sign and carry the statement": parts are ["sign", "statement"] for MH, KA and UP
  "Maharashtra offers the local body and no union"; "Karnataka's headings are Form V(A) to V(D)"
  "every general pack has the three national numbers, the general note and no as-of line"
  "Delhi keeps its exact pack": boardPackFor("DL").id is "delhi"
  "a general review opens without a signer": declarationReview(ramesh fixture with state BR, no answers, "2026-11-28", generalPack("BR")) is not null and its reason is null
```
```
e2e/general-pack.spec.ts
a Bihar worker's pack leads with the statement: freshWorker(page, "ramesh", undefined, "BR") -> /board -> बोर्ड पैक बनाएँ -> the general note, part 1 the statement, the three numbers -> the statement -> the review -> __speech("end") -> मैंने जाँच लिया -> the document shows the general note and "NALSA"
a Maharashtra worker leads with the pages to sign: state MH -> part 1 is the pages to sign; the sheet offers "स्थानीय निकाय"
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/general-pack.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the data, the lookup line and the strings.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: the general board pack for every other state`.

**First if time runs short:** the unchecked-state pack (pages to sign, then the statement), which covers every state. Then Bihar's statement-first order. The Maharashtra and Karnataka signer lists go last.

---

### Task 9: The restore code (B24)

Opus builds this task. Before it merges, a reviewer who didn't write it checks the diff against S1, S5, S8, S11, S12, S13 and S18 and against the tests below.

A worker who changes phones, or clears the browser, loses the cookie that ties the phone to the record. This code brings the record back.

**Files:**
- Create: `lib/record/restore.ts`, `lib/record/restore.test.ts`, `app/api/restore/route.ts`, `app/api/restore/new/route.ts`, `app/restore/page.tsx`, `components/restore-code-sheet.tsx`, `components/restore-form.tsx`, `e2e/restore.spec.ts`
- Strings: `lib/i18n/restore.ts`
- Shared:
  - `app/privacy/page.tsx`: one row, separate from plan 02 Task 15's two mounts;
  - plan 04's first run, two lines the controller adds when those tasks run, since plan 04's text isn't changed this round: a link "पुराना रिकॉर्ड वापस लाएँ" to `/restore` on Task 10's welcome step, and a mount of `RestoreCodeSheet` in Task 11's flow after the first entry saves and before the install offer.

**Interfaces:**
- Consumes: Task 0's `restoreCodes` table, `sameOrigin` and `sessionWorker`; Phase 1's `readJsonObject`, `WORKER_COOKIE` and `workerCookie`; `sha256Hex`; `speak`.
- Produces:
  - **The code** in `lib/record/restore.ts`:
    - `newRestoreCode(db, workerId): Promise<{ ok: true; code: string } | { ok: false; reason: "demo" }>`. It draws 16 digits with `randomInt(0, 10)` from `node:crypto`, which is 53 bits. It formats them as four groups of four ("4821 0937 5512 6604") and stores only `sha256Hex` of the 16 digits, replacing the worker's old row in one statement. A worker with a slug or with `demo` set, which covers the shared demo and plan 04's visitor copies, gets none.
    - `restoreCodeDigits(typed: string): string | null` takes out spaces and hyphens and turns Devanagari and Tamil digits into Latin ones. It gives the 16 digits, or null for anything else.
    - `restoreRecord(db, currentWorkerId: string | null, typed: string): Promise<{ ok: true; workerId: string; code: string } | { ok: false; reason: "bad_code" | "no_match" | "has_entries" }>`.
      - It finds the row by the hash's index, then compares the two 32-byte digests with `timingSafeEqual`.
      - A match rotates the code: the old hash goes, and the new code comes back so the screen can show it.
      - If the phone's current worker is a real record (no slug, `demo` not set) that already has entries, the answer is `has_entries` and nothing moves. Daymark never merges two records. A demo or visitor copy doesn't count, so the live link's copy never blocks a restore.
    - `hasRestoreCode(db, workerId): Promise<boolean>`, which Privacy's row reads.
    - B24 keeps a plain SHA-256. Keying it with the cookie secret (HMAC-SHA-256) is a one-line change, and the security review decides.
  - **Routes**, POST only, in S1's order, each answering with `cache-control: no-store`:
    - `POST /api/restore/new` takes `{}` and uses `sessionWorker`, so there's no demo fallback. It answers 200 `{ code }`, 401, or 403 `{ reason: "demo" }`.
    - `POST /api/restore` takes `{ code }`, a string of at most 40 characters, and gets the phone's current worker from `sessionWorker`, which is null on a new phone. S1's `currentWorker()` would fall back to the demo Ramesh, who has entries. On a match it sets the found worker's cookie with `WORKER_COOKIE` and `workerCookie`, as plan 04's `POST /api/start` does, and answers 200 `{ code }` with the new code. Otherwise it answers 422 `{ reason }`.
    - The code travels only in these POST bodies. It never goes in a URL, a log line, an error, a page's props or the RSC payload, and no route logs a body (S8, S11).
  - **No rate limit in app code.** The limit is a Vercel firewall rule on `POST /api/restore` keyed by IP, for example 10 requests a minute, which the controller adds with the live link. The firewall doesn't bill the requests it blocks.
  - **Showing the code**, in `RestoreCodeSheet`:
    - First run opens it once, after the worker's first entry saves (see Shared above). Home never opens it, so the seeded and test workers in every other journey never see it. It posts `/api/restore/new` when it opens and keeps the code only in its own state, which it clears on close.
    - It shows "आपका रिकॉर्ड वापस लाने का कोड" and the four groups in large Latin digits (`tabular-nums`, `user-select: all`). A 48 px "सुनें" reads the digits one at a time through `speak`.
    - Then the PIN line, as B24 gives it: "इसे PIN की तरह संभालकर रखें। जिसके पास यह कोड होगा, वह आपका रिकॉर्ड खोल सकता है।" In English: "Keep it like a PIN. Anyone who has this code can open your record."
    - Then "इसे लिख लें। फ़ोन बदले या खो जाए, तो इसी कोड से रिकॉर्ड वापस आएगा।" and a 64 px "मैंने लिख लिया".
    - Privacy's row "रिकॉर्ड वापस लाने का कोड" has "[नया कोड बनाएँ]", with "पुराना कोड काम करना बंद कर देगा।" under it. A tap makes a new code, which replaces the old one, and shows it in the same sheet. With no code yet, the button reads "[कोड बनाएँ]" and the line under it goes. On a demo record the row reads "यह डेमो रिकॉर्ड है, इसका कोड नहीं बनता।" Task 7's line under "अपना रिकॉर्ड लें" gains a second sentence: "कोड डालकर यह फ़ोन फिर जुड़ जाएगा।"
  - **Using the code**, on `/restore`:
    - `RestoreForm` has one field with `inputmode="numeric"`, `autocomplete="off"` and `spellcheck="false"`, which groups the digits in fours as they're typed, and a 64 px "वापस लाएँ".
    - On a match, `RestoreCodeSheet` shows the new code, then Home opens on the old record.
    - The errors: `no_match` "यह कोड किसी रिकॉर्ड से नहीं मिला। अंक फिर से देखें।"; `bad_code` "कोड में 16 अंक होते हैं।"; `has_entries` "इस फ़ोन पर पहले से एंट्री हैं, इसलिए यहाँ पुराना रिकॉर्ड नहीं आ सकता।"
  - A restore doesn't sign the old phone out. A PIN for a shared or lost phone stays F11.
  - Deleting the account deletes the code, through `workerId()`'s cascade.

- [ ] **Step 1: Write the failing tests.**

```
lib/record/restore.test.ts (freshDb)
  "a new code is 16 Latin digits in four groups of four": /^\d{4} \d{4} \d{4} \d{4}$/
  "only the hash is stored": the row's hash is sha256Hex of the 16 digits, and no column of restore_codes holds the digits
  "spaces, hyphens and Devanagari or Tamil digits read as the same code"
  "a new code replaces the old one": newRestoreCode twice -> the first code gives no_match
  "a match moves to that record and rotates the code": the code -> ok with the worker's id; the old code again -> no_match; the returned code -> ok
  "a phone that already has entries keeps its own record": has_entries, and the code still works afterwards
  "a demo or visitor copy doesn't block a restore": current worker with demo set and seeded entries -> ok
  "a demo record gets no code": the slugged ramesh -> demo; a worker with demo set -> demo
  "deleting the worker deletes its code"
```
```
e2e/restore.spec.ts
the sheet shows a code once: the test route's "empty" worker (no slug, so not a demo) with one hand entry -> /privacy -> कोड बनाएँ -> four groups of four and सुनें -> मैंने लिख लिया -> reload -> no code on the page
another phone gets the record back: a second context with no cookie -> /restore -> the code -> Home shows that worker's entry, and the sheet a different code; a third context with the old code -> "यह कोड किसी रिकॉर्ड से नहीं मिला"
a phone that holds another record keeps it: a context on a test copy of ramesh -> /restore -> the code -> "इस फ़ोन पर पहले से एंट्री हैं…", and Home still shows रमेश
the shared demo can't make a code: no cookie -> POST /api/restore/new -> 401; the slugged ramesh -> 403 demo
the code shows up nowhere outside its sheet: no request URL, and no page.content() of /, /privacy or /restore after the sheet closes, holds its 16 digits
Privacy makes a new code: नया कोड बनाएँ -> a new code; the old one -> no_match
a cross-site restore is refused: Origin https://evil.example -> 403
axe on the sheet and on /restore finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/restore.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the code functions, the two routes, the sheet, the form and Privacy's row.** First run's link and sheet go in once plan 04's Tasks 10 and 11 are in, with a journey there: "first run's first entry opens the code sheet before the install offer".
- [ ] **Step 4: Run them again, then the security review.** Expected: PASS, and the reviewer's findings fixed or written down for the owner.
- [ ] **Step 5: Commit** `feat: the restore code, shown once and kept only as a hash`.

**First if time runs short:** making the code, using it, and Privacy's row. Then first run's sheet and link. The speaker button goes last.

---

### Task 10: Co-worker references (B25)

The board may phone someone who worked beside the worker. This task lets the worker name up to two people for each employer, and the Self Declaration lists them.

**Files:**
- Create: `lib/record/coworkers.ts`, `lib/record/coworkers.test.ts`, `app/api/coworkers/route.ts`, `app/api/coworkers/remove/route.ts`, `components/coworkers-panel.tsx`, `e2e/coworkers.spec.ts`
- Strings: `lib/i18n/coworkers.ts`
- Shared:
  - `app/employer/[id]/page.tsx` (Phase 1 Task 12's employer screen): one mount of `CoworkersPanel`, under the employer's phone;
  - Task 4's `lib/engine/declaration.ts`: the review's employers carry their co-workers, the hash covers them, and the document's employer table gets a column;
  - Task 4's `lib/record/declaration.ts`: `readDeclarationReview` and `makeDeclaration` read each employer's co-workers in the same read as the days;
  - Task 4's `app/board/pack/declaration/page.tsx`: one block under each employer.

**Interfaces:**
- Consumes: Task 0's `coworkers` table and `sameOrigin`; Phase 1's `currentWorker`, `readJsonObject` and `isStorable`; the 12-digit rule in Global Constraints.
- Produces:
  - **The rows** in `lib/record/coworkers.ts`:
    - `addCoworker(db, workerId, employerId, input: { name: string; phone?: string }): Promise<{ ok: true; id: string } | { ok: false; reason: "too_many" | "bad_name" | "bad_phone" | "looks_like_id" | "no_employer" }>`.
      - The employer is looked up with `and(eq(employers.id, id), eq(employers.workerId, workerId))` (S18), so another worker's employer is `no_employer`.
      - Two per employer at most (`MAX_COWORKERS = 2`); a third is `too_many`.
      - The name is 1 to 60 characters once trimmed, passes `isStorable`, and holds no Bidi or control character (S4). A run of 12 or more digits in it is `looks_like_id`, and nothing is stored.
      - The phone is optional. With spaces, hyphens and a leading +91 or 0 taken out, it must be 10 digits starting with 6, 7, 8 or 9, and it's stored as those 10. Anything else is `bad_phone`, a 12-digit Aadhaar number included.
    - `listCoworkers(db, workerId, employerId): Promise<{ id: string; name: string; phone: string | null }[]>`, oldest first.
    - `removeCoworker(db, workerId, id): Promise<boolean>`, a hard delete scoped by the worker.
  - **Routes**, POST only, in S1's order: `POST /api/coworkers` takes `{ employerId, name, phone? }` and answers 200 `{ id }` or 422 `{ reason }`; `POST /api/coworkers/remove` takes `{ id }` and answers 200 `{}`.
  - **`CoworkersPanel({ employerId, rows })`** on the employer screen, though not on a platform's:
    - The heading "साथ काम करने वाले", then each row: the name, the phone or "नंबर नहीं", and a 48 px "हटाएँ" that asks "हटाएँ?" in place, with "हाँ, हटाएँ" and "रहने दें".
    - "+ साथ काम करने वाला जोड़ें" (48 px) opens a sheet. It's gone once there are two.
    - The sheet has "नाम", "फ़ोन (अगर हो)" with `inputmode="tel"`, then "पहले उनसे पूछ लें: बोर्ड उन्हें फ़ोन कर सकता है" right above a 64 px "जोड़ें". The line shows every time, and it isn't a checkbox. In English: "Ask them first: the board may phone them."
    - Under the panel: "Daymark इन्हें किसी को नहीं भेजता। ये सिर्फ़ आपकी स्व-घोषणा में छपते हैं।"
  - **On the review and the declaration** (Task 4's files):
    - Under each employer the review shows "साथ काम करने वाले: सुरेश 99xxxxxx07, रमेश (नंबर नहीं)", with the middle six digits hidden on screen.
    - The declaration document lists them in a column "साथ काम करने वाले" with the full numbers, since the board would call them. Its `share` text leaves them out.
    - `reviewHash`'s canonical adds each employer's co-worker ids. Adding or removing one after the review opened brings the review back with the new list, as a changed day does.
  - Nothing else carries them: no tool, share or export, only the declaration document the worker makes. Deleting the employer or the account deletes them by cascade.

- [ ] **Step 1: Write the failing tests.**

```
lib/record/coworkers.test.ts (freshDb, seeded ramesh)
  "two per employer, and a third is refused": too_many
  "a phone is kept as its 10 digits": "+91 98765-43210" -> "9876543210"; "098765 43210" -> "9876543210"
  "a 12-digit number is refused as a phone and not stored": "1234 5678 9012" -> bad_phone; listCoworkers is empty
  "a name holding a run of 12 digits is refused and not stored": looks_like_id
  "another worker's employer is refused": no_employer
  "removing one deletes it, and deleting the worker deletes the rest"
  "the review lists each employer's co-workers, and adding one changes the review hash"
```
```
e2e/coworkers.spec.ts
the ask line shows before saving, and the review lists the co-worker: /employer/<sharma> -> the add sheet shows "पहले उनसे पूछ लें: बोर्ड उन्हें फ़ोन कर सकता है" -> सुरेश, 9988776607 -> जोड़ें -> /board/pack/declaration shows "सुरेश 99xxxxxx07"
the declaration document carries the full number: the gate opens as in Task 4's journey -> मैंने जाँच लिया -> /documents/<id> shows "सुरेश" and "9988776607", and its share text holds neither
after two, the add button is gone
a cross-site add is refused: Origin https://evil.example -> 403
axe on the panel and on the open sheet finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/coworkers.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement the rows, the routes, the panel, the review's block and the document's column.**
- [ ] **Step 4: Run them again, with Task 4's tests.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: co-worker references on the employer screen and the Self Declaration`.

**First if time runs short:** the panel and the review's list. Then the document's column. The in-place confirm on "हटाएँ" goes last.

---

## Interfaces for Phase 2

Plan 02 doesn't name these functions yet. Its `open_screen` enum has only `home` and `employer`, and needs `board_pack` and `declaration_review`. The controller checks each row against plan 02's contract.

| Phase 2 tool | Function in this plan | Task |
|---|---|---|
| `fill_form` | `readBoardPack(db, workerId, now): Promise<PackView \| null>`, giving each field's value, source and whether it's missing, plus `next` | 2 |
| `set_form_field` | `checkPackAnswer(field, value, employers)` checks one field as it's heard. `setPackAnswers(db, workerId, answers, { now })` saves them all on the yes to the filled form card. The signer and the reason are fields too. | 2 |
| `open_screen` (the review) | `readDeclarationReview(db, workerId, now, lang)`, giving `{ review, say }`, where `say` is the warning | 4 |
| `make_document` (the declaration) | `makeDeclaration(db, workerId, { reviewHash, how: "words", said, warning, mode }, { now, lang })`. It refuses without the phrase and refuses a stale hash. | 4 |
| `make_document` (the other parts) | `makeBoardDocument(db, workerId, { part }, { now, lang })` | 2, 3 |
| `export_record` | `makeRecordDocument(db, workerId, { now, lang })` | 1 |
| `share_document` | `getDocument(db, workerId, id)`. Text sends `model.share`. Print opens `/documents/<id>?print=1`. | 0, 1 |
| `count_days` | `countDays(view, today, lang)`, with the counts and a `say` that stops at how many days are left | 5 |
| `prepare_consent` | `setConsent(db, workerId, { on: false, how: "words", said, mode, noticeHash, shown }, { now, config, lang })`. Words can only turn it off. | 7 |
| `prepare_delete` | `startDeletion(db, workerId, { how: "words", said, mode }, { now })`; "रोकें" is `stopDeletion` | 7 |
| Deleting conversations | `sweepDeletions(db, now, { deleteConversations })`, with `conversationIdsOf(db, workerId)` | 7 |
| The consent gate | `readConsent(db, workerId)`. The token route answers 403 `{ reason: "no_consent" }` when it's false, and the dock's Talk and Type open `/privacy`'s switch. | 7 |

## Seams with the third plan

- **Strings.** It adds its own `lib/i18n/<file>.ts`, with hi, en and ta, and one import and spread line in `lib/i18n.ts`.
- **Tamil.** A file without `ta` blocks Tamil screens for everyone.
- **Migrations.** Its tables go into Task 0 before Task 0 runs, or into a migration generated after Task 0 merges.
- **Documents.** The hisaab card and the case summary call `saveDocument` with their own `kind` and a `DocModel`, print through `/documents/[id]`, and add their rows to `components/make-sheet.tsx`.
- **Settings** reads and writes the pack's profile answers through `readAnswers` and `setPackAnswers`: `fatherName`, `dob`, `post`, `presentAddress`, `nomineeName` and `nomineeRelation`.
- **CSV.** Its button goes under "अपना रिकॉर्ड लें" in `app/privacy/page.tsx`, and its route follows S18.
- **Help** can import `NATIONAL_HELP` from `lib/packs/board.ts`.
- **Languages.**
  - Task 5 sets the pattern for a new language: `ScreenLang`, the read-back templates, `whenPhrase` and `rangePhrase`, and a `ta` table per file.
  - In an unchecked language, the checked Hindi and English text shows beside the warning in `components/declaration-review.tsx` and the consent notice in `app/privacy/page.tsx`.
  - The office copy of a general pack moves to the state's language once that language exists.
- **In neither plan's list**, though the master plan puts them in Phase 3: the settlement check (B8, "if time allows"), the pass over every state in §6.6, and the Phase 4 submission checklist. Phase 3's exit test, §10.1's demo script run end to end twice in a row, needs both plans merged.

## In the third plan, not here

Help and the case PDF (B13); the languages beyond the beat's Tamil (B15); the hisaab card; the CSV export; the about page (B19); the live link and per-visitor copies (B18); Settings; the first run's tap path.

## Questions the spec doesn't settle, with the answers this plan takes

- **The footer.** The research wording uses banned words. This plan's text: "This is a record you kept yourself. You can show it to a labour office, a helpline or the board. It is not a government document." The last sentence changed on 28 Nov, from the pain-point audit.
- **A pack under 90 days.** It opens at any count and says how many are left, with nothing that suggests adding days.
- **A phone that can't speak the warning.** The button opens on the speech's end, on its failure, or after 20 seconds, and the document says whether the warning was spoken or shown.
- **The consent default.** No row means off, the demo workers included. The presenter taps the switch once before a voice demo.
- **Deleting the shared demo worker.** Refused, by its slug.
- **Where profile answers live.** In their own table, which Settings shares.
- **The copy in the worker's language.** Made only when that language differs from the office's. It's the first thing to cut.
- **Removing a document from the list.** A hard delete, since documents aren't the record.
- **Fee amounts.** Not given, only "फ़ीस नकद में", because they may have changed.
- **The general pack's statement.** It goes through the same review gate as Delhi's.
- **B11's renewal date.** It needs the registration's validity period, which the research doesn't give. It stays out until that's sourced.
