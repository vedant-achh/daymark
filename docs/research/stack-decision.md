# Stack decision for Apni Hazri

Researched 24 Nov 2026 for the 27-29 Nov build. Verdicts come first; each factual claim names its source. **UNVERIFIED** marks what I could not confirm.

How the sources were read:

- **eve docs** means the docs that ship inside the `eve@1.4.0` npm tarball (`node_modules/eve/docs/...`). The `vercel:eve` skill names them as the source of truth and says not to rely on the skill itself.
- **Skill** means a Vercel or Anthropic skill loaded in this session: `vercel:eve`, `vercel:workflow`, `vercel:queues`, `vercel:chat-sdk`, `vercel:nextjs`, `claude-api`.
- **Versions** are npm `latest` dist-tags read with `npm view` on 24 Nov 2026. The date after each one is its publish date.
- Web lookups went through Exa, WebFetch and the Vercel docs search. Firecrawl was out of credits for part of the session.
- No production URL was probed and nothing was deployed.

---

## Verdicts

| # | Question | Verdict |
|---|---|---|
| 1 | eve | Skip it, for the backend and for every part of the 3-day build. Its model calls go through the AI SDK, not `@anthropic-ai/sdk`. Your pipeline is one structured call per utterance, not an agent loop. And it is nine days old. Revisit it after the hackathon for a multi-turn WhatsApp or phone-call assistant. |
| 2 | Workflow / Queues / Cron | One daily Cron Job calls one route, which sends every nudge (evening, payday, BOCW 90-day) by Web Push. Link expiry needs no scheduler: store `expires_at` and check it on read. Skip Workflow, Queues and Schedules for the demo. |
| 3 | WhatsApp voice notes | Use wa.me links in the demo and put the voice-note channel on the roadmap slide. The test number is free and needs no business verification. What makes it a poor bet is setup friction, a webhook that has to be deployed before it can be tested, and a second input surface to debug. Reminders can't go over WhatsApp cheaply anyway, because business-initiated messages must be paid templates. |
| 4 | App framework | Next.js 16.4.6, App Router, Node runtime. A hand-written service worker for push, an IndexedDB outbox via `idb-keyval`, Drizzle 0.45.4 with `pg` and `attachDatabasePool` on Neon, and private Vercel Blob for audio. |
| 5 | Other Vercel/AI pieces | Adopt Web Push (`web-push`). Skip AI Gateway, AI SDK transcription/speech, BotID, Workflow and Queues. For PDFs, render HTML statement pages and use the browser's print-to-PDF instead of a PDF library: the browser shapes Devanagari correctly, and react-pdf has an open mark-positioning bug. |

**Confirm your Vercel plan before day 1.** The cron and Schedules limits below differ between Hobby and Pro. Your global notes describe a team bill with a subscription line, which may mean Pro. Nothing else in this doc changes with the plan.

---

## Decision table

| Layer | Pick | Why | Rejected alternatives | Gotchas | Packages (version, publish date) |
|---|---|---|---|---|---|
| App framework | Next.js App Router, Node runtime (Next 16 builds with Turbopack by default, per [Negi](https://deepak.cnippet.dev/blogs/nextjs-16-pwa-with-serwist)) | One deploy holds the worker PWA, the public contractor page, the NGO dashboard, the print pages and the API routes. Server-rendering the contractor page helps the WhatsApp in-app browser on a cheap phone. | Vite SPA plus separate functions (more wiring); eve (see below) | `middleware.ts` is `proxy.ts` in Next 16 (`vercel:nextjs` skill, `references/file-conventions.md`). Keep the default Node runtime: `pg` and `node:crypto` need it (`references/runtime-selection.md`). Leave `cacheComponents` off; it silently breaks Serwist if you add Serwist later ([Negi, Aug 2026](https://deepak.cnippet.dev/blogs/nextjs-16-pwa-with-serwist)). | `next@16.4.6` (9 Nov), `react@19.3.1` (14 Oct) |
| Claude call (transcript to ledger events) | `@anthropic-ai/sdk`: `client.messages.parse()` with `output_config: { format: zodOutputFormat(schema) }`, model `claude-opus-5-5` | Your coding rules require it, and the SDK validates the reply against the zod schema (`claude-api` skill, `typescript/claude-api/tool-use.md`). | AI SDK / `@ai-sdk/anthropic`, AI Gateway, eve (all send the call through a different client) | On Opus 5.5, forced `tool_choice` (`any` or `tool`) returns 400, and thinking can't be disabled. Effort defaults to `medium`, so set `output_config.effort` yourself: try `low` for read-back latency and raise it only if extraction gets worse. Check `stop_reason === "refusal"` and a null `parsed_output`. The skill also recommends the server-side `fallbacks` beta (`server-side-fallback-2026-07-01`, `fallbacks: "default"`) for Opus 5.5 code. Schema limits: `anyOf` is supported, while numeric bounds and string lengths are not sent to the API (the SDK checks them client-side). The skill doesn't list `oneOf` either way (**UNVERIFIED**), so write the six event types as `z.union` and test the schema once. (All from the `claude-api` skill, `shared/tool-use-concepts.md`.) | `@anthropic-ai/sdk@1.13.0` (23 Nov), `zod@4.6.7` (12 Oct; the SDK's peer range is `^3.25 \|\| ^4`) |
| Ledger store | Neon Postgres through Drizzle on a node-postgres `Pool`, with `attachDatabasePool(pool)` from `@vercel/functions` | Neon's own Vercel guide recommends pooled TCP on Fluid compute and shows exactly this Drizzle setup ([Neon: connecting from Vercel](https://neon.com/docs/guides/vercel-connection-methods)). It also gives you interactive transactions, which the hash-chain append needs. | `drizzle-orm/neon-http`: its `transaction()` throws "No transactions support in neon-http driver" ([source](https://github.com/drizzle-team/drizzle-orm/blob/main/drizzle-orm/src/neon-http/session.ts)). Prisma: the `prisma` CLI's `latest` tag is `8.0.0-rc.35` while `@prisma/client` is `7.10.1`, so version churn mid-hackathon. Drizzle 1.0 is still `rc`. | Store money as integer paise (`bigint`). Append inside one transaction: take a per-worker lock (`pg_advisory_xact_lock(worker_id)` or `SELECT ... FOR UPDATE` on the worker row), read the previous hash, compute SHA-256 over canonical JSON (sorted keys) plus server timestamp and GPS, then insert. Store the exact string you hashed so verification can redo it. Add database backstops, because offline replays will double-submit: `UNIQUE (worker_id, seq)` on events, `UNIQUE (client_clip_id)` on the clips table, and `UNIQUE (clip_id, event_index)` on events, since one clip ("9 se 6 kaam kiya, 700 roz tay hai, 500 advance liya") yields three events. The pool assumes Fluid compute is on for the project (check project settings). | `drizzle-orm@0.45.4` (8 Oct), `drizzle-kit@0.31.11` (21 Sep), `pg@8.23.1` (30 Sep), `@types/pg@8.23.1`, `@vercel/functions@3.11.3` (13 Nov) |
| Audio clip storage | Vercel Blob with `access: 'private'`, written server-side from the entry route | These are recordings of real workers' voices, so they are personal data. Private blobs are read only through your own route with `get(pathname, { access: 'private' })` ([Vercel Blob private storage](https://vercel.com/docs/vercel-blob/private-storage)). | Public blobs | Put the audio's SHA-256 into the ledger hash, so the evidence chain covers the clip too. A 15-second clip is tens of KB as Opus and about 480 KB as 16 kHz mono WAV, so send it through the entry route. Switch to Blob client uploads only if clips grow to several MB. | `@vercel/blob@2.9.0` (9 Nov) |
| Offline capture | IndexedDB outbox through `idb-keyval`. Each clip is stored as `{ clipId, audio Blob, recordedAt, gps }` and flushed on the `online` event and on app open. | The outbox needs three operations: put, list, delete. | Dexie (no indexed queries needed). Serwist `BackgroundSync` (the queue lives inside the service worker, so the page can't easily show "1 entry pending"). Next's experimental `useOffline`, which gives connectivity-aware UI and automatic retries of failed navigations and Server Actions ([Next PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps)). My inference, not checked: those retries don't persist a recorded clip if the app is closed. | The client UUID per clip is the idempotency key. Keep both `recorded_at` (device clock) and `received_at` (server clock); the server time is the one in the hash chain. Confirmation becomes asynchronous for offline clips: the read-back plays when the clip syncs. | `idb-keyval@6.3.0` (8 Jul) |
| PWA shell and reminders | `app/manifest.ts`, a hand-written service worker (`push`, `notificationclick`, and cache-first for `/_next/static/*`), and Web Push with VAPID keys | This is the pattern the official Next.js PWA guide uses, and push needs a service worker anyway ([Next PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps)). | `@serwist/next` in its webpack-plugin mode, which does not run on Turbopack. Serwist also documents a configurator mode said to work with Turbopack; I didn't read that page (**UNVERIFIED**). `@serwist/turbopack` works, but has two silent production traps: `cacheComponents`, and a duplicate `serwist` copy that disables the offline fallback ([Negi](https://deepak.cnippet.dev/blogs/nextjs-16-pwa-with-serwist); [Serwist Turbopack docs](https://serwist.pages.dev/docs/next/turbo)). Adopt it only if full offline precaching becomes necessary. | Generate keys with `npx web-push generate-vapid-keys`. Android shows a notification permission prompt; ask after the first successful entry, not on first load. Test the service worker with `next build && next start`, not `next dev`. | `web-push@4.0.0` (6 Nov). Optional: `@serwist/turbopack@9.5.15` (17 Nov) |
| Scheduled nudges | One Cron Job, e.g. `"0 13 * * *"` (13:00 UTC = 18:30 IST), calling `/api/cron/daily`. That route sends the evening "no entry today" reminder, payday reminders and BOCW progress nudges at 30/60/75/90 days. | One sweep over Postgres covers every nudge, with no new primitive. | Workflow `sleep()` per worker, Queues, Schedules, eve schedules (see the scheduling section) | On Hobby it fires somewhere between 18:30 and 19:29 IST (Vercel's example: `0 1 * * *` fires between 1:00 and 1:59), once a day at most. Guard the route with `CRON_SECRET` ([manage cron jobs](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs)). Make it idempotent with a `nudges_sent (worker_id, kind, date)` unique row. A 7 pm cron can't appear in a 3-minute recording, so add a guarded "send nudges now" trigger that calls the same handler. | none |
| Contractor confirmation | Public page `/c/[token]` with Haan / Nahi buttons, shared through a `wa.me` deep link | No install, no Meta setup | Interactive buttons over the WhatsApp Cloud API (needs the channel) | Use a 128-bit random token, single use, with `expires_at`. Record the tap as a ledger event with server time. URL-encode the Devanagari prefill text. | none |
| Documents (hisaab, 90-day statement, wage-claim pack) | Server-rendered HTML pages with print CSS and Noto Sans Devanagari through `next/font/google`. "PDF" is `window.print()`. **UNVERIFIED**: that Android Chrome's print dialog offers Save as PDF from an installed, standalone PWA. Test it on the phone before 27 Nov; the pre-flight list includes it. The NGO dashboard prints the same pages. | The browser shapes Devanagari correctly (conjuncts, matras, anusvara), with zero dependencies. | `@react-pdf/renderer`: it shapes Indic text through fontkit (an [April 2026 commit](https://github.com/diegomura/react-pdf/commit/143af597ead7f59f695785a622b030749d2e8dae) says so), but [issue #3576](https://github.com/diegomura/react-pdf/issues/3576) (open since 3 Oct 2026, on 4.9.0) reports that GPOS mark offsets are ignored at render, which misplaces combining marks. The fix [PR #3618](https://github.com/diegomura/react-pdf/pull/3618) is unmerged. `4.9.1` was published on 24 Nov with unknown contents (**UNVERIFIED** whether it fixes this). `pdf-lib`: last release 2021, shaping not verified. | If a real file is needed (for example a PDF attachment for the NGO), the upgrade is `puppeteer-core` with `@sparticuz/chromium` on one route. That is a heavy function, so keep it off the demo path. | none. Fallback: `puppeteer-core@25.18.1`, `@sparticuz/chromium@153.0.0` |
| Speech-to-text interface | Your `transcribe()` adapter (Wispr Flow or Sarvam), called directly from the entry route | The voice-layer research owns this choice. | AI SDK `transcribe()` through AI Gateway. eve's voice-note pattern uses `openai/whisper-1` (eve docs `patterns/voice-notes.md`), and OpenAI's transcribe models trail Indic-tuned ones on Indian speech (`tech-building-blocks.md`: Hindi OIWER 19.6 for GPT-4o Mini Transcribe against 5.0 for Sarvam Audio on Voice of India). | Wispr's REST API takes 16 kHz base64 WAV (`hackathon-and-wispr-flow.md` §B4), while the browser's `MediaRecorder` gives WebM/Opus. Agree the clip format with the voice research before day 1. Vercel Functions can now accept inbound WebSockets through `upgradeWebSocket()` (`@vercel/functions` 3.10.0 or later, plus `ws`; [Vercel functions package](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package)), which matters if the voice layer streams. | `sarvamai@1.1.22` (23 Nov), if Sarvam is the fallback |
| Abuse control | None for the demo. Before sharing the app publicly, add a Vercel Firewall rate-limit rule on `/api/entry`. | Per your global notes, Vercel doesn't bill requests the firewall blocks, while app-level limiting has already paid for an invocation. | BotID (the demo has one user); app-level rate limiting | The entry route spends money on speech-to-text and Claude on every call. | none |

---

## eve verdict

### What it is

eve is "a filesystem-first framework for durable backend agents". An agent is a directory: `instructions.md`, `tools/`, `skills/`, `connections/`, `channels/`, `subagents/`, `schedules/` and an optional `agent.ts`. eve compiles that directory and serves it as an HTTP message route plus a reconnectable session stream (eve docs `README.md`). Every session runs as one workflow on the Workflow SDK (Vercel Workflow when deployed). Turns are checkpointed at step boundaries, and sessions survive restarts and redeploys (eve docs `concepts/execution-model-and-durability.mdx`).

### How mature it is

- `eve@1.0.0` was published 15 Nov 2026. `1.4.0` came out 23 Nov: seven releases in total, six since 1.0.0 (`npm view eve time`).
- Dynamic schedules are imported from `eve/experimental/schedules`, and their docs say "This API is experimental and may change" (eve docs `experimental/dynamic-schedules.mdx`).
- It depends on a release-candidate Nitro (`nitro@3.0.261103-rc`) and lists `ai@^7`, `next@^16` and `chat@^4.42` among its peer dependencies (`package.json`).

### What it would give you, concretely

| Capability | What eve offers | What Apni Hazri needs for the demo |
|---|---|---|
| Durable per-worker sessions | Sessions that last days, checkpointed per step | One extraction per clip. Context (known employers, sites, last question asked) is one Postgres query. |
| Memory | Memory slots under `agent/memory/`, scoped `byPrincipal`, stored by file, Supermemory or Upstash providers (eve docs `memory/index.mdx`) | The ledger is the memory, and it must be deterministic. |
| Schedules | Cron files with an IANA `timezone`; handler form sends into a channel (eve docs `schedules.mdx`) | One daily sweep |
| Channels | Slack, Discord, Teams, Telegram, Twilio (SMS and speech-transcribed calls), GitHub, Linear and others. WhatsApp only through the Chat SDK channel, with your own Meta credentials and `streaming: false` (eve docs `channels/chat-sdk/index.mdx`, `channels/twilio/index.mdx`) | wa.me links for the demo |
| Tools and approvals | Typed tools with `defineTool` and zod, plus human-in-the-loop approvals (eve docs `tools/`) | Haan / Nahi is a button on a page. |
| Evals | `.eval.ts` files run against a real agent server with `eve eval` (eve docs `evals/index.mdx`) | A fixed list of Hinglish utterances and expected events, checked by a script, covers it. |
| Frontend | The agent runs as a separate service under `/eve/v1/*` beside Next.js. `eve add channel/web` scaffolds a chat app, and the client SDK can request an `outputSchema` (eve docs `guides/frontend/nextjs.mdx`, `guides/client/output-schema.mdx`) | One mic button, a preview and a spoken "haan". This is not a chat UI. |
| Voice notes | Audio arrives as a file in the agent's sandbox, and you add a transcription tool (eve docs `patterns/voice-notes.md`) | The clip goes straight to `transcribe()`; a sandbox in the path of every entry adds latency and cost. |

### Can it use Claude through the Anthropic SDK?

No. This is the explicit trade-off. eve's `model` setting takes either a Gateway model string, which routes through the Vercel AI Gateway with project OIDC, or an AI SDK language model instance (eve docs `agent-config.md`; `guides/deployment/vercel.mdx`). Its "direct" helper `anthropic()` from `eve/models/anthropic` is a vendored `@ai-sdk/anthropic`: the shipped file calls `createAnthropic` from `#compiled/@ai-sdk/anthropic` (`dist/src/public/models/anthropic/index.js`). So the agent loop's Claude calls never go through `@anthropic-ai/sdk`. You could call `@anthropic-ai/sdk` inside an eve tool, but then each utterance pays for two model calls: eve's loop and your extraction.

### Does it suit a voice-first web client?

Not well. Its client is a chat session: messages go in, streamed text or a structured result comes out. Apni Hazri's flow is one clip, one structured preview, a spoken "haan" and a deterministic write. The `claude-api` skill puts extraction like this in the single-call tier and says to reach for agents only when the task needs open-ended, model-driven steps.

### Verdict: skip

In order of weight:

1. It routes the core Claude call through the AI SDK, which breaks your coding rule.
2. The pipeline is one structured call followed by deterministic TypeScript, so there is no agent loop for eve to run.
3. It is nine days old, with experimental dynamic schedules and three extra moving parts (a separate agent service, Workflow, Sandbox). That means more build minutes and more things that can break on camera.
4. Everything it would give the demo is already covered by a Postgres table (context), one cron (nudges) and a page (confirmation).

It could earn a place later in a multi-turn assistant on WhatsApp or a phone line. Picture a worker sending three voice notes across an evening, the assistant asking "kaunsi site?", and an approval step before anything reaches the ledger. eve's Chat SDK WhatsApp channel and its Twilio channel (which answers calls and transcribes speech, eve docs `channels/twilio/index.mdx`) match the roadmap's WhatsApp and missed-call items. Revisit it after the hackathon, and only if AI SDK routing is acceptable for that surface.

---

## Scheduling: why one cron is enough

The limits come from [Cron Jobs usage and pricing](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) and [Schedules limits](https://vercel.com/docs/schedules/limits).

Every plan gets 100 Cron Jobs per project. On Hobby a Cron Job runs once per day at most, with per-hour precision (±59 min), and a more frequent expression fails the deployment. On Pro the minimum is once per minute, with per-minute precision. Vercel calls Cron Jobs "a legacy feature [that] will be migrated to Schedules in the future".

Schedules are in public beta. Hobby always uses a 15-minute jitter window, so a cron schedule runs every 15 minutes at most, and a Hobby team gets 500 dynamic schedules and 5,000 runs per billing period. One-time schedules exist (`{ type: 'single', at }`), but dynamic schedules can only target queue topics ([Schedules SDK](https://vercel.com/docs/schedules/sdk)). The SDK is `@vercel/schedules@0.0.3`, published 4 Nov. The limits page also mentions function and path targets, and the Cron page says Schedules include timezones, so on Hobby a static Schedule might give a 15-minute window instead of ±59 minutes. I didn't see the config syntax for a path target (**UNVERIFIED**). The beta status is enough reason to stay on a Cron Job for the demo.

What each job needs:

| Job | Needs | Mechanism |
|---|---|---|
| Evening reminder if no entry | Once a day, roughly in the evening | The daily cron sweep |
| Payday reminder | Once a day | Same sweep |
| BOCW 90-day progress nudges | Once a day, when a threshold is crossed | Same sweep, computed from the ledger |
| Contractor link expiry | Nothing runs at expiry | `expires_at` column, checked when the page loads |
| The voice entry itself | Request/response, because the worker is waiting for the read-back | A plain route handler. If it fails, the offline outbox retries. |

There is no multi-step job that has to survive a crash between steps, which is the case Workflow exists for (`vercel:workflow` skill). Queues fit fan-out and buffering (`vercel:queues` skill), and there is nothing to fan out yet.

Nudges go out by Web Push. WhatsApp can't carry them cheaply: messages a business starts must be templates, and since 1 Oct 2026 utility templates to Indian numbers cost ₹0.115 each, even inside the 24-hour window ([Meta pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing); [Mint, 1 Oct 2026](https://www.livemint.com/technology/whatsapp-business-platform-gets-costlier-from-today-what-indian-businesses-need-to-know-about-new-messaging-charges-11790836512655.html)).

If reminders later need a per-worker time, use Schedules (one dynamic schedule per worker, with a timezone) or a Workflow `sleep()`. If the WhatsApp channel gets built and needs retries, that is the point to add Queues.

For the demo, trigger the same handler from a guarded button, or with `vercel crons run /api/cron/daily`, which needs a production deploy first ([vercel crons](https://vercel.com/docs/cli/crons)).

---

## WhatsApp voice-note channel: roadmap, not demo

Adding WhatsApp to a Meta app gives you a test number with no business verification and no payment method. It sends only to recipients you add and verify with a code on WhatsApp. Older docs capped that list at five; Meta's current pages state no number. The temporary token expires in about a day, so anything longer needs a system-user token ([Meta get-started](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started); [InfiQ glossary, reviewed 19 Oct 2026](https://www.infiq.in/glossary/test-phone-number), a secondary source).

Since 1 Oct 2026 Meta charges per delivered message, and messages from users are free. Service replies inside the 24-hour window are free for the first 1,000 per business number per month ([Meta pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)) and ₹0.115 each after that ([WayCRM's copy of the INR rate card](https://waycrm.in/whatsapp-api-pricing-india/), secondary). Utility templates cost ₹0.115 even inside the window ([Mint](https://www.livemint.com/technology/whatsapp-business-platform-gets-costlier-from-today-what-indian-businesses-need-to-know-about-new-messaging-charges-11790836512655.html)).

`@chat-adapter/whatsapp@4.45.0` handles inbound `audio` and `voice` messages: its `dist/index.js` maps `inbound.voice` to an audio attachment, and its README lists "Audio / Voice: Yes". Chat SDK needs a state adapter, and `@chat-adapter/state-pg` could reuse Neon. eve's docs note that WhatsApp can't edit sent messages, so replies must not stream.

On the test number the demo costs nothing, so cost isn't what rules it out. Setup is: a Meta app, a business portfolio and a system-user token. Meta can only reach a deployed webhook URL, so each handler change becomes a deploy unless you run a tunnel. And it is a second input surface to test in three days. The mic button and the Hinglish entries already carry the voice-first and India-relevance scores, so the WhatsApp voice-note and missed-call channels can sit on the roadmap slide.

Build it only if everything on day 3 is done by midday. In that case: `chat` plus `@chat-adapter/whatsapp`, one webhook route feeding the same `processClip()` as the PWA, tested with your own phone as a verified recipient.

---

## Build order for 3 days

### Before 27 Nov: accounts and keys only

Check on the Discord whether code written before 27 Nov is allowed (`hackathon-and-wispr-flow.md`, A9). Until then, set up:

- Anthropic and Sarvam API keys.
- A Neon project and its `DATABASE_URL`.
- The Vercel project linked, and the plan confirmed.
- VAPID keys, a Blob store token and a `CRON_SECRET`.
- An Android phone with USB debugging on.
- A five-minute print test on that phone: open any page with Devanagari text in Chrome and as an installed PWA, run `window.print()`, and confirm Save as PDF appears and the matras render. If it fails, the Puppeteer fallback moves onto the day-2 plan.
- A question to the organisers about Wispr Voice Interface API access.

### Day 1 (27 Nov): the whole voice loop on the phone, local only

1. Next app with one screen and the big mic button. Record a clip and POST it with `clipId`, `recordedAt` and GPS to `/api/entry`.
2. In `/api/entry`: write the clip to private Blob and run `transcribe()` in parallel (Sarvam until a Wispr key arrives). Then the Claude `messages.parse()` call. Return the preview events plus the Hindi read-back text.
3. Read-back by TTS, with the browser's `speechSynthesis` (`hi-IN`) as the zero-cost fallback. Then "haan" (a short clip or a big button) goes to `/api/confirm`, which appends to the ledger in a transaction with the hash chain.
4. The ledger fold: a pure TypeScript function from events to balances in paise, plus one assert-based self-check script.
5. Test on the phone through Chrome remote debugging with port forwarding. `localhost` is a secure context, so the mic works without deploying.
6. End of day: deploy 1.

### Day 2 (28 Nov): the rest of the worker app

1. Queries ("kitna baaki hai") and corrections. The clarifying-question loop: store the last question on the worker row.
2. Contractor link: token, the `/c/[token]` page, Haan / Nahi, `wa.me` share.
3. Offline outbox with `idb-keyval`, tested with airplane mode.
4. Hisaab page and the BOCW 90-day statement page, both with print CSS.
5. Manifest, service worker, push subscription, `/api/cron/daily`, the cron entry, and the manual trigger.
6. End of day: deploy 2.

### Day 3 (29 Nov): NGO side and the recording

1. NGO dashboard: a case list that opens a pre-filled wage-claim page.
2. Seed demo data and do a Hindi copy pass. Swap in the Wispr adapter if a key arrived.
3. Record the 3-minute video on the phone, then do deploy 3.
4. WhatsApp only if everything above is done by midday (see the WhatsApp section).

### Deploy budget

Three production deploys, plus at most one fix. Your measured cost is $0.10 to $0.20 per build, so batch changes and test on the phone locally between deploys.

---

## Package list

| Package | Version | Published | Role |
|---|---|---|---|
| `next` | 16.4.6 | 2026-11-09 | App framework |
| `react` | 19.3.1 | 2026-10-14 | UI |
| `@anthropic-ai/sdk` | 1.13.0 | 2026-11-23 | Claude structured extraction |
| `zod` | 4.6.7 | 2026-10-12 | Event schema |
| `drizzle-orm` / `drizzle-kit` | 0.45.4 / 0.31.11 | 2026-10-08 / 2026-09-21 | Schema, queries, migrations |
| `pg` / `@types/pg` | 8.23.1 | 2026-09-30 | Pooled TCP to Neon |
| `@vercel/functions` | 3.11.3 | 2026-11-13 | `attachDatabasePool`; `upgradeWebSocket` if the voice layer needs it |
| `@vercel/blob` | 2.9.0 | 2026-11-09 | Private audio storage |
| `idb-keyval` | 6.3.0 | 2026-07-08 | Offline outbox |
| `web-push` | 4.0.0 | 2026-11-06 | Reminders |
| `sarvamai` | 1.1.22 | 2026-11-23 | Speech-to-text fallback (voice-layer decision) |
| `@serwist/turbopack` | 9.5.15 | 2026-11-17 | Optional, only for full offline precache |
| `puppeteer-core` / `@sparticuz/chromium` | 25.18.1 / 153.0.0 | 2026-11-17 / 2026-09-11 | Optional, only if a server-made PDF file is required |
| `chat` / `@chat-adapter/whatsapp` | 4.45.0 | 2026-11-13 | Roadmap or stretch only |

Not used: `eve@1.4.0`, `ai@7.0.181`, `@ai-sdk/anthropic@4.0.107`, `workflow@5.8.0`, `@vercel/queue@0.11.0`, `@vercel/schedules@0.0.3`, `@react-pdf/renderer@4.9.1`, `dexie@4.4.7`, `@prisma/client@7.10.1`, `botid@1.5.13`.
