# Daymark 04: Help, Languages, Sharing, About and the Live Link Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the features plans 02 and 03 leave out: Help and the case summary (B13), every screen and read-back in English and the 22 scheduled languages (B15), the weekly hisaab card sent to WhatsApp (B9), the CSV export, Settings, the tap path of first run (B1), the about page for judges (B19), the live link's per-visitor copies (B18) and Phase 1's service worker. It starts by fixing the demo week, so the demo sentence works on any day.

**Architecture:** Pure functions in `lib/engine` build the help list, the case summary, the hisaab card, the CSV rows and the read-backs in every language. `lib/record` saves through the functions plans 01 and 03 already wrote, and copies a demo worker for a visitor on that visitor's first write. Documents reuse plan 03's frozen `DocModel` and its `/documents/[id]` page. Translations are written into string files at build time, one file per language and batch, so a translation task only creates files. Task 2 makes this plan's shared edits once, and the rest run in parallel worktrees beside plan 03's tasks.

**Tech Stack:** As in Phase 1 and plan 03: Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3, drizzle-orm 0.45.4, motion 14.14.0, Phosphor 2.1.10, Playwright 1.65.1 with axe. New: `lenis` 1.3.29 (Task 12) and `dotted-map` at an exact version Task 13 pins. GodUI parts are copied in as source. There's no runtime translation provider, no PDF library and no new database table.

**Spec:** `docs/superpowers/specs/2026-11-27-daymark-round2-design.md`, mainly §6.1 (B1, B9, B13, B15, B18, B19), §6.5, §6.6, §6.7, §6.10, §8.3, §10.4 and §11. Help numbers come from `docs/research/domain-rules.md` §8. The about page's parts come from `docs/research/godui.md` and `docs/research/ui-parts-api.md`. Plan 03 (`docs/superpowers/plans/2026-11-28-daymark-03-board-gig-documents-privacy.md`) and plan 02 (`docs/superpowers/plans/2026-11-28-daymark-02-agent.md`) define most of what this plan consumes.

## Running in parallel

Each task runs in its own worktree. A task depends on another only where it calls code that task writes.

| Task | Hours | Needs | Shared files it edits |
|---|---|---|---|
| 0 The demo week | 1 | none | `lib/engine/dates.ts` (one export), `lib/record/seed.ts` (one line) |
| 1 Service worker and offline | 1.5 | 2 | `app/layout.tsx` (three mounts), `app/manifest.ts`, `next.config.ts`, `playwright.config.ts` |
| 2 This plan's seams | 2 | plan 03 Task 0 | `lib/i18n.ts` (imports and spreads), `app/layout.tsx`, `app/fonts.ts`, `app/globals.css`, `app/page.tsx`, `components/everything-sheet.tsx`, `components/dock.tsx`, `components/demo-banner.tsx` |
| 3 Language foundation | 2 | 2, plan 03 Task 5 | `lib/engine/types.ts`, `lib/i18n.ts`, `lib/engine/dates.ts`, `lib/engine/money.ts` |
| 4 Read-backs in 20 more languages | 2.5 | 3 | `lib/engine/readback.ts`, `lib/engine/dates.ts` |
| 5 Help | 1.5 | 2 | none |
| 6 The case summary | 2 | 5, plan 03 Tasks 1 and 6 | `components/help-list.tsx` (Task 5's), `components/make-sheet.tsx` (one row) |
| 7 The hisaab card | 2 | 0, 2, 6, plan 03 Tasks 1 and 6, Phase 1 Task 12 | `app/employer/[id]/page.tsx` (one button), `components/make-sheet.tsx` (one row, after Task 6's) |
| 8 CSV export | 1.5 | 2 (the button: plan 03 Task 7) | `app/privacy/page.tsx` (one button) |
| 9 Settings | 2.5 | 3, plan 03 Tasks 2 and 7 | `components/card-flow.tsx` (one condition) |
| 10 First run: start to consent | 2 | 3, plan 03 Task 7 | none |
| 11 First run: profile to install | 2 | 9, 10 | none |
| 12 About: story and motion | 2 | none | `package.json` |
| 13 About: the GodUI parts | 2 | 12 | `package.json` |
| 14 Per-visitor copies | 2.5 | plan 03 Task 7 | `lib/session.ts`, the five `app/api/cards/*` routes and `app/api/consent/route.ts` (one line each) |
| 15 Cookies, HSTS and the route sweep | 1.5 | 14, plans 02 and 03 merged | `lib/session.ts`, `next.config.ts`, `docker-compose.yml`, every POST route (one line each) |
| 16 The §6.6 states | 2 | 1, 5 to 11 | this plan's screens only |
| 17 Translate core, group A | 2 | 4 | none |
| 18 Translate core, group B | 2 | 4 | none |
| 19 Translate plan 03's strings, group A | 2 | 3, plan 03 merged | none |
| 20 Translate plan 03's strings, group B | 2 | 3, plan 03 merged | none |
| 21 Translate plans 02 and 04's strings, group A | 2.5 | 3, plan 02 merged, 5 to 13 | none |
| 22 Translate plans 02 and 04's strings, group B | 2.5 | 3, plan 02 merged, 5 to 13 | none |
| 23 Native checks and the gate | 1.5 | 17 to 22 | `lib/engine/languages.ts` (flags), the hi, en and ta tables |

Total: 47 implementer-hours. The longest chain is plan 03 Task 0, then 2, 3, 4, 17 and 23, about 11 hours plus the wait for plan 03's Task 5. Tasks 0 and 12 can start now.

- **Waves.** Wave 0: 0 and 12. Wave 1, after plan 03's Task 0: 2. Wave 2: 1, 3, 5, 8, 13. Wave 3: 4, 6, 9, 10, 14. Wave 4: 7, 11, 17, 18. Wave 5: 15, 16, 19 to 22. Wave 6: 23.
- **Migrations.** This plan adds none. A visitor copy is a `workers` row with `demo` true and no slug, the device prefs are a cookie, help numbers are data in `lib/help.ts`, cases and hisaab cards are rows in plan 03's `documents`, the profile is plan 03's `pack_answers`, and setting and profile cards are signed tokens (Task 9). If a task here comes to need a table, it adds the table to `lib/db/schema.ts` and runs `pnpm db:generate` itself. If another plan's migration merges first, the controller deletes that task's generated files and runs `pnpm db:generate` again on the merged schema.
- **Strings.** Task 2 creates every strings file this plan's features use and wires them through plan 03's registry, with `hi`, `en` and `ta` in each. It also creates the 60 empty batch files for the 20 other languages. After that, each task writes only to its own files, so no two tasks touch `lib/i18n.ts`.
- **Why the 20 other languages aren't in the feature files.** Client components import the feature files, so 23 languages there would send every table to every phone, about a megabyte. Twenty languages in one file would also put all six translation tasks in the same files at once. So each language sits in its own batch files. `lib/i18n/all.ts` registers them on the server through `registerStrings`, an addition to plan 03's registry, and the root layout sends a phone only its own language's table.
- **Ports and e2e.** As in plan 03: `$env:PORT = "31xx"; pnpm e2e`, and each task's journeys go in their own spec file, named in the task.
- **Cut order** (§11, first cut first): Tasks 12 and 13; Task 14 (the live link then falls back to one shared copy with a reset button); Task 8; Task 7; the 20 unchecked languages (Tasks 4 and 17 to 22). Tamil and the live link are cut last, and neither is this plan's to cut.

## Global Constraints

Every rule in plan 01's and plan 03's Global Constraints binds, S1 to S18 and the banned words included. The ones these tasks lean on:

- Engine and record tests run under `node --test` with relative `.ts` imports and no `next/*`. `now: Date` is injected and "today" is the IST date. Money is integer paise.
- A card saves only through `confirm()`. Profile data saves on its own button, which is the yes.
- Copy: §6.7's words win; "आप"; dates like "शनिवार, 28 नवंबर"; ₹ with Indian grouping; no em or en dashes in UI strings.
- Design: targets of 48, 64 and 96 px with 8 px between; logical CSS properties; Phosphor icons only; a reduced-motion version of every animation; transform and opacity only; nothing loops unless something is live.
- `<html lang>` is the language the strings are actually in.
- Executors don't run git. The controller commits by explicit path. The shell is PowerShell.
- `.superpowers/quality-skills.md` heads every task below. The implementer and the reviewer read it before the task starts and work with the skills and live docs it names.

**Added by this plan**

- **Strings.** Each `lib/i18n/<file>.ts` follows plan 03's rule: `hi`, `en` and `ta`, every key with the file's prefix. Every feature task fills its keys in all three, the Tamil as Claude's draft until the Tamil check, because a file without `ta` keeps Tamil screens off for everyone. The 20 other languages live in `lib/i18n/more/<code>/<batch>.ts`, each exporting `table: Batch`, where `Batch = Partial<Record<MessageKey, Message>>`. The batches are `core` (Phase 1's table and the read-back templates), `p03` (plan 03's files) and `p0204` (plan 02's and this plan's files).
- **Digits.** Latin digits on screen in every language. Each language's Intl locale carries `-u-nu-latn`.
- **Help numbers** come only from `docs/research/domain-rules.md` §8, and every row cites its line there. A `tel:` link holds digits and `+` only.
- **Documents** follow plan 03's rules: code writes them, a saved one never changes, and every page carries plan 03's `printFooter`.
- **Words.** The banned words stay out of every language, the 20 translated here included. Each translation file's top comment lists the forms it avoided in that language.
- **Bills.** Nothing in this plan fetches the live site in a loop. Tests run against local servers. The deploy itself is the submission day's job (see the appendix).

## Review Focus

1. **The demo sentence on a weekday.** "Sharma ji ke yahan Monday se Saturday kaam kiya" on Monday 30 Nov, or any weekday, finds no duplicate days, and Ramesh's numbers don't move. Test: Task 0, "the demo week holds no Sharma entries" for a Monday, a Wednesday, a Saturday and a Sunday.
2. **Many visitors on the live link.** A cookieless write never reaches the shared demo, two visitors never see each other's days, and a burst that fills the cap doesn't lock judges out for a day: the idlest copy goes first. Test: Task 14, "at the cap the idlest copy goes" and "two visitors don't see each other".
3. **A formula in a name.** An employer called `=HYPERLINK("x")` exports as text, not as a live formula. Test: Task 8, "an employer named with a formula exports as text".
4. **A right-to-left language.** An Urdu worker gets `dir="rtl"`, mirrored arrows, and amounts and receipt codes that read whole. Test: Task 16, "Urdu screens run right to left and keep numbers whole".
5. **Offline after a worker change.** The offline copy of Ramesh's Home never shows after a switch to Selvi or after a visitor copy is made. Test: Task 1, "switching workers clears the offline copy".

Also tested where they belong: a phone number from the pack data with hyphens becomes a `tel:` of digits only (Task 5), and a cookieless judge can reach Talk (Task 14).

## Contracts with the other plans

**Plan 02 expects these from plan 03's `agentHooks`, and plan 03 doesn't list them, so this plan builds them.** Each lives in its own module, and plan 02's `agentHooks` imports them by name. Plan 02's names win, and the controller renames here if they differ.

| Plan 02 hook | This plan's function | Task |
|---|---|---|
| `help(topic, lang)` | `helpHook(worker, topic, lang)` in `lib/help.ts` | 5 |
| `makeDocument("case", …)` | `caseHook(db, workerId, { employerId }, { now, lang })` in `lib/record/case.ts` | 6 |
| `makeDocument("hisaab", …)`, and plan 02 Task 10's settlement offer | `hisaabHook(db, workerId, { employerId }, { now, lang })` in `lib/record/hisaab.ts` | 7 |
| `exportRecord("csv")` | `csvHook(lang)` in `lib/engine/csv.ts`, giving `{ say, path: "/api/export/csv" }` | 8 |
| `prepareSetting(setting, value, lang)` and `confirm("setting", …)` | `settingCard(db, workerId, setting, value, lang, { now })`, a signed card, and `POST /api/settings/confirm`, which `confirmers.setting` posts to | 9 |

- **First run.** Tasks 10 and 11 produce exactly what plan 02's contract asks for: the worker row and a signed cookie in place before the consent step ends; `setFirstRunField` and `confirmFirstRun` with the reply shapes plan 02 gives; and one place after the consent and before the install offer where `<FirstRunVoice onDone />` mounts, with the tap form beside it. One addition to plan 02's call: on the voice path each request carries `heard`, the fields accepted so far, because nothing is stored before the yes. `confirmers.profile` posts to `POST /api/start/confirm`.
- **Screens.** `/help`, `/settings` and `/about` exist after Tasks 5, 9 and 12, for `open_screen`.
- **Languages.** `languageOf(lang).voice` tells plan 02 whether Talk speaks or opens chat (§8.3), and `languageOf(lang).speech` is the speech locale.
- **`writer()`** (Task 14). Plan 02's routes that write (agent cards, usage counts) resolve the worker through it. Its token route keeps `sessionWorker`: a cookieless judge gets a session when tapping the consent switch, because plan 03's `POST /api/consent` goes through `writer()`.
- **`demoWeek`** (Task 0) is the week plan 02's agent prompt uses for the demo sentence.

**Plan 03.** This plan consumes:
- from Task 0, the strings registry (`Message`, `CoreKey`, `MessageKey`, the merge), `saveDocument`, `getDocument`, `DocDraft`, `DocModel`, `receiptOf`, `sessionWorker`, `sameOrigin` and `speak`;
- from Task 1, `/documents/[id]`, `?print=1` and its share helper;
- from Task 2, `readAnswers` and `setPackAnswers`;
- from Task 5, the `ScreenLang` pattern and the Tamil read-back;
- from Task 6, `components/make-sheet.tsx`;
- from Task 7, `noticeRows`, `noticeText`, `noticeHash`, `NOTICE_VERSION`, `setConsent`, `readConsent`, `POST /api/consent`, `sweepDeletions` and `app/privacy/page.tsx`;
- from Task 8, `NATIONAL_HELP`. After both plans merge, the controller builds `NATIONAL_HELP` from `lib/help.ts`'s rows, so one list holds the numbers.

Where a name differs once plan 03 lands, plan 03's name wins.

## File structure

```
lib/engine/languages.ts     the 23 languages as data (Task 2)
lib/engine/rb/              read-back templates, one file per language (Task 4, filled by 17 and 18)
lib/i18n/                   help case hisaab csv settings start about offline states (Task 2)
lib/i18n/more/<code>/       core.ts p03.ts p0204.ts for each of the 20 languages (Task 3)
lib/prefs.ts                the device prefs cookie: text size and read-aloud (Task 2)
lib/help.ts                 the help numbers by state and topic (Task 5)
lib/engine/case-summary.ts  the case summary document (Task 6)
lib/engine/hisaab.ts        the weekly hisaab card (Task 7)
lib/engine/csv.ts           CSV cells, rows and the hook (Task 8)
lib/engine/setting.ts       setting checks and their card lines (Task 9)
lib/first-run.ts            the steps and the field checks (Tasks 10 and 11)
lib/record/visitors.ts      copies, expiry and the cap (Task 14)
public/sw.js                the service worker (Task 1)
app/help app/settings app/start app/about   the screens
```

---

### Task 0: The demo week

Ramesh's seeded history ends the week before the current one. On a Monday to Friday that week is last week, which already holds Sharma days on its Monday, Wednesday and Friday, so the demo sentence is refused as duplicates. It only works on a weekend. The video is recorded on Monday 30 Nov.

**Files:**
- Modify: `lib/engine/dates.ts`, `lib/engine/dates.test.ts`, `lib/record/seed.ts:40-50`, `lib/record/seed.test.ts`
- Shared: plan 03's Tasks 2 and 5 edit these two source files too. Land this task first.

**Interfaces:**
- Consumes: `addDays`, `todayIST`, `boardDays`, `balances`, `readRecord`, `seedWorker`.
- Produces: `demoWeek(today: string): { monday: string; saturday: string }` in `lib/engine/dates.ts`: the Monday to Saturday that ends on the latest Saturday on or before `today`, an IST date. Plan 02's agent prompt and Task 7 use it.

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/dates.test.ts
  "demoWeek ends on the latest Saturday on or before today":
    "2026-11-28" (Sat), "2026-11-29" (Sun), "2026-11-30" (Mon), "2026-12-02" (Wed) -> { monday: "2026-11-23", saturday: "2026-11-28" }
    "2026-12-05" (Sat) -> { monday: "2026-11-30", saturday: "2026-12-05" }
lib/record/seed.test.ts (freshDb; seedWorker(db, "ramesh", now) at 19:00 IST on 2026-11-30, 2026-12-02, 2026-11-28 and 2026-11-29)
  "the demo week holds no Sharma entries": no in-effect Sharma work entry dated inside demoWeek(todayIST(now))
  "Ramesh's balances don't move": balances(view).byEmployer equals what the existing seed test asserts for each employer
  "the board count stays 84 of 90": boardDays(view, todayIST(now)) is 84
  "one Monday is still saved late": exactly one entry has lateByDays 12
  "Selvi doesn't move": seeded on 2026-11-30, her last platform day is 2026-11-28, as today's code gives
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, `demoWeek` isn't defined.
- [ ] **Step 3: Implement.** Add `demoWeek`. In `rameshHistory`, the week loop starts from `demoWeek(today).monday` instead of `mondayOf(today)`, and the comment says "28 full weeks before the demo week". On a Saturday or Sunday nothing changes; on a weekday the history moves back one week. `selviHistory` stays as it is.
- [ ] **Step 4: Run `pnpm test; pnpm e2e`.** Expected: PASS. A Phase 1 journey that hard-coded the old week gets its expectation computed from `demoWeek`. The seed doesn't change to suit it. A database seeded before this task keeps its old demo workers, so delete the two slugged workers (or the local PGlite folder) and the next start seeds them again.
- [ ] **Step 5: Commit** (the controller, by path) `fix: seed Ramesh's history before the demo week so the demo sentence works on weekdays`.

---

### Task 1: Service worker and offline

This is Phase 1's Task 13, with S18's rules and §6.6's offline banner added.

**Files:**
- Create: `public/sw.js`, `components/sw-register.tsx`, `components/offline-banner.tsx`, `components/offline-guard.tsx`, `e2e/offline.spec.ts`, `e2e/offline-banner.spec.ts`
- Strings: `lib/i18n/offline.ts` (prefix `off`)
- Shared: `app/layout.tsx` (three mounts), `app/manifest.ts` (`start_url`), `next.config.ts` (the `/sw.js` headers), `playwright.config.ts`

**Interfaces:**
- Consumes: `sha256Hex`, `currentWorker` (in the layout), Next's PWA guide at `node_modules/next/dist/docs/01-app/02-guides/progressive-web-apps.md` (lines 592 to 597 and 664 to 666).
- Produces:
  - **`public/sw.js`**, written by hand:
    - a navigation (`mode === "navigate"`) outside `/api/` goes network first, stores each 200 in the current cache, and falls back to the stored copy when the network fails;
    - `/_next/static/*` is cache first, storing 200s only;
    - everything else goes to the network untouched: `/api/*`, RSC fetches, anything not a GET;
    - any response marked `no-store` is skipped, except a navigation (see Step 3);
    - `skipWaiting()` on install, `clients.claim()` on activate, the cache named `dm-v1`, and activation deletes every other cache.
  - `SwRegister()`: registers `/sw.js` with `{ scope: "/", updateViaCache: "none" }` only when `process.env.NODE_ENV === "production"`.
  - `OfflineGuard({ mark }: { mark: string })`. The layout passes `sha256Hex(worker.id).slice(0, 12)`. On mount it compares `mark` with the stored `dm_mark` (localStorage, in try/catch). When they differ, it deletes every key in `caches`, then stores the new mark. The worker cookie is httpOnly, so this guard is how every change of worker clears the offline copy: a demo switch, a visitor copy, first run, delete.
  - `clearOfflineCopies(): Promise<void>`, exported from `components/offline-guard.tsx` for the places that change the worker on purpose.
  - `OfflineBanner({ lang })`: "इंटरनेट नहीं है" (`offNoNet`) while `navigator.onLine` is false, with `role="status"` and the `dm-banner` class, so print hides it.
  - `app/manifest.ts`: `start_url: "/?src=app"`.
  - `next.config.ts` serves `/sw.js` with `Content-Type: application/javascript; charset=utf-8`, `Cache-Control: no-cache, no-store, must-revalidate` and `Content-Security-Policy: default-src 'self'; script-src 'self'`.
  - `playwright.config.ts`: the default project gets `serviceWorkers: "block"`. A second project `offline` (Pixel 7, service workers allowed, `testMatch: /offline\.spec\.ts/`) runs only when `BASE_URL` is set.

- [ ] **Step 1: Write the failing tests.**

```
e2e/offline.spec.ts (a production server through BASE_URL: the container, or pnpm build and pnpm start)
  "the installed app opens offline": /?src=app online -> wait for navigator.serviceWorker.controller -> setOffline(true) -> /?src=app -> "रमेश" and "इंटरनेट नहीं है" show
  "the API is never served from the cache": offline -> fetch("/api/status") rejects
  "switching workers clears the offline copy": / as the shared ramesh -> दूसरा डेमो देखें -> / -> setOffline(true) -> / shows Selvi's name; no cached response body holds "रमेश"
  "sw.js comes with no-store and its own CSP": the three headers above
e2e/offline-banner.spec.ts (the dev server)
  "the offline banner comes and goes": setOffline(true) -> "इंटरनेट नहीं है"; setOffline(false) -> gone
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Check Next's header first.** Run `pnpm build; pnpm start`, then `curl.exe -sI http://localhost:3000/`. If `Cache-Control` on `/` holds `no-store`, a navigation is stored anyway: `OfflineGuard`'s per-worker clearing is what makes that safe, and every other `no-store` response is skipped. If it doesn't, every `no-store` response is skipped, navigations included. Write the outcome as a comment at the top of `sw.js`.
- [ ] **Step 4: Implement** the worker, the three components, the manifest, the headers and the config.
- [ ] **Step 5: Run both specs again.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: service worker, offline banner and per-worker cache clearing`.

---

### Task 2: This plan's seams

This task makes every edit that two of this plan's tasks would otherwise both make.

**Files:**
- Create: `lib/engine/languages.ts`, `lib/engine/languages.test.ts`, `lib/prefs.ts`, `lib/prefs.test.ts`, `components/strings-provider.tsx`, `lib/i18n/all.ts`, the 60 files `lib/i18n/more/<code>/core.ts`, `p03.ts` and `p0204.ts` for the 20 codes after hi, en and ta (each `export const table: Batch = {}`), `lib/i18n/help.ts`, `lib/i18n/case.ts`, `lib/i18n/hisaab.ts`, `lib/i18n/csv.ts`, `lib/i18n/settings.ts`, `lib/i18n/start.ts`, `lib/i18n/about.ts`, `lib/i18n/offline.ts`, `lib/i18n/states.ts`, `e2e/seams.spec.ts`
- Modify: `lib/i18n.ts` (imports, spreads and `registerStrings` only), `lib/i18n.test.ts`, `app/layout.tsx`, `app/fonts.ts`, `app/globals.css`, `app/page.tsx`, `components/everything-sheet.tsx`, `components/dock.tsx`, `components/demo-banner.tsx`

**Interfaces:**
- Consumes: plan 03 Task 0's registry and `Message`.
- Produces:
  - **`lib/engine/languages.ts`.**

    ```ts
    export type LangCode = "hi" | "en" | "ta" | "bn" | "gu" | "mr" | "ne" | "or" | "te" | "kn" | "ml" | "as" | "pa"
      | "ur" | "sd" | "ks" | "brx" | "doi" | "kok" | "mai" | "mni" | "sa" | "sat";
    export type Language = { code: LangCode; name: string; english: string; intl: string; speech: string;
      script: string; dir: "ltr" | "rtl"; voice: "agent" | "chat"; checked: boolean; font: string };
    export const LANGUAGES: readonly Language[];
    export function languageOf(code: string): Language | null;
    export function dirOf(code: string): "ltr" | "rtl";
    ```

    The rows, in this order. `intl` is `<code>-IN-u-nu-latn` (with the script subtag for `mni-Mtei`, `sat-Olck`, `ks-Arab` and `sd-Arab`), and `speech` is the same without `-u-nu-latn`:

    | code | name | script | dir | voice | font |
    |---|---|---|---|---|---|
    | hi | हिन्दी | Deva | ltr | agent | Anek Devanagari |
    | en | English | Latn | ltr | agent | Anek Latin |
    | ta | தமிழ் | Taml | ltr | agent | Anek Tamil |
    | bn | বাংলা | Beng | ltr | agent | Anek Bangla |
    | gu | ગુજરાતી | Gujr | ltr | agent | Anek Gujarati |
    | mr | मराठी | Deva | ltr | agent | Anek Devanagari |
    | ne | नेपाली | Deva | ltr | agent | Anek Devanagari |
    | or | ଓଡ଼ିଆ | Orya | ltr | agent | Anek Odia |
    | te | తెలుగు | Telu | ltr | agent | Anek Telugu |
    | kn | ಕನ್ನಡ | Knda | ltr | agent | Anek Kannada |
    | ml | മലയാളം | Mlym | ltr | agent | Anek Malayalam |
    | as | অসমীয়া | Beng | ltr | agent | Anek Bangla |
    | pa | ਪੰਜਾਬੀ | Guru | ltr | agent | Anek Gurmukhi |
    | ur | اردو | Arab | rtl | agent | Noto Nastaliq Urdu |
    | sd | سنڌي | Arab | rtl | agent | Noto Naskh Arabic |
    | ks | کٲشُر | Arab | rtl | chat | Noto Nastaliq Urdu |
    | brx | बड़ो | Deva | ltr | chat | Anek Devanagari |
    | doi | डोगरी | Deva | ltr | chat | Anek Devanagari |
    | kok | कोंकणी | Deva | ltr | chat | Anek Devanagari |
    | mai | मैथिली | Deva | ltr | chat | Anek Devanagari |
    | mni | ꯃꯤꯇꯩꯂꯣꯟ | Mtei | ltr | chat | Noto Sans Meetei Mayek |
    | sa | संस्कृतम् | Deva | ltr | chat | Anek Devanagari |
    | sat | ᱥᱟᱱᱛᱟᱲᱤ | Olck | ltr | chat | Noto Sans Ol Chiki |

    `checked` is true for hi, en and ta only. The names in their own scripts go on Task 23's check sheet for the first native reader of each.
  - **Fonts.** `app/fonts.ts` adds the families above that it doesn't have yet, each with `preload: false`, `display: "swap"` and its own CSS variable. First confirm each family name in `node_modules/next/dist/compiled/@next/font/dist/google/font-data.json`. `globals.css` maps `:lang(<code>)` to the language's variable.
  - **Strings files and prefixes:** `help.ts` `help`, `case.ts` `case`, `hisaab.ts` `hisaab`, `csv.ts` `csv`, `settings.ts` `set`, `start.ts` `start`, `about.ts` `about`, `offline.ts` `off`, `states.ts` `st`. Each is wired into the merge, with empty `hi`, `en` and `ta` except these keys, filled here in all three:
    - `helpTitle` "मदद" (Help);
    - `setTitle` "सेटिंग्स" (Settings);
    - `aboutTitle` "Daymark के बारे में" (About Daymark);
    - `startOwn` "अपना शुरू करें" (Start your own).
  - **`registerStrings(lang: LangCode, table: Batch): void`** in `lib/i18n.ts`. `t()` reads a registered table for a language outside hi, en and ta. `StringsProvider({ lang, table, children })` calls it during render, which is idempotent. So a browser holds only its own language's table, and `lib/i18n.ts` never imports the 20 languages' files.
    - `type Batch = Partial<Record<MessageKey, Message>>`. A second call for a language replaces its table.
    - `lib/i18n/all.ts` imports the 60 batch files and registers each language's three, merged, the first time it's imported. The layout imports it, and so does every server module that writes text in a worker's language through `t()`: document makers, hooks and routes. No `"use client"` file imports it.
  - **`lib/prefs.ts`:**
    - `PREFS_COOKIE = { name: "dm_p", httpOnly: true, sameSite: "lax", path: "/", maxAge: 365 * 24 * 60 * 60 }`;
    - `type Prefs = { size: 100 | 125 | 150 | 200; aloud: boolean }`, with `DEFAULT_PREFS = { size: 100, aloud: true }`;
    - `parsePrefs(value: string | undefined): Prefs` reads a versioned value `1.<size>.<0|1>`, and anything else gives the defaults;
    - `formatPrefs(p: Prefs): string`.
  - **The layout:** `<html lang={screenLang(worker.lang)} dir={dirOf(screenLang(worker.lang))} data-size={prefs.size}>`, an import of `lib/i18n/all.ts`, and `StringsProvider` round everything inside `<body>`, the dock and the toaster included, so they render after the table is registered. `globals.css` sets `html[data-size="125"]` and the others to that root font size.
  - **Everything rows:** "मदद" to `/help`, "सेटिंग्स" to `/settings`, "Daymark के बारे में" to `/about`.
  - **The dock** hides on `/start` and `/about`.
  - **`DemoBanner`** takes `other` from the pack (`pack === "gig" ? "ramesh" : "selvi"`), so it works on visitor copies, and adds "अपना शुरू करें" as a link to `/start`.

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/languages.test.ts
  "23 languages, each code once"; "hi, ta and en are the only checked ones"
  "ur, ks and sd run right to left, and nothing else does"
  "the eight with no voice open chat": brx doi ks kok mai mni sa sat
  "every intl locale gives Latin digits": new Intl.NumberFormat(l.intl).format(1234567) is "12,34,567" for each row whose locale Node's ICU knows
lib/prefs.test.ts
  "anything foreign gives the defaults": undefined, "x", "2.150.1", "1.300.1" -> { size: 100, aloud: true }
  "a good value reads back": "1.150.0" -> { size: 150, aloud: false }; formatPrefs round-trips
lib/i18n.test.ts
  "every key in this plan's files starts with its prefix": help case hisaab csv set start about off st
e2e/seams.spec.ts
  "Everything lists Help, Settings and About": the three rows link to /help, /settings and /about
  "the dock hides on /start and /about"
  "the demo banner offers start your own": cookieless / -> "अपना शुरू करें" links to /start; on selvi, "दूसरा डेमो देखें" leads to ramesh
  "text size comes from the prefs cookie": dm_p=1.200.1 -> html[data-size="200"]
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/seams.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement** the table, the fonts, the files and their wiring, `registerStrings`, the provider, the prefs module and the layout, sheet, dock and banner edits.
- [ ] **Step 4: Run `pnpm typecheck; pnpm lint; pnpm test; pnpm e2e`.** Expected: PASS, every earlier journey unchanged.
- [ ] **Step 5: Commit** `feat: languages table, strings files, prefs cookie and this plan's shared edits`.

---

### Task 3: Language foundation

**Files:**
- Modify: `lib/engine/types.ts`, `lib/i18n.ts`, `lib/i18n.test.ts`, `lib/engine/dates.ts`, `lib/engine/money.ts`, `lib/engine/money.test.ts`

**Interfaces:**
- Consumes: `LANGUAGES` and `languageOf` (Task 2), plan 03 Task 5's `ScreenLang` with Tamil.
- Produces:
  - `type Lang = LangCode` in `lib/engine/types.ts`.
  - In `lib/i18n.ts`:
    - `ScreenLang = Lang`;
    - `LOCALE: Record<Lang, string>`, built from `LANGUAGES[].intl`;
    - `complete(lang: Lang): boolean`, true when every `MessageKey` has a string for that language;
    - `screenLang(lang)` gives hi and en as they are, Tamil by plan 03's rule, and any other language once `complete(lang)`, else `"en"`.
  - Server code that writes text in a worker's language imports `lib/i18n/all.ts` (Task 2), so a route, a hook or a document maker sees every language, not only code that renders under the layout.
  - `dates.ts` and `money.ts` take their locale from `LOCALE`. `numberWords(n, lang)` keeps words for hi and en and gives digits for every other language.
  - **Two build tests** (§8.3):
    - "a string has lost a placeholder" fails always;
    - "a language is missing a string" fails when `DAYMARK_ALL_LANGUAGES=1`. Task 23 turns that on in CI.

- [ ] **Step 1: Write the failing tests.**

```
lib/i18n.test.ts
  "Bengali stays English until its tables are complete": screenLang("bn") is "en"; after registerStrings("bn", a table with every key) it is "bn"
  "placeholders survive translation": for every table and every key, each form's {name} set equals the English one
  "every language has every string" (only with DAYMARK_ALL_LANGUAGES=1): complete(code) for all 23
  "server code sees every language without the layout": a node test imports lib/i18n/all.ts, then registerStrings("bn", a complete table) -> t("bn", "helpTitle") is that table's string
  "no client file imports the 20 languages": no file under components/ or app/ starting with "use client" imports lib/i18n/all.ts or lib/i18n/more
lib/engine/money.test.ts
  numberWords(5, "bn") is "5"; numberWords(5, "hi") is unchanged
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement.** Widening `Lang` breaks the `LOCALE[...]` call sites listed in plan 03 Task 5's files. Each one now reads the full table.
- [ ] **Step 4: Run `pnpm typecheck; pnpm test; pnpm e2e`.** Expected: PASS, with Hindi, English and Tamil screens unchanged.
- [ ] **Step 5: Commit** `feat: 23 languages in the type, the locale table and the strings registry`.

---

### Task 4: Read-backs in 20 more languages

Hindi, English and Tamil keep their code paths. The other 20 read back from templates, which are translation data.

**Files:**
- Create: `lib/engine/rb/types.ts`, `lib/engine/rb/index.ts`, `lib/engine/rb/<code>.ts` for the 20 codes (`export const rb: ReadbackTemplates | null = null`), with `bn.ts` filled here
- Modify: `lib/engine/readback.ts`, `lib/engine/readback.test.ts`, `lib/engine/dates.ts`, `lib/engine/dates.test.ts`

**Interfaces:**
- Consumes: `Line`, `Style`, `readBack` and the Hindi line kinds (`lib/engine/readback.ts`), `dateLabel`, `LOCALE`.
- Produces:
  - **`ReadbackTemplates`** in `lib/engine/rb/types.ts`: one template string per line kind.
    - Work keys: `work`, `workHours`, `workSame`, `workOvertime`, `fullDay`, `halfDay`.
    - Other entries: `platformDay`, `platformEarned`, `payment`, `advance`, `deduction`.
    - Lines: `note`, `reason`, `newEmployer`, `unusual`, `lateWrite`, `lateChange`, `before`, `now`.
    - Verbs: `verbs: { write; change; remove }`.
    - Dates: `today`, `yesterday`, `dayBefore`, `range`.
    - `end`, the sentence end ("।" or "."), and `rupee`, the word spoken after the digits.
    - Placeholders: `{when}`, `{employer}`, `{person}`, `{n}`, `{money}`, `{h}`, `{name}`, `{note}`, `{reason}`, `{from}`, `{to}`.
    - `REFERENCE` lists the placeholders each key must hold.
  - `wordsFor(lang)` gives `"tpl"` when `rb[lang]` isn't null, and `"en"` otherwise.
  - `readBack(draft, view, now, lang)` keeps its signature and output shape. On the template path, `text` uses the language's templates and `say` speaks money as digits then `rupee`. `numbers` are the same as English's for the same draft, since `checkAnswer` reads them.
  - `whenPhrase` and `rangePhrase` take any `Lang`, using `today`, `yesterday`, `dayBefore` and `range` on the template path, and otherwise `dateLabel` in the language's locale.

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/readback.test.ts (fixture ramesh, now 2026-11-28T13:00:00Z)
  "a Bengali work day reads back from its template": a full day at Sharma, ₹700, today -> text is bn.work filled, then bn.end, then bn.verbs.write; it holds "₹700"
  "the numbers match English's": for each draft kind, readBack(..., "bn").numbers equals readBack(..., "en").numbers
  "a language without templates reads back in English": wordsFor("gu") is "en"
  "every filled template keeps its placeholders": each non-null rb file against REFERENCE
  "no template holds a Bidi or control character"
lib/engine/dates.test.ts
  whenPhrase bn today is bn.today; rangePhrase bn fills bn.range
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement** the template path and the Bengali file, Claude's draft, marked unchecked.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS, the Hindi, English and Tamil read-back tests unchanged.
- [ ] **Step 5: Commit** `feat: read-backs from templates for the 20 more languages, Bengali first`.

---

### Task 5: Help

**Files:**
- Create: `lib/help.ts`, `lib/help.test.ts`, `app/help/page.tsx`, `components/help-list.tsx`, `e2e/help.spec.ts`
- Strings: `lib/i18n/help.ts`

**Interfaces:**
- Consumes: `currentWorker`, `Worker["state"]`.
- Produces:

  ```ts
  export type HelpTopic = "wages" | "board" | "eshram" | "distress" | "general";
  export type HelpRow = { id: string; name: string; dial: string | null; web: string | null; shown: string;
    hours: MessageKey | null; does: MessageKey; topics: HelpTopic[]; states: string[] | "all" };
  export const HELP: readonly HelpRow[];
  export function helpFor(state: string, topic: HelpTopic | null): HelpRow[]; // the state's own rows first, then the national ones
  export function telHref(dial: string): string;                              // "tel:" plus digits and "+"; throws on anything else
  export function helpHook(worker: Pick<Worker, "state">, topic: HelpTopic | null, lang: Lang):
    { say: string; numbers: Array<{ id: string; label: string }> };
  ```

  The rows, from domain-rules §8. Nothing else is added, and a state with no number there gets the national rows only.

  | id | name | dial | states | does (hi) |
  |---|---|---|---|---|
  | `nalsa` | NALSA | 15100 | all | "NALSA हेल्पलाइन, मुफ़्त सलाह", the label plan 03 uses |
  | `labourline` | India Labourline | 18008339020 (shown 1800-833-9020) | all | "मज़दूरी न मिले तो मदद" |
  | `eshram` | e-Shram | 14434 | all | "e-Shram कार्ड और योजनाओं के सवाल" |
  | `eshram-toll` | e-Shram | 18008896811 (shown 1800-889-6811), 9am to 6pm | all | the same |
  | `telemanas` | Tele-MANAS | 14416 | all | "मन परेशान हो तो बात करें, मुफ़्त, 24 घंटे" |
  | `telemanas-toll` | Tele-MANAS | 18008914416 (shown 1800-89-14416) | all | the same |
  | `dl-labour` | दिल्ली श्रम विभाग | 155214 | DL | "मज़दूरी और काम की शिकायत" |
  | `ka-labour` | Karnataka labour helpline | 155214, 24x7 | KA | the same |
  | `rj-labourline` | Rajasthan Labour Line | 18001800999 (shown 1800-1800-999) | RJ | the same |
  | `rj-bocw` | Rajasthan BOCW support | 01412222961 (shown 0141-2222961) | RJ | "निर्माण बोर्ड के सवाल" |
  | `samadhan` | SAMADHAN | none; web `https://samadhan.labour.gov.in` | all | "मज़दूरी के झगड़े की ऑनलाइन शिकायत" |

  The `does` lines are checked against §8's wording, reworded wherever §8 carries a banned word. Selvi in Chennai sees the national rows only, because §8 gives no Tamil Nadu number.
  - **`/help`** (§6.5, §6.10): the title "मदद", then one card per row with the name, what it does, the hours and a 64 px "कॉल करें" link showing the number. The card scales to 0.98 on press, with no movement under reduced motion. Tele-MANAS is always listed.

- [ ] **Step 1: Write the failing tests.**

```
lib/help.test.ts
  "Delhi lists its labour line first": helpFor("DL", null)[0].id is "dl-labour"; the list holds nalsa, labourline, eshram and telemanas
  "Tamil Nadu gets the national rows only": no row in helpFor("TN", null) has a states list
  "Karnataka and Delhi share 155214 under their own ids"; "Rajasthan lists both its lines"
  "distress leads with Tele-MANAS": helpFor("BR", "distress")[0].id is "telemanas"
  "a tel link holds digits and + only": telHref("1800-833-9020") is "tel:18008339020"; telHref("javascript:alert(1)") throws
  "every row's shown number has the digits of its dial"
  "helpHook labels each number with its name": helpHook({ state: "DL" }, "wages", "hi").numbers[0].label contains "155214"
e2e/help.spec.ts
  "Help lists Delhi's numbers with call links": fresh ramesh -> /help -> "155214" with href "tel:155214"; "15100"; Tele-MANAS
  "Selvi sees the national numbers in Tamil": fresh selvi -> /help -> no "155214"; html lang "ta"
  axe on /help finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/help.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement** the data, the functions, the screen and the strings.
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: help numbers by state with tap to call`.

---

### Task 6: The case summary

This is "केस बनाएँ" from §6.5: one employer's case as a document the worker can print or send.

**Files:**
- Create: `lib/engine/case-summary.ts`, `lib/engine/case-summary.test.ts`, `lib/record/case.ts`, `lib/record/case.test.ts`, `app/api/case/route.ts`, `app/help/case/page.tsx`, `e2e/case.spec.ts`
- Strings: `lib/i18n/case.ts`
- Shared: `components/help-list.tsx` (Task 5's; the button), `components/make-sheet.tsx` (plan 03 Task 6's; one row)

**Interfaces:**
- Consumes: `DocDraft`, `receiptOf`, `saveDocument`, `/documents/[id]` (plan 03 Tasks 0 and 1); `balances`, `filterLog`, `inEffect`; `helpFor` (Task 5).
- Produces:
  - `caseSummary(view: RecordView, employerId: string, worker: Pick<Worker, "name" | "state">, now: Date, lang: Lang): DocDraft | null`. It's null for an employer with no entries.
    - `kind: "case"`, the title "{employer}: केस का सार", covering the first to the last work date.
    - **Who:** the worker, the employer, the phone if any, and the sites.
    - **Days:** full and half counts, and the rate periods ("₹600 रोज़, 1 जून से 30 अगस्त").
    - **Money:** earned, paid, advances, deductions and owed, all from `balances`.
    - **Timeline:** a table of every entry for that employer in date order with its receipt code. A fixed entry reads "बदला गया" and a removed one "हटाया गया"; neither is dropped.
    - Then the state's numbers from `helpFor(state, "wages")`, and plan 03's footer.
    - `share`: "{employer}: {days} दिन, ₹{owed} बाकी, {from} से {to} तक। रसीद {code}".
  - `makeCaseSummary(db, workerId, employerId, { now, lang }): Promise<{ ok: true; id: string } | { ok: false; reason: "not_found" | "no_entries" | "too_many_documents" }>`. The employer is looked up with the worker's id, per S18.
  - `caseHook`, the same function under plan 02's hook name.
  - `lib/record/case.ts` imports `lib/i18n/all.ts`, so a case for a worker in any complete language is written in that language.
  - `POST /api/case` `{ employerId }`, in S1's order: 200 `{ id }`, 404 or 422.
  - `/help/case`: the employer picker, which opens `/documents/<id>` once made. Help gets the "केस बनाएँ" button, and the make sheet gets its row.

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/case-summary.test.ts (fixture ramesh)
  "Sharma's case has his days, rates, payments and what's owed": the half day counted, periods 600 and 700, owed equals balances' figure
  "the timeline is Sharma's entries in date order with receipts, and none of Gupta's"
  "a fix reads changed and a removal reads removed"
  "an employer with no entries gives null"
  "the model is frozen text": JSON.parse(JSON.stringify(draft.model)) deep-equals draft.model
lib/record/case.test.ts (freshDb)
  "another worker's employer is not_found"
  "a Bengali worker's case is in Bengali once bn is complete": registerStrings("bn", a complete table) -> the model's page lang is "bn" and its title comes from that table
e2e/case.spec.ts
  "a case for Sharma from Help": fresh ramesh -> /help -> केस बनाएँ -> शर्मा जी -> /documents/<id> shows "शर्मा जी", the timeline and a receipt code
  "PDF सहेजें prints it": stub window.print -> called once after document.fonts.ready
  axe on /help/case finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/case.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: the case summary for one employer`.

---

### Task 7: The hisaab card

B9 is the weekly hisaab, which the worker sends to their own WhatsApp.

**Files:**
- Create: `lib/engine/hisaab.ts`, `lib/engine/hisaab.test.ts`, `lib/record/hisaab.ts`, `lib/record/hisaab.test.ts`, `app/api/hisaab/route.ts`, `components/hisaab-button.tsx`, `e2e/hisaab.spec.ts`
- Strings: `lib/i18n/hisaab.ts`
- Shared: `app/employer/[id]/page.tsx` (Phase 1 Task 12's; one button), `components/make-sheet.tsx` (one row, after Task 6's). `lib/record/hisaab.ts` imports `lib/i18n/all.ts`.

**Interfaces:**
- Consumes: `demoWeek` (Task 0); `DocDraft`, `saveDocument`, `receiptOf` and plan 03 Task 1's share helper; `balances`, `dayPay`.
- Produces:
  - `weeklyHisaab(view, employerId: string, week: { monday: string; saturday: string }, lang: Lang): DocDraft | null`. It's null for a week with no days.
    - `kind: "hisaab"`, the title "{employer} का हिसाब", covering the week.
    - A table of that week's days: date, full or half, and the day's pay. Then earned, paid and advance that week, and the total still owed.
    - `share`, at most 1,000 characters: "{employer} का हिसाब, {range}", "{n} दिन काम: ₹{earned}", "मिले: ₹{paid}", "एडवांस: ₹{advance}", "कुल बाकी: ₹{owed}", "Daymark रसीद {code}", one per line.
  - `makeHisaab(db, workerId, employerId, { now, lang, week? })`, with the week defaulting to `demoWeek(todayIST(now))`, the last full week. It's the same result shape as `makeCaseSummary`, with `no_days` for an empty week. `hisaabHook` is its hook name.
  - `waLink(text: string): string`, which is `"https://wa.me/?text=" + encodeURIComponent(text)`. It's the only URL built from record text. Its origin is a constant and the text is encoded, which is how this task meets S10.
  - **`HisaabButton({ employerId, lang })`** on the employer screen: "हिसाब भेजें" (send the hisaab).
    - It makes the card, then calls `navigator.share({ text })`, or opens `waLink(text)` where Web Share is missing.
    - A cancelled share does nothing.
    - "देखें" opens `/documents/<id>`.
    - An empty week shows "इस हफ़्ते कुछ नहीं लिखा".

- [ ] **Step 1: Write the failing tests.**

```
lib/record/hisaab.test.ts (freshDb, seedWorker ramesh at 2026-11-28T13:30:00Z)
  "Sharma's last seeded week": week 2026-11-16 to 2026-11-21 -> 3 days, ₹2,100 earned, ₹0 paid, ₹500 advance, owed equals balances' figure
  "the demo week is empty until the demo sentence": week 2026-11-23 to 2026-11-28 -> no_days
lib/engine/hisaab.test.ts
  "the share text fits and names what's owed": at most 1,000 characters, contains "कुल बाकी: ₹"
  "waLink encodes everything": waLink("a&b c\nd") is "https://wa.me/?text=a%26b%20c%0Ad"
e2e/hisaab.spec.ts
  "after the demo sentence, the hisaab covers the demo week": fresh ramesh -> log Monday to Saturday at Sharma by hand -> the employer screen -> हिसाब भेजें -> the stubbed navigator.share gets text containing "6 दिन काम: ₹4,200"
  "without Web Share it opens WhatsApp": navigator.share undefined -> window.open with a URL starting "https://wa.me/?text="
  axe on the employer screen finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/hisaab.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: the weekly hisaab card, shared to WhatsApp`.

---

### Task 8: CSV export

**Files:**
- Create: `lib/engine/csv.ts`, `lib/engine/csv.test.ts`, `app/api/export/csv/route.ts`, `e2e/csv.spec.ts`
- Strings: `lib/i18n/csv.ts`
- Shared: `app/privacy/page.tsx` (plan 03 Task 7's; one button under "अपना रिकॉर्ड लें")

**Interfaces:**
- Consumes: `filterLog`, `readRecord`, `sessionWorker`, `currentWorker`, `signedWorker`.
- Produces:
  - `csvCell(value: string): string`, which always quotes and doubles inner quotes. A value starting with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading `'` inside the quotes (CWE-1236).
  - `toCsv(rows: string[][]): string`: a UTF-8 BOM first, so spreadsheet apps read Devanagari, then cells joined by "," and rows by "\r\n".
  - `recordRows(view: RecordView, lang: Lang): string[][]`. A header row in the worker's language, then one row per entry:
    - `seq`, the date, the kind, the employer and the details;
    - the amount in rupees with two decimals and no grouping;
    - "चालू", "बदला गया" or "हटाया गया" (in effect, changed, removed);
    - the receipt code and when it was saved.
  - `csvHook(lang)`, giving `{ say, path: "/api/export/csv" }`.
  - **`GET /api/export/csv`**, a read, so a GET (S3):
    - a valid cookie gets that worker's record;
    - no cookie gets the shared demo's record, which anyone can already see on Home;
    - a cookie that's present but fails its check gets 401 `{ reason: "session" }`.
    - Headers: `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="daymark-<date>.csv"`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`.
  - Privacy's button: "CSV (स्प्रेडशीट)".

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/csv.test.ts
  csvCell: '=HYPERLINK("x")' -> '"\'=HYPERLINK(""x"")"'; "+91" -> "\"'+91\""; "-5" -> "\"'-5\""; "@x" -> "\"'@x\""; "\tx" -> "\"'\tx\""; "\rx" -> "\"'\rx\""; "शर्मा, जी" -> "\"शर्मा, जी\""; "" -> "\"\""
  "toCsv starts with the BOM and ends rows with CRLF"
  "every entry is one row and the removed one says so": seeded ramesh -> entries + 1 rows; the removed Vikas day reads "हटाया गया"
  "an employer named with a formula exports as text": employer "=1+1" -> its cell starts with "\"'="
  "amounts are rupees with two decimals": 70000 paise -> "700.00"
e2e/csv.spec.ts
  "Privacy's CSV button downloads the record": fresh ramesh -> /privacy -> CSV -> a download ending ".csv" that starts with the BOM and the header
  "attachment and no-store": request.get("/api/export/csv") headers
  "a forged cookie gets 401": dm_w=forged.value -> 401 { reason: "session" }
  "no cookie gets the shared demo's record and no one else's"
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/csv.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: CSV export with quoted cells and a formula guard`.

---

### Task 9: Settings

**Files:**
- Create: `lib/engine/setting.ts`, `lib/engine/setting.test.ts`, `lib/engine/signed-card.ts`, `lib/engine/signed-card.test.ts`, `lib/record/worker-settings.ts`, `lib/record/worker-settings.test.ts`, `app/settings/page.tsx`, `components/settings-form.tsx`, `app/api/settings/route.ts`, `app/api/settings/confirm/route.ts`, `app/api/prefs/route.ts`, `e2e/settings.spec.ts`
- Strings: `lib/i18n/settings.ts`, `lib/i18n/states.ts`
- Shared: `components/card-flow.tsx` (speak the read-back only when `prefs.aloud`)

**Interfaces:**
- Consumes:
  - from this plan, `LANGUAGES` and `lib/prefs.ts`;
  - from plan 03, `readAnswers`, `setPackAnswers` and their fields (`fatherName`, `dob`, `post`, `presentAddress`, `nomineeName`, `nomineeRelation`), its refusal of 12-digit runs, and Task 7's Animate UI switch in `components/ui/switch.tsx`;
  - from plan 02, the `AgentCard` type in `lib/agent/turns.ts`, declared here with the same shape if plan 02's Task 2 hasn't merged;
  - from Phase 1, `checkAnswer`, `canonical`, `sha256Hex` and the app secret from `cookieSecret(db)`.
- Produces:
  - `type Setting = "lang" | "pack" | "state" | "city" | "name" | "dob" | "fatherName" | "post" | "presentAddress" | "nomineeName" | "nomineeRelation"`.
  - `STATES`: the 36 state and union territory codes with names in `states.ts`.
  - `checkSetting(setting, value: string): { ok: true; value: string } | { ok: false; problem: MessageKey }`:
    - `lang` must be one of the 23 and `pack` must be construction or gig;
    - `state` must be in `STATES`, `city` at most 60 characters and `name` at most 80;
    - `dob` must be an ISO date for an age of 18 to 100;
    - every field passes `isStorable` and refuses a run of 12 digits.
  - `settingLine(setting, value, lang): { text: string; say: string }`, the line a voice card reads, such as "भाषा बदलकर বাংলা करें?".
  - `settingCard(db, workerId, setting, value, lang, { now }): Promise<AgentCard | { problem: MessageKey }>` checks the value and signs that line as a `setting` card.
  - **Setting and profile cards are signed tokens, not rows**, in `lib/engine/signed-card.ts`:

    ```ts
    export type SignedKind = "setting" | "profile";
    export function signCard(c: { kind: SignedKind; workerId: string; payload: Record<string, string>; text: string; say: string;
      numbers: number[] }, opts: { now: Date; secret: string }): AgentCard;
    export function openCard(id: string, workerId: string, opts: { now: Date; secret: string }):
      { kind: SignedKind; payload: Record<string, string>; text: string; say: string; numbers: number[] } | null;
    ```

    The id is `v1.<base64url of the card and an expiry 15 minutes on>.<HMAC-SHA256>`, and the hash is `sha256Hex(canonical({ kind, payload, text, say }))`. `openCard` is null for a bad signature, another worker's card or a passed expiry. Saving the same value twice changes nothing, so a token needs no row and no migration.
  - `POST /api/settings/confirm` `{ cardId, hash, answer? }` runs `openCard`, then the hash, then `checkAnswer` when there's an answer, then `applySetting`. The reply has Phase 1's `confirm()` shape with `saved: []` and `undoUntil: null`: a token `openCard` refuses is `not_found`, and a different hash is `stale`. Plan 02's `confirmers.setting` posts here.
  - `applySetting(db, workerId, setting, value, { now }): Promise<{ ok: true } | { ok: false; problem: MessageKey }>`. The worker columns take `lang`, `pack`, `state`, `city`, `name` and `dob`, and `setPackAnswers` takes the rest. Changing the pack keeps the record.
  - `POST /api/settings` `{ setting, value }` answers 200 or 422 `{ problem }`. `POST /api/prefs` `{ size, aloud }` sets `dm_p` and answers 204.
  - **`/settings`** (§6.5), each section with its own save button, which is the yes:
    - language: 23 rows in their own scripts, with "अभी जाँचा नहीं गया" on the unchecked ones;
    - text size: 100, 125, 150 and 200 percent, with a live preview sentence;
    - read-backs aloud: the switch;
    - work type: two chips, with "रिकॉर्ड वैसा ही रहेगा" under them;
    - state and city;
    - the profile the board pack uses;
    - providers: a plain status dot for the ElevenLabs key (`keyNotSet` when absent) and the database;
    - links to Privacy and About.

- [ ] **Step 1: Write the failing tests.**

```
lib/engine/setting.test.ts
  "a language outside the 23 is refused"; "a 61-character city is refused"; "a 12-digit run is refused in any field"
  "the language line names it in its own script": settingLine("lang", "bn", "hi").text contains "বাংলা"
lib/engine/signed-card.test.ts
  "a card opens for its own worker only"; "one changed character fails the signature"; "it doesn't open after 15 minutes"
  "the hash covers the payload": a different value gives a different hash
lib/record/worker-settings.test.ts (freshDb)
  "a pack change keeps the record": ramesh -> pack gig -> entry count unchanged; verifyChain ok
  "profile fields land in the pack answers": nomineeName -> readAnswers holds it
  "another worker is untouched"
e2e/settings.spec.ts
  "changing the language changes the page": fresh ramesh -> /settings -> English -> save -> html lang "en", title "Settings"
  "200% text scales the page": 200 -> html[data-size="200"]; the root font size is 32px; no horizontal scroll at 360px
  "read-backs aloud off stops the speaker": off -> hand entry -> no utterance recorded
  "the provider panel shows the key status": no key -> "key not set"
  axe on /settings finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/settings.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: Settings with language, text size, read-aloud, work type, place and profile`.

---

### Task 10: First run, from start to consent

**Files:**
- Create: `lib/first-run.ts`, `lib/first-run.test.ts`, `app/start/page.tsx`, `components/first-run.tsx`, `components/first-run/welcome.tsx`, `components/first-run/language.tsx`, `components/first-run/age.tsx`, `components/first-run/consent.tsx`, `app/api/start/route.ts`, `e2e/start.spec.ts`
- Strings: `lib/i18n/start.ts`

**Interfaces:**
- Consumes:
  - from this plan, `LANGUAGES` and `clearOfflineCopies` (Task 1);
  - from Phase 1, `WORKER_COOKIE` and `workerCookie`;
  - from plan 03, `speak`, `noticeRows`, `noticeText`, `noticeHash` and `setConsent`;
  - from plan 01's Task 12b, `TrustLine`, and from plan 03's Task 9, the `/restore` page, each once it has merged.
- Produces:
  - `type FirstRunStep = "welcome" | "language" | "age" | "consent" | "mic" | "voice" | "name" | "work" | "place" | "employer" | "entry" | "install"`, with `FIRST_RUN_STEPS` in that order and `back(step)`. `mic` and `voice` are Task 11's.
  - **welcome:** one button, "शुरू करें", whose tap also unlocks audio. Below it are `TrustLine` and a link to `/restore`, "पुराना रिकॉर्ड वापस लाएँ" (bring back my old record), which is the only way into `/restore` (B24).
  - **Every step** speaks its prompt in the chosen language where the device has a voice, and has a back button.
  - **language:** the 23 rows in their own scripts.
    - A spoken sample (`startSample`) plays where a voice exists, with a small level meter on that row.
    - The selection slides between rows, and doesn't under reduced motion.
    - An unchecked language shows "{name}: अभी किसी मूल भाषी ने नहीं जाँचा".
  - **age:** "क्या आपकी उम्र 18 साल या ज़्यादा है?", with "हाँ, 18 या ज़्यादा" and "नहीं". A no ends the run on "Daymark 18 साल और उससे ज़्यादा के लिए है।", with Help's numbers.
  - **consent:**
    - plan 03's notice, itemised by service and read aloud, each word lit as it's spoken (from the utterance's boundary events, or evenly timed where they don't fire);
    - the switch, by tap only;
    - on the live link (`VERCEL === "1"`), one more line: "यह ऑनलाइन डेमो है। आपका रिकॉर्ड 24 घंटे बाद मिट जाएगा।"
  - **`POST /api/start` `{ lang, adult: true, consent: { on, noticeHash } }`** runs when the consent step ends:
    - it creates the worker (`demo: false`, pack construction, empty state and city until Task 11), logs consent through `setConsent` and sets the signed cookie, so the worker exists before the step ends;
    - it answers 200 `{}`, 409 `{ reason: "notice_changed" }`, or 503 `{ reason: "busy" }` past 500 new workers a day app-wide;
    - the client then calls `clearOfflineCopies()`.

- [ ] **Step 1: Write the failing tests.**

```
lib/first-run.test.ts
  "the steps run in order and back goes one step"; "an under-18 answer ends the run"
e2e/start.spec.ts
  "start to consent by tap": cookieless -> अपना शुरू करें -> शुरू करें -> हिन्दी -> हाँ, 18 या ज़्यादा -> the notice's rows -> the switch on -> आगे -> a dm_w cookie; POST /api/start answered 200
  "consent left off still makes the worker, with consent off": readConsent false
  "back works on every step"; "an under-18 visitor stops at the age step"
  "an unchecked language says so": বাংলা -> the not-checked note
  axe on each step finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/start.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: first run from start to consent, by tap`.

---

### Task 11: First run, from profile to the install offer

**Files:**
- Create: `lib/record/first-run.ts`, `lib/record/first-run.test.ts`, `components/first-run/mic.tsx`, `components/first-run/profile.tsx`, `components/first-run/entry.tsx`, `components/first-run/install.tsx`, `app/api/start/field/route.ts`, `app/api/start/confirm/route.ts`, `e2e/start-profile.spec.ts`
- Modify: `lib/first-run.ts` and `components/first-run.tsx` (Task 10's)
- Strings: `lib/i18n/start.ts`

**Interfaces:**
- Consumes: from this task's chain, `checkSetting` (Task 9) where it's merged, else Task 10's own checks; from Phase 1, the hand entry sheet and the card flow; from Task 9, `signCard` and `openCard`; from plan 02, `<FirstRunVoice onDone />` when it exists; from plan 03's Task 9, `RestoreCodeSheet` where it's merged.
- Produces (plan 02's contract):
  - `type FirstRunField = "name" | "work" | "state" | "city" | "employer"`.
  - `setFirstRunField(db, worker, field, value, lang, via: "tap" | "voice"): Promise<{ say: string; next: FirstRunField | null; card?: AgentCard } | { say: string; problem: MessageKey }>`.
    - A tap saves at once and returns no card.
    - Voice saves nothing before the yes (S17). Each voice call carries `heard`, the fields accepted so far, which plan 02's tool keeps in memory. The route checks them all again, and once none is missing it returns a signed `profile` card (Task 9's `signCard`) holding all five.
    - `work` sets the pack: "निर्माण या घर का काम" is construction, "डिलीवरी या ऐप का काम" is gig.
    - `employer` makes the first employer (construction kind, or platform for gig), once per name.
  - `confirmFirstRun(db, worker, { cardId, hash, answer? }, { now })`: `openCard`, the hash, `checkAnswer` when an answer is given, then the five saves. The reply has the same shape as Task 9's confirm route. Plan 02's `confirmers.profile` posts to `POST /api/start/confirm`.
  - `POST /api/start/field` and `POST /api/start/confirm` use `sessionWorker`, so a first run without its worker answers 401.
  - **The steps after consent:**
    1. **mic:** the design system's PermissionPrimer. A refusal keeps the tap path, with "माइक बंद है, टैप से चलेगा".
    2. **voice:** `<FirstRunVoice onDone />` when plan 02's component exists and the key is set, with "टैप से भरें" (fill by tap) beside it. Otherwise this step is skipped.
    3. **name, work, place (state and city), employer:** one per screen, by tap.
    4. **entry:** the hand entry sheet opens with the first employer and today. The saved card folds into the day strip, with no fold under reduced motion.
    5. **restore code:** `RestoreCodeSheet` shows the worker's code once, after the first entry saves (B24).
    6. **install:** only after that first entry. Chrome's `beforeinstallprompt`, or Safari's "Share, then Add to Home Screen" steps, and "बाद में" (later), which goes Home.

- [ ] **Step 1: Write the failing tests.**

```
lib/record/first-run.test.ts (freshDb, a worker from Task 10's route function)
  "the five fields save by tap and next walks them in order"
  "work sets the pack"; "an employer named twice is made once"; "a 12-digit run is refused and not stored"
e2e/start-profile.spec.ts
  "the tap path from name to Home": after consent -> रमेश -> निर्माण -> दिल्ली -> शर्मा जी -> today, full day, ₹700 -> हाँ -> the install offer -> बाद में -> Home shows शर्मा जी and the entry
  "the install offer never comes before the first entry"
  "the restore code shows once, between the first entry and the install offer" (after plan 03's Task 9 merges)
  "a refused mic keeps the tap path"
  axe on each step finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/start-profile.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: first run from profile to the first entry and the install offer`.

---

### Task 12: About, the story and its motion

B19 is the page for judges, in English and Hindi only (see the questions).

**Files:**
- Create: `app/about/page.tsx`, `components/about/smooth-scroll.tsx`, `components/about/text-effect.tsx`, `components/about/animated-number.tsx`, `components/about/text-path.tsx`, `e2e/about.spec.ts`
- Strings: `lib/i18n/about.ts`. Its `ta` holds the English strings, and for any worker but a Hindi one the page marks its content `lang="en"`, so the attribute stays true.
- Shared: `package.json` (`lenis` 1.3.29)

**Interfaces:**
- Consumes: the shared demo's record through `readRecord` and `boardDays`, `LANGUAGES.length`, and the API notes in `docs/research/ui-parts-api.md`.
- Produces:
  - `SmoothScroll({ children })`: `ReactLenis root` with `{ autoRaf: false }`, driven from Motion's `frame.update`, with `lenis/dist/lenis.css` imported by hand. Inner scrollers carry `data-lenis-prevent`. Reduced motion means no smooth scroll.
  - `TextEffect({ text })`: motion-primitives' `text-effect` (or Aceternity's `text-generate-effect`, whichever reads cleaner once copied in), revealing a whole word at a time. Under reduced motion the text is all there at once.
  - `AnimatedNumber({ value })`: counts up once as it comes into view, and shows the final value under reduced motion.
  - `TextPath({ text, d })`: our own moment, a line of a worker's spoken day running along an SVG path drawn as the reader scrolls, as static text under reduced motion.
  - **The page.** The sections in order: a day's work with no record, saying the day, the record and its receipts, the board count, 23 languages, and what comes next. The numbers are real: Ramesh's 84 of 90 from `boardDays` and the 23 from `LANGUAGES`. The page calls `await connection()`.

- [ ] **Step 1: Write the failing tests.**

```
e2e/about.spec.ts
  "the story is in order": /about -> the section headings in the order above
  "the board number counts to 84"
  "reduced motion shows the final words and numbers at once": emulateMedia reducedMotion reduce -> "84" and every heading visible at once; no lenis class on html
  "inner scrollers opt out of smooth scroll": each element with overflow auto carries data-lenis-prevent
  axe on /about finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm e2e e2e/about.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.** Add `lenis` at 1.3.29 exactly, and copy the text effect in, rewritten to `motion/react` with `m`.
- [ ] **Step 4: Run it again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: the about page story with smooth scroll and word-by-word text`.

---

### Task 13: About, the GodUI parts

**Files:**
- Create: `components/godui/light-rays.tsx`, `components/godui/bento-grid.tsx`, `components/godui/world-map.tsx`, `components/godui/border-beam.tsx`, `e2e/about-parts.spec.ts`
- Modify: `app/about/page.tsx` (Task 12's)
- Shared: `package.json` (`dotted-map` at the exact version the registry item names)

**Interfaces:**
- Consumes: `docs/research/godui.md`, and the registry items at `https://godui.design/r/lab/{name}.json`.
- Produces:
  - Each part is copied from its registry item's component file only, with no theme item. `framer-motion` becomes `motion/react` with `m`, physical classes become logical ones, icons become Phosphor, and `bg-accent` becomes `bg-sunken`.
  - **Keep or fall back.** Read each part in full before using it. A part that needs any dependency beyond `dotted-map`, loops while nothing is live, or fails axe is swapped for a static version: a CSS gradient for the rays, a plain grid for the bento, a static SVG for the map, a solid border for the beam.
  - `light-rays` sits behind the opening section. The `bento-grid` holds the record, receipts, languages and board count. The `world-map` marks Delhi and Chennai, where the two demo workers live. `border-beam` runs one pass round the receipt card as it comes into view, then stops.

- [ ] **Step 1: Write the failing tests.**

```
e2e/about-parts.spec.ts
  "the four parts render": /about -> the rays, the grid, the map with two marks, the beam
  "reduced motion stops the rays and the beam"
  "the beam doesn't loop": after 5 s its animation has finished
  "no part imports framer-motion": a scan of components/godui
  axe on /about finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm e2e e2e/about-parts.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement**, applying the keep-or-fall-back rule to each part.
- [ ] **Step 4: Run it again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: GodUI light rays, bento grid, world map and border beam on the about page`.

---

### Task 14: Per-visitor copies

B18 (§10.4): each visitor gets their own copy of the demo workers, made on the first write, not the first visit, so a client that never keeps cookies can't make a copy per page view.

**Files:**
- Create: `lib/record/visitors.ts`, `lib/record/visitors.test.ts`, `e2e/visitors.spec.ts`
- Modify: `lib/session.ts`, `app/api/cards/route.ts`, `app/api/cards/confirm/route.ts`, `app/api/cards/cross/route.ts`, `app/api/cards/reopen/route.ts`, `app/api/cards/undo/route.ts`, `app/api/consent/route.ts` (plan 03's; the worker line)

**Interfaces:**
- Consumes:
  - from Phase 1, `entryCanonical` and `verifyChain` (`lib/record/read.ts`), `sha256Hex`, `seed` and `WORKER_COOKIE`;
  - from plan 03 Task 7, the step of `sweepDeletions` that deletes one worker, as `purgeWorker(db, workerId, hooks): Promise<boolean>`. If `lib/record/privacy.ts` doesn't export it, this task extracts it from `sweepDeletions` without changing what the sweep does.
- Produces:
  - `copyDemo(db, sharedId: string, { now }): Promise<{ workerId: string; idMap: Map<string, string> }>`, in one transaction:
    - the worker row with the same fields, `slug` null, `demo` true and `createdAt` now;
    - the employers under new ids;
    - every entry in `seq` order with `cardId` null, employer ids mapped in the body, and the chain rebuilt from 64 zeros (`canonical` from `entryCanonical(copyId, …)` and `hash` as `append()` makes it);
    - the pack answers.
    Cards, documents, consents and deletions aren't copied.
  - `remapIds<T>(value: T, idMap: Map<string, string>): T`, deep, replacing whole strings only.
  - `isVisitor(w: Pick<Worker, "slug" | "demo">, live: boolean): boolean`, which is `slug === null && (demo || live)`. On the live link every unslugged worker is a visitor, first-run ones included.
  - `VISITORS_MAX = 200`, `VISITOR_TTL_MS = 24 * 60 * 60 * 1000`, `IDLE_BEFORE_EVICT_MS = 10 * 60 * 1000`.
  - `expireVisitors(db, now, { live, hooks }): Promise<number>` purges at most 20 visitors made 24 hours ago or more, through `purgeWorker`, which is the account delete's function, as §10.4 asks.
  - `makeRoom(db, now, { live, hooks }): Promise<{ ok: true } | { ok: false; reason: "copies_full" }>`.
    - Under the cap it's ok.
    - At the cap it purges the visitor whose last activity is oldest (the newest of its `createdAt` and its cards' `createdAt` and `decidedAt`), if that was 10 minutes ago or more.
    - Otherwise it's `copies_full`.
  - **`writer(db, body, { now })`** in `lib/session.ts`, returning `Promise<{ ok: true; worker: Worker; body: Record<string, unknown> } | { ok: false; status: 401; reason: "session" } | { ok: false; status: 503; reason: "copies_full" }>`:
    - a cookie that's present but fails its check, or names no worker, gives 401 `session` and clears the cookie;
    - a valid cookie on an unslugged worker gives that worker and the body unchanged;
    - no cookie, or a cookie on a slugged demo, runs `expireVisitors`, then `makeRoom`, then `copyDemo` of that demo (Ramesh when there's no cookie), sets the cookie to the copy, and gives the copy and the remapped body;
    - `live` is `process.env.VERCEL === "1"`, read at call time.
  - Reads don't change: `currentWorker` still shows the shared demo to a cookieless page.
  - Switching demos with "दूसरा डेमो देखें" points the cookie at the other shared demo, so the next write makes a fresh copy of it. An earlier copy stays until it expires.

- [ ] **Step 1: Write the failing tests.**

```
lib/record/visitors.test.ts (freshDb, seed)
  "a copy holds the demo's record under new ids": copyDemo(ramesh) -> the same entry count and balances, new employer ids; verifyChain(db, copy) is ok with that count
  "a write on the copy leaves the shared demo alone"
  "ids in a request body are mapped": remapIds({ items: [{ employer: { id: sharma } }] }) -> the copy's Sharma; a longer string holding the id is left alone
  "copies 24 hours old go and younger ones stay": made at now-25h and now-23h -> expireVisitors gives 1; the shared demos stay
  "at the cap the idlest copy goes": 200 copies, one idle 11 minutes -> ok and that one is gone; all active within 10 minutes -> copies_full
  "a first-run worker expires only on the live link": unslugged, not demo, 25 h old -> live false keeps it; live true purges it
  "a copy made on a later weekday keeps the demo week free": seed at 2026-11-28T19:00+05:30, copyDemo at 2026-12-02T12:00+05:30 -> no Sharma entry inside demoWeek("2026-12-02")
e2e/visitors.spec.ts
  "a cookieless write makes a copy and leaves the demo alone": context A logs a day by hand -> A gets dm_w; context B, no cookie, sees Ramesh without A's day
  "two visitors don't see each other": A and B each log a day; each sees only their own
  "a forged cookie can't write": dm_w=forged -> POST /api/cards -> 401 { reason: "session" } and the cookie cleared
  "a cookieless visitor can reach Talk": POST /api/consent { on: true, noticeHash } with no cookie -> 200 with a dm_w cookie; then, where plan 02's token route exists, it doesn't answer 401 no_session
  "switching demos then writing copies Selvi": दूसरा डेमो देखें -> log a day -> the shared Selvi is unchanged
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/visitors.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement** the module, `writer`, and the worker line in the six routes (S1's order stays: `sameOrigin`, `readJsonObject`, then `writer`).
- [ ] **Step 4: Run `pnpm test; pnpm e2e`.** Expected: PASS, with every earlier journey unchanged, since tests sign their own fresh workers in.
- [ ] **Step 5: Commit** `feat: per-visitor copies of the demo workers, made on first write`.

---

### Task 15: Cookies, HSTS and the route sweep

This task covers the rest of the security audit's live-link items: `secure` and `__Host-` decided by the protocol, HSTS and `upgrade-insecure-requests` on HTTPS only, the compose port bound to the loopback address, and every write route on `writer`. It runs once plans 02 and 03 have their routes in.

**Files:**
- Create: `lib/cookie-options.ts`, `lib/cookie-options.test.ts`, `lib/routes.test.ts`, `e2e/https.spec.ts`
- Modify: `lib/session.ts`, `lib/prefs.ts`, `next.config.ts`, `docker-compose.yml`, every POST route under `app/api/` outside `app/api/test/` (the worker line)

**Interfaces:**
- Consumes: `writer` (Task 14), `sessionWorker`, `WORKER_COOKIE`, `PREFS_COOKIE`.
- Produces:
  - `protoOf(headers: Headers, url: string): "http" | "https"`: the first value of `x-forwarded-proto`, else the URL's protocol.
  - `cookieOptionsFor(base, proto)`: over HTTPS the name gains `__Host-` and `secure: true`; over HTTP it stays as it is. Reads look only under the name for the request's protocol. This module has no `server-only`, so it can be tested.
  - `next.config.ts`:
    - `Strict-Transport-Security: max-age=63072000; includeSubDomains` only with `has: [{ type: "header", key: "x-forwarded-proto", value: "https" }]`;
    - the CSP's `upgrade-insecure-requests` under the same condition.
  - `docker-compose.yml` publishes `127.0.0.1:3000:3000`.
  - **Every POST route** resolves its worker through `writer`, or through `sessionWorker` where the shared demo must be refused (delete, stop, first run's field and confirm), and calls `sameOrigin` first.
  - On the live link, `POST /api/start` calls `expireVisitors` and `makeRoom` before it makes a worker, so first-run workers count against the cap.

- [ ] **Step 1: Write the failing tests.**

```
lib/cookie-options.test.ts
  "http keeps dm_w without secure"; "https gives __Host-dm_w with secure and path /"; the same for dm_p
lib/routes.test.ts
  "every POST route calls sameOrigin and then writer or sessionWorker, and none calls currentWorker": a scan of app/api/**/route.ts outside app/api/test, with three named exceptions that still call sameOrigin: app/api/demo (it only points the cookie at a shared demo), app/api/prefs (a device cookie) and app/api/start (it makes its own worker)
  "compose binds the loopback address": docker-compose.yml holds "127.0.0.1:3000:3000"
e2e/https.spec.ts
  "plain http sends no HSTS": request.get("/") has no strict-transport-security
  "forwarded https gets HSTS and a __Host- cookie": headers { "x-forwarded-proto": "https" } -> HSTS on "/"; a cookieless write sets "__Host-dm_w=" with Secure
```

- [ ] **Step 2: Run `pnpm test; pnpm e2e e2e/https.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement**, then sweep the routes.
- [ ] **Step 4: Run `pnpm typecheck; pnpm test; pnpm e2e`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: protocol-aware cookies, HSTS on https and every write route on writer`.

---

### Task 16: The §6.6 states on this plan's screens

**Files:**
- Create: `e2e/states.spec.ts`
- Modify: this plan's screens and components only (Help, the case picker, the hisaab button, the CSV button, Settings, first run, About, the offline banner)
- Strings: the matching files in `lib/i18n/`

**Interfaces:**
- Consumes: every screen from Tasks 1 and 5 to 11, and Phase 1's skeleton and toast.
- Produces, per §6.6:
  - **Empty:** the case picker with no employers says "अभी कोई मालिक नहीं" with the words to say ("बोलिए: शर्मा जी के यहाँ आज काम किया").
  - **Loading:** a skeleton for making a case, a hisaab or a CSV, and for a settings save. "एक पल…" at 4 s, and "नेटवर्क धीमा है" with Cancel at 15 s.
  - **Error:** Phase 1's error line with "फिर से कोशिश करें" (try again).
  - **Offline:** the banner (Task 1), and the save buttons wait.
  - **Key not set:** the Settings panel. **Mic refused:** first run's tap path.
  - **Limits:** `too_many_documents` reads "कागज़ात बहुत हो गए, पुराने हटाएँ"; `copies_full` reads "अभी बहुत लोग डेमो देख रहे हैं, थोड़ी देर बाद आएँ"; `busy` the same.
  - **Long text:** an 80-character name and a 60-character city wrap without overflow at 360 px.
  - **Right to left:** Urdu, Kashmiri and Sindhi get `dir="rtl"`; arrows mirror with `rtl:-scale-x-100`; amounts, numbers and receipt codes sit in `<bdi>`; transcripts and names use `dir="auto"`.
  - **Not yet checked:** the note in Settings and first run.
  - **Text size** up to 200 percent with no horizontal scroll.

- [ ] **Step 1: Write the failing tests.**

```
e2e/states.spec.ts
  "the case picker with no employers says what to say": as empty -> /help/case
  "a slow save shows एक पल… at 4 s and नेटवर्क धीमा है with Cancel at 15 s": page.route delays POST /api/hisaab; the clock is advanced
  "a failed save offers Try again": POST /api/case answers 500
  "a full demo says so": POST /api/cards answers 503 copies_full -> the line above
  "Urdu screens run right to left and keep numbers whole": a worker set to ur through /api/settings -> html dir "rtl"; "₹700" and the receipt code inside bdi
  "long names wrap at 360px on Help, Settings and the hisaab card"
  "200% text has no horizontal scroll on this plan's screens"
  axe on each state finds no serious or critical violation
```

- [ ] **Step 2: Run `pnpm e2e e2e/states.spec.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement** each state where it's missing.
- [ ] **Step 4: Run it again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: empty, loading, error, offline, limit, long text, right to left and large text states`.

---

### Tasks 17 to 22: Translations

These six tasks share one shape. Each writes only its own files, so all six can run at once.

| Task | Batch | Languages | Also writes |
|---|---|---|---|
| 17 | `core` | group A: bn gu mr ne or te kn ml as pa | `lib/engine/rb/<code>.ts` (bn is Task 4's) |
| 18 | `core` | group B: ur sd ks brx doi kok mai mni sa sat | `lib/engine/rb/<code>.ts` |
| 19 | `p03` | group A | none |
| 20 | `p03` | group B | none |
| 21 | `p0204` | group A | none |
| 22 | `p0204` | group B | none |

**Sizing.** A task's size is its keys times 10 languages, not its screens. The core batch is about 170 keys (Phase 1's table and the templates), plan 03's about 250, and plans 02 and 04's about 300. If a batch passes 300 keys when its task starts, split it by feature file into two tasks with the same shape.

**Files:**
- Modify: `lib/i18n/more/<code>/<batch>.ts` for the task's 10 languages, and the `rb` files where the table says

**Interfaces:**
- Consumes: the Hindi table for meaning, the English table for placeholders, `REFERENCE` for templates, and `LANGUAGES` for script and direction.
- Produces: each file's `table` with every key of its batch.
  - Every placeholder is kept, digits are Latin, and amounts keep ₹.
  - Official form names stay as they are.
  - Kashmiri and Sindhi are in Perso-Arabic script, Manipuri in Meetei Mayek and Santali in Ol Chiki (§8.3).
  - Each file's top comment lists the forms of the banned words it avoided in that language.
  - `startSample` is one short sentence of greeting in the language.

- [ ] **Step 1: Write the failing test.** In `lib/i18n.test.ts`: "batch `<batch>` is complete for `<codes>`": `missingKeys(code, batch)` is empty for each of the 10, where `missingKeys(code, batch): MessageKey[]` is added by Task 17 to the test helpers, or by whichever of these tasks lands first.
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, with the missing keys listed.
- [ ] **Step 3: Translate.** These are Claude's translations, unchecked until a native reader sees them (B15).
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS, including the placeholder test and "no Bidi or control character".
- [ ] **Step 5: Commit** `feat: <batch> strings in <group>`.

---

### Task 23: Native checks and the gate

**Files:**
- Create: `scripts/check-sheet.ts`, `e2e/languages.spec.ts`
- Modify: `lib/engine/languages.ts` (the `checked` flags), the hi, en and ta tables (the corrections), the CI workflow (`DAYMARK_ALL_LANGUAGES=1`)

**Interfaces:**
- Consumes: every table, `LANGUAGES`, and the three native speakers' marked sheets.
- Produces:
  - `pnpm check-sheet <code>` writes a two-column sheet of English and the language for each key, grouped by screen, into `check-sheets/<code>.md`. That folder is gitignored, since the sheets go to the speakers.
  - The corrections from the Hindi, English and Tamil speakers go into the tables. A test that quotes a changed string changes with it.
  - `checked` stays true only for hi, en and ta, the three with a native speaker's check, and the not-checked note shows for the other 20.
  - CI sets `DAYMARK_ALL_LANGUAGES=1`, so a missing string fails the build from here on.

- [ ] **Step 1: Write the failing tests.**

```
e2e/languages.spec.ts
  "every language opens Home in its own language": for each of the 23, a fresh worker set through /api/settings -> html lang is the code and dir is dirOf(code)
  "the not-checked note shows for the 20 and not for hi, en or ta": /settings
```

- [ ] **Step 2: Run `$env:DAYMARK_ALL_LANGUAGES = "1"; pnpm test; pnpm e2e e2e/languages.spec.ts`.** Expected: FAIL until every batch has landed.
- [ ] **Step 3: Implement** the script, apply the corrections and turn the gate on.
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: native checks for Hindi, English and Tamil, and every language required in CI`.

---

## Appendix: the deploy day (not a task)

The deploy is the submission day's job. It's written down here so this plan's code is ready for it.

- **One deploy for the whole batch.** Then one fetch of the live URL to read what only production holds: the status, the headers, a `Set-Cookie` with `__Host-`. At most one fix deploy, and one fetch after it. No loop against production, and no agent told to verify against the live site.
- **Before the deploy:**
  - an IP-keyed firewall rate rule on `POST /api/*`, since the firewall's blocks aren't billed and a refusal in code has already cost an invocation;
  - the ElevenLabs spend cap and plan 02's daily caps;
  - `ELEVENLABS_API_KEY` and `DATABASE_URL` set, with no `NEXT_PUBLIC_` variable.
- **Seed the live database once Task 0 has merged**, or delete its two shared demo workers so the start seeds them again. Every visitor copy inherits the shared demo's dates.
- **Neon roles.** The runtime role has no UPDATE on entries. Check on a Neon branch, with one statement, that deleting a worker still cascades to its entries when the runtime role has no DELETE on entries. If it doesn't, keep DELETE for the purge step.
- **Cost figures.** Vercel's billing figure is the whole team's, not this project's, because its records carry no project. Report the plan's fixed daily line apart from metered usage.

## Questions the spec doesn't settle, with the answers this plan takes

The first five need a decision before their tasks start.

- **Where setting and profile cards wait for their yes.** No plan stores non-entry cards. This plan signs them as tokens (Task 9), so no table is needed.
- **The 20 other languages sit outside `lib/i18n/<feature>.ts`.** They're in per-language batch files instead, because feature files reach every phone and six translation tasks would share them (see "Running in parallel").
- **Who builds the hooks plan 02 expects from plan 03?** This plan does: help, the case and hisaab documents, the CSV export and the setting card (see Contracts).
- **The live link holds "seeded data only" (§10.4), yet the demo banner offers "अपना शुरू करें" (B17).** Keep both. On the live link a first-run worker is a visitor: it's deleted after 24 hours and counts against the cap, and the consent step says so.
- **How a cookieless judge reaches Talk.** The consent switch's POST goes through `writer`, which makes the copy and the cookie. The token route keeps `sessionWorker`.
- **What happens at the cap.** The idlest copy goes if it's been idle 10 minutes; otherwise 503. The firewall rule stops a sustained loop.
- **Native or Latin digits.** Latin in every language (`-u-nu-latn`), as the design system says.
- **S18's "skip no-store" against Next marking dynamic pages no-store.** Store navigations anyway, cleared whenever the worker changes. Task 1 checks the header on a local production build first.
- **CSV with no cookie.** The shared demo's record, which is public on Home. A present but failing cookie gets 401.
- **Spoken numbers in the 20 languages.** Digits in `say`, read by the voice. Hindi and English keep their number words.
- **`wa.me` and S10.** The link's origin is a constant and only its encoded query comes from record text.
- **Text size and read-aloud.** A device cookie, not the worker's record, since they belong to the phone.
- **The about page's languages.** English and Hindi. It's for judges.
- **Switching demos.** It starts a fresh copy, and the earlier one stays until it expires.
- **Help in Tamil Nadu.** The national numbers only, because §8 gives no state number.

## Self-review

- **Spec coverage.**
  - B13 is Tasks 5 and 6, B15 is Tasks 2 to 4 and 17 to 23, and B9 is Task 7.
  - The CSV export is Task 8, Settings Task 9, and first run's tap path Tasks 10 and 11.
  - B19 is Tasks 12 and 13, B18 is Tasks 14 and 15 and the appendix, Phase 1's Task 13 is Task 1, and §6.6 is Task 16.
  - The demo week is Task 0.
- **Step scan.** Every code step names its file and signature, and every test step its assertions. The three places that depend on another plan's code say what happens when it isn't there yet: `purgeWorker`, `<FirstRunVoice>` and the token route.
- **Types.** `Lang` is `LangCode` from Task 3 on. `DocDraft` and `MessageKey` are plan 03's, and `writer`'s result is the same in Tasks 14 and 15. `AgentCard` is plan 02's, signed in Task 9 and used again in Task 11.
- **Review Focus.** Each of the five has its test in its owning task.
- **Proportion.** The plan gives signatures and assertions, not bodies. Its longest blocks are the language table and the help rows, which are data the spec fixes.
