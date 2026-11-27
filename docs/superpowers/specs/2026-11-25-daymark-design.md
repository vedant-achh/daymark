# Daymark: design

Status: draft for approval, 25 Nov 2026. Supporting research lives in `docs/research/`: `stack-decision.md` (stack and eve verdict), `voice-layer.md` (speech-to-text, read-back, browser audio), `domain-rules.md` (labour codes, welfare boards, evidence and data-protection law) and `hackathon-and-wispr-flow.md` (rules and rubric). Claims below that come from those files are not re-cited here.

## 1. Intent

Most of India's informal workers (31.89 crore on e-Shram by August 2026; about 5.7 crore registered with construction welfare boards by June 2024) are paid by the day, the piece or the month with no payslip. A daily-wage worker agrees wages by word of mouth, and only the contractor keeps the register of days and payments. At settlement the worker can't show anything, the welfare board wants 90 days of work on paper, and labour helplines start every case by asking for records the worker doesn't have.

Daymark lets the worker keep their own record by speaking for ten seconds a day in Hindi or Hinglish. The app turns speech into a structured, tamper-evident ledger, reads every entry back for a spoken "haan", answers questions about money owed, and turns the record into the documents people actually ask for: a weekly hisaab the contractor can confirm, a 90-day work statement for the welfare board, and a case summary for a helpline.

Success for the hackathon means a high score on the Round 2 rubric (voice-first 30%, India relevance 25%, working product 25%, originality 20%) with a 3-minute recording that shows only things that work. Success for the product means workers using it daily and NGOs and helplines building their casework on it.

## 2. Goals, non-goals, anti-goals

Goals
- Every worker action can be done by voice. Screens confirm and display, they are not where input happens.
- No amount, date or read-back sentence ever comes from the LLM unchecked. Code does the money.
- The record is tamper-evident and keeps the worker's own voice clip for every entry.
- Outputs match what real institutions ask for (state board formats, helpline intake).
- The engine is separate from the wage domain, so a different Round 2 brief changes the domain pack, not the engine.

Non-goals
- A payroll or attendance app for contractors.
- Legal advice, filing claims on the worker's behalf, or registering them with any government portal.
- Moving money, lending or credit scoring.
- A job marketplace.

Anti-goals (things that would make it a failure even if it works)
- Calling the record "proof", "certificate" or "legal". It is "a record to show".
- Saving anything the worker did not confirm.
- Exposing the worker to the contractor without the worker choosing to send the link.
- A demo that shows a feature which doesn't work end to end.
- Needing the worker to read in order to use it.

## 3. Constraints

- Round 2 brief goes live 27 Nov; build closes 29 Nov 23:59 IST. Submission: pain point, impact, 3-minute screen recording, GitHub link, a note on how Wispr Flow was used. No live URL required. An AI screens the submission first.
- Solo builder working with Claude Code, built by voice through Wispr Flow.
- Whether code written before 27 Nov is allowed is unknown (asked on Discord). Until answered, only accounts, keys and throwaway spikes happen before 27 Nov.
- Wispr's Voice Interface API is the primary speech-to-text. Keys come from platform.wisprflow.ai, but the docs (checked 25 Nov) say access needs the Flow team's approval and that they aren't taking new partners. Plan: try the platform with the registration email, then ask the organisers at the 25 Nov masterclass. The fallback keeps the demo working if the key is late.
- The fallback speech provider competes with the sponsor. It stays out of Round 1 text and the demo narration; the README names it plainly.
- Vercel costs: batch deploys, never probe production in a loop.
- The Round 2 problem statement is the same for everyone and may not match this idea. The engine/pack split is the hedge.

## 4. Approaches considered

| Approach | Verdict | Why |
|---|---|---|
| A. Next.js PWA with plain route handlers, Anthropic SDK for one structured extraction call per clip, provider adapters for speech | Chosen | One deploy covers the worker app, the contractor page, the NGO console, print pages and APIs. Smallest number of moving parts for a 3-day build. |
| B. eve (Vercel's durable agent framework) | Rejected for now | Its model calls go through AI Gateway or its bundled AI SDK provider, not `@anthropic-ai/sdk`; the pipeline is one structured call per clip, so there's no agent loop for eve to run; it is nine days old and its dynamic schedules are experimental. Reconsider later for a multi-turn WhatsApp or phone assistant. |
| C. Native Android app | Rejected | Install friction for workers, Play Store review, and no time. |
| D. WhatsApp-first bot | Roadmap | Meta onboarding and a deployed webhook don't fit 3 days. The engine will sit behind this channel later. |

## 5. Architecture

```
 Phone (PWA)                        Server (Next.js on Vercel, Node runtime)
 ─────────────                      ────────────────────────────────────────
 mic → 16 kHz WAV ─┐
 IndexedDB outbox ─┴─► POST /api/clip ─► Blob (private) + sha256
                                    ─► transcribe()  [Wispr REST | Sarvam Dictate]
                                    ─► understand()  [Claude, structured output]
                                    ─► validate()    [pure TS, domain pack rules]
                                    ◄─ clarify question  OR  read-back text (rendered by code)
 speaker ◄── TTS audio (Bulbul, fallback speechSynthesis)
 "haan"  ──► POST /api/confirm ─► commit() [Postgres txn, hash chain] ─► projections
 push    ◄── daily cron sweep (reminders, payday, 90-day)
 /c/[token]  contractor page        /s/[id] statement page        /ngo  console
```

The engine is everything from capture to commit plus the projection runner. The domain pack ("wage record") supplies: the event schema, the extraction instructions and examples, validation rules, read-back templates, projections, document pages and data files (state board rules, helplines, minimum-wage table).

### 5.1 Engine stages

**Capture (client).** One big button. Tap to start and tap to stop, or hold and release; both work. Recording uses `AudioContext({sampleRate: 16000})` with an AudioWorklet that writes 16-bit mono PCM, wrapped as WAV. A hard stop comes at 28 s, because Sarvam rejects clips over 30 s. While recording the screen shows a pulsing ring, a live level meter and a countdown from 28. On stop, the client generates `clipId` (`crypto.randomUUID()`), records `recordedAt` (device clock), computes SHA-256 with SubtleCrypto, and writes `{clipId, wav, recordedAt, location?}` to the IndexedDB outbox before any network call. Mic tracks are stopped before any playback, because an open mic puts Android Chrome into call mode and the read-back comes out at call volume. Location is captured only if the worker turned it on in settings.

**Transcribe (server).** `transcribe(wav, ctx)` picks a provider from `STT_PROVIDER`.
- Wispr Flow REST (if a key arrives): base64 WAV, `language: ["hi","en"]`, `context.dictionary_context` = the worker's employer and site names, `context.conversation` = the app's last question and the worker's last two utterances. It returns edited text only.
- Sarvam Dictate (`POST /v2/dictate`): `hi-IN`, `codemix`, a pinned model snapshot, `vocabulary` = employer and site names. It returns both the raw `transcript` and the cleaned `text`.
- Automatic fallback to the other provider on 401, 5xx or a 6 s timeout. Store provider, model, request id, raw transcript and cleaned text.
- Neither provider returns a confidence score, so "please repeat" decisions come from extraction and validation, never from speech-to-text. In `codemix` mode spoken numbers already arrive as digits; the WAV is the only verbatim record of amounts.

**Understand (server).** One call to `claude-opus-5-5` through `@anthropic-ai/sdk` `messages.parse` with `output_config: { format: zodOutputFormat(Interpretation), effort: "low" }`, server-side `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`). The system prompt (schema notes, rules, 30 worked examples in Hinglish) is stable and cached. The user message carries a context block and the transcript:

```
context: { today: "2026-11-28", weekday: "Shanivaar", tz: "Asia/Kolkata",
           worker: { trade: "mason", state: "DL" },
           employers: [{ id, names: ["Sharma ji","thekedar","Dwarka wale"], sites: [...], usualRate: 70000 }],
           pending: { question: "Kis thekedar ke yahan?", expects: "employer" } | null,
           recent: [last 5 confirmed events, one line each] }
transcript: { raw, cleaned }
```

The output schema (zod, written as `z.union` of event types, since `oneOf` support is unverified):

```
Interpretation = {
  intent: "log" | "query" | "correct" | "void" | "send_hisaab" | "help" | "unclear",
  events: Event[],                 // for "log"
  query?:  { kind: "balance"|"earnings"|"days"|"last_payment"|"bocw_days", employerRef?, period? },
  correction?: { target: "last"|"date"|"employer", targetValue?, field, newValue },
  missing: string[]                // fields the speaker didn't give
}
Event = WorkDay | RateAgreed | Advance | Payment | Deduction | Leave | NoWork | Remit | Lend | Borrow
every field = { value, span }      // span = exact words it came from
WorkDay = { employerRef, date | dateRange, dayType: "full"|"half"|"hours", hours?, siteRef?, overtimeHours? }
employerRef = { id } | { newName }
amounts are integers in paise; dates are ISO; relative words are resolved against `today`
```

The prompt tells the model to copy, never compute: no totals, no balances. If the call refuses or the parse comes back null, the result is treated as `unclear`.

**Validate (server, pure function).** `validate(interpretation, ledgerState, today)` returns `ok(events) | ask(question) | reject(reason)`.
- Dates: resolve in IST. A future date for a work day is rejected ("aage ki tareekh?"). An entry for a date more than 2 days back is allowed but carries a visible label, "baad mein darj, N din baad", so late entries never pass as same-day ones.
- Amounts: daily rate between ₹100 and ₹5,000. If a value is ten times the employer's usual rate, ask "saat sau ya saat hazaar?". A rate more than 30% off the usual gets read back with emphasis instead of a question.
- Employer resolution: exact alias match, then normalised match (lowercase, strip "ji", "sahab", "bhai", "seth", transliterate Devanagari to Latin with a fixed map), then Jaro-Winkler at 0.9 or above. Below that, ask: "Naye thekedar hain, Gupta ji?" A new employer is created only on "haan".
- Duplicates: a work day for the same employer and date already exists, so ask "Pehle se darj hai. Badalna hai ya alag kaam tha?".
- Hours: between 0 and 16. "9 se 6" becomes 9 hours and a full day; under 5 hours is a half day unless the worker said otherwise.
- At most two clarifying rounds. After that the entry becomes an "adhoori entry" (incomplete draft) shown on the home screen with a yellow dot, never in the ledger.

**Clarify.** One spoken question with big answer chips on screen (known employers as initials or photos, "Poora din / Aadha din", "Haan / Nahi"). The worker's spoken answer runs through the same pipeline with `pending` set, so short answers like "do din" or "Gupta ji" resolve correctly.

**Read back.** Code renders the sentence from validated events using templates in the domain pack, in Devanagari. Numbers become Hindi words with Indian grouping (`toHindiWords(420000) → "चार हज़ार दो सौ"` for paise→rupees), dates become "आज", "कल", "परसों" or "24 नवंबर". Example: "आज, शर्मा जी, द्वारका वाली साइट, पूरा दिन, सात सौ रुपये रोज़। एडवांस पाँच सौ। सही है?" The LLM never writes this sentence, so what the worker confirms is exactly what the ledger stores. TTS is Sarvam Bulbul v4 Flash (`hi-IN`, preprocessing on), cached by text hash; `speechSynthesis` with `hi-IN` is the fallback; the text is always on screen too.

**Confirm.** A short answer clip (under 3 s) takes a fast path: speech-to-text, then a code lexicon. Yes: haan, ha, ji, sahi, theek, bilkul, kar do. No: nahi, na, galat, ruko. No LLM is involved. The tick and cross buttons do the same. No answer in 20 s leaves the entry as a draft. "Nahi" asks "Kya galat hai?" and the answer runs as a `correct` intent against the draft.

**Commit (server).** One Postgres transaction per confirmation: `pg_advisory_xact_lock(worker_id)`, read the last `seq` and hash, build canonical JSON (sorted keys) of `{workerId, seq, kind, payload, clipSha256, recordedAt, receivedAt, confirmedAt, lateBy, prevHash}`, hash it with SHA-256, store the exact canonical string next to the hash, and insert. The card shows the first 8 characters of the hash as a receipt code. Corrections and voids are new events that reference the old `seq`; nothing is updated in place. Backstops: `UNIQUE(worker_id, seq)`, `UNIQUE(clip_id, event_index)`, `UNIQUE(client_clip_id)` on clips.

**Project.** Pure functions over the event list, rebuilt per request (a worker has a few hundred events, so no materialised views are needed yet):
- `balance(employer)` = Σ(work days × rate in effect that day, half day = 0.5, plus overtime at the stated rate) + agreed extras − advances − payments − deductions.
- `earnings(period)`, `days(period)`, `lastPayment(employer)`, `paymentDelay(employer)` (average days from period end to payment).
- `bocwDays(asOf)` = distinct dates in the 365 days before `asOf` with a work day at a construction employer. Half days count as days and are listed separately in the statement (my call, flagged in the document for the worker to check with the board).

**Speak and nudge.** One Vercel Cron job a day (13:00 UTC, which lands between 18:30 and 19:29 IST on Hobby) sweeps Postgres and sends Web Push for: no entry today, payday tomorrow with the amount due, BOCW milestones (30, 60, 75, 90 days), contractor replies. A `nudges_sent(worker_id, kind, date)` unique row keeps it idempotent. A guarded "send nudges now" route triggers the same handler for the demo.

### 5.2 Data model (Postgres, Drizzle)

| Table | Key columns |
|---|---|
| `workers` | id, display_name, language, trade, state_code, location_opt_in, created_at |
| `consents` | worker_id, purpose (record, location, share_contractor, share_ngo), notice_version_hash, granted_at, withdrawn_at, clip_id (spoken consent) |
| `employers` | id, worker_id, name, aliases[], phone, principal_owner, kind (construction, domestic, other), usual_rate_paise |
| `sites` | id, employer_id, label, address, pin, worker_count_band (under 10 / 10+), own_house (bool) |
| `clips` | id, client_clip_id (unique), worker_id, blob_path, sha256, duration_ms, recorded_at, received_at, provider, model, request_id, raw_transcript, cleaned_text, interpretation_json |
| `events` | worker_id, seq, clip_id, event_index, kind, payload_json, recorded_at, received_at, confirmed_at, late_by_days, prev_hash, hash, canonical, refs_seq |
| `contractor_links` | token (128-bit), worker_id, employer_id, snapshot_json, snapshot_hash, expires_at, responded_at, verdict, disputed_dates[], reply_clip_path |
| `cases` | id, worker_id, employer_id, amount_paise, status (new, contacted, negotiating, settled, escalated, closed), recovered_paise, assigned_to, created_at |
| `case_notes` | case_id, author, text, created_at |
| `push_subscriptions`, `nudges_sent` | as named |

Domain pack data files (versioned JSON in the repo, not scraped): `state-rules.json` (accepted 90-day proofs, form names, portal URL, fees, helpline per state), `helplines.json`, `min-wages.json` (rate, skill category, area, order number, effective date, staleness flag; empty for the demo until one rate is verified from an official order).

### 5.3 Latency budget

Target: read-back starts within 5 s (median) and 8 s (90th percentile) of the worker stopping, on 4G.

| Step | Budget |
|---|---|
| Upload a 10 s WAV (about 320 KB) | 0.6 s |
| Speech-to-text | 1.0 s |
| Claude extraction at low effort | 2.5 s |
| Validate and render | 0.05 s |
| TTS first audio | 0.8 s |

To make the wait feel shorter, the transcript text appears on screen as soon as it arrives, and a short "achha" earcon plays while extraction runs. If the spike shows extraction alone above 4 s, the options are a lower effort setting, trimming context, or a faster model, and the model change needs the user's yes.

### 5.4 Memory

Three layers, all derived from the ledger, so memory is never a second source of truth.

| Layer | Holds | Stored in | Lifetime | Used for |
|---|---|---|---|---|
| Turn (short-term) | The open question, the draft entry waiting for "haan", the last 3 turns (transcript and read-back) | `sessions` row keyed by worker, mirrored in IndexedDB | Until commit, or 10 minutes idle | Wispr `context.conversation`; the LLM prompt; pointing "nahi, 700", "haan" and "aur 200 advance bhi" at the right draft |
| Worker profile (long-term) | Employers and their other names, sites, standing rate per employer, usual hours and days, co-worker and jodi names, payday pattern, language, personal name and number-word fixes learned from past corrections | `worker_profile`, a projection rebuilt from confirmed events; every fact keeps its source event id | Until the worker archives it or deletes the account | Wispr `dictionary_context`; the LLM prompt (a few hundred tokens); defaults for "kal jaisa" and "roz ki tarah"; per-worker sanity ranges in validate |
| Population (aggregate) | Common aliases, number words, rates by trade and district | Ring 6 tables, consented, at least 5 workers per cell | Rolling | Defaults for new workers; the going-rate answer |

Rules:
- Only confirmed events write to memory. An unconfirmed LLM guess never becomes a fact.
- Anything filled from memory is read back with where it came from: "700, pichhli baar jaisa. Sahi?" Money is never filled silently.
- "Kal jaisa hi" copies yesterday's confirmed work_day for the same employer with today's date, then goes through the normal read-back.
- A stated value beats memory, and the read-back says so: "Rate 800, pehle 700 tha. Naya rate?"
- "Sharma ji ka kaam khatam" archives an employer. Deleting the account deletes the profile and session rows.
- The profile is small enough to send whole, so there is no vector store. ponytail: add retrieval only if a profile outgrows the prompt budget.

### 5.5 Channels

The engine's contract is `(workerId, channel, audio | text | image, recordedAt) -> events + readBackText`. Channels only capture and render; the pipeline, memory and ledger are shared.

| Channel | Capture | Read-back | Confirm | Tag |
|---|---|---|---|---|
| PWA | Mic, 16 kHz WAV | TTS audio and a card | Voice "haan" or tick | Demo |
| WhatsApp share-out | None | Weekly hisaab text sent to the worker's own chat through a `wa.me` link or Web Share, no API | None | Demo / If time |
| WhatsApp voice notes | Inbound voice note (OGG/Opus), transcoded to 16 kHz | Voice note reply plus text | Reply "haan" or a button | Twilio sandbox: If time. WhatsApp Business Cloud API: Roadmap (needs Meta business verification; template messages are billed) |
| Missed-call IVR | Worker gives a missed call, gets a call back, speaks after the beep | Spoken prompt | "Haan" or press 1 | Roadmap, through an Indian telephony provider, for feature phones |
| SMS | None | Read-back or weekly summary | Reply 1 or 2 | Roadmap |
| Assisted | NGO staff log for a worker from the console | Same | Worker confirms by voice on the staff phone | Roadmap; events carry `assisted_by` |

Identity across channels is the phone number: OTP in the PWA, implied by WhatsApp and telephony. Every event stores `channel`. The idempotency key is the client clip id (PWA), the message id (WhatsApp) or the call id (IVR).

### 5.6 Cost per entry

Prices checked on 25 Nov 2026. Per million tokens: Claude Opus 5.5 $4 in and $20 out (cache reads $0.20); Claude Sonnet 5.5 $2 and $10 (cache reads $0.10); Claude Haiku 5.5 $0.10 and $0.50. A cache write costs about 1.25 times normal input; a cache read is 0.05 times on Opus 5.5 and Sonnet 5.5 ($0.20 and $0.10); the shortest prefix these models will cache is 512 tokens. The Batch API halves prices. ElevenLabs speech: Flash v2.5 and v4 Turbo $0.04 per 1,000 characters, v4 and Multilingual v2 $0.08. Sarvam, pay as you go: speech-to-text Rs 0.49 a minute billed per second, Bulbul v4 Flash speech Rs 2 per 1,000 characters. Wispr's API price is not published; ask when requesting the key.

Estimate for one typical entry with a warm cache, to be replaced by measured `usage` numbers in the spike. Section 17 corrects this: at low traffic the cache is usually cold. Assumptions: a 10-second clip, a 2,000-token static prompt read from cache, 400 uncached tokens (profile, session, transcript), 500 output tokens including thinking at low effort, a 60-character read-back. It covers model and speech API calls only; hosting (Vercel, Neon, Blob) is separate.

| Step | Option | Per entry |
|---|---|---|
| Extraction | Opus 5.5, effort low | about $0.012 |
| Extraction | Sonnet 5.5 | about $0.006 |
| Extraction | Haiku 5.5 | about $0.0003 |
| Read-back voice | ElevenLabs Flash v2.5 | about $0.0024 |
| Read-back voice | Sarvam Bulbul v4 Flash | about Rs 0.12 |
| Read-back voice | Cached audio or the phone's own voice | 0 |
| Speech-to-text | Sarvam | about Rs 0.08 |
| Speech-to-text | Wispr | unknown |

Output tokens are most of the extraction cost, so the schema stays terse (no explanations, short spans) and `max_tokens` stays small.

Levers, free ones first:
1. Code before model. "Haan", "nahi", "kal jaisa", balance and total questions, and number-only corrections ("nahi, 700") are resolved by code against the session and the ledger and never reach the LLM. Measure that share in the spike.
2. Prompt caching. The static system prompt, schema and examples come first with a cache breakpoint (over 512 tokens); the worker profile follows with a second breakpoint, so a correction turn in the same session reuses it. Check that `cache_read_input_tokens` is not zero.
3. Effort low, small `max_tokens`, terse output.
4. Model choice by measurement. Build a 50-transcript eval of real Hinglish entries with known events and exact money fields. Run Opus 5.5 at low effort and Haiku 5.5. If Haiku matches on routine entries, send those to Haiku and escalate to Opus only when validation fails or a field is missing, counting retries in cost per completed entry. Caches are per model, so a cascade loses some cache reuse. The owner decides once the numbers exist.
5. Read-back voice. Cache audio per sentence text in Blob so a repeated sentence costs nothing. Use Flash-tier voices, never the $0.08 tier. Use the phone's voice for routine read-backs if the phone test says its Hindi is acceptable. Sarvam Bulbul v4 Flash is the cheaper option at scale and is built for Indian names and numbers.
6. Speech-to-text. Trim leading and trailing silence on the phone before upload, since billing is per second, and keep the 28-second cap.
7. Batch API at half price for anything nobody is waiting on: Ring 6 relabelling, training-set checks, analytics.
8. At scale, the distilled small model (Ring 6) takes routine entries.

Guards. Every call logs input, cached and output tokens, characters and audio seconds to `pipeline_log`, and Insights shows cost per confirmed entry and per active worker. A per-device rate limit on the entry endpoint lives in the Vercel firewall, where blocked requests are not billed, with a daily per-worker cap in code as the second line. The hackathon API key gets a spend limit.

Rough scale, an estimate: at 35 model calls per worker a month, Opus-only extraction with ElevenLabs read-backs is about $0.5 per worker a month. Code first, Haiku where the eval allows, and cached or on-phone voice comes to roughly a tenth of that. At a crore workers the gap is millions of dollars a month, which is why the cost line ships on the Insights screen in the demo.

## 6. The six rings

Tags: **Demo** (in the 3-minute recording), **If time** (built after the demo path works), **Roadmap** (pitch only).

### Ring 1: Everyday (ten seconds a day)

| Feature | Tag | Detail |
|---|---|---|
| Log a day | Demo | "Aaj Sharma ji ke yahan poora din." Full, half or hours; overtime ("2 ghante extra"); date ranges ("Somvar se Budhvar Sharma ji"); several employers in one breath. |
| Log money | Demo | Advance, payment (cash or UPI), deductions ("khane ke 50 kaate"). |
| Ask by voice | Demo | Balance per employer, total owed, this week's or month's earnings, days worked, last payment date. Spoken answer plus one big number. "Kaise bana?" reads the breakdown. |
| Correct by voice | Demo | During read-back: "nahi, 600 nahi 700". Later: "kal ka galat tha, Gupta ji ke yahan tha" creates a correction event. "Pichhla hata do" voids with a reason. |
| Rate memory | Demo | "700 roz tay hai" sets the employer's rate from that date. Later days default to it. |
| No-work days | If time | "Aaj kaam nahi mila" is recorded too; idle days matter for migrants and for showing patterns. |
| Evening reminder and payday reminder | If time | Web Push once each evening from the daily cron (Vercel Pro allows per-minute schedules, so per-worker times work); "Kal Shanivaar hai, Sharma ji se ₹4,200 lene hain." Pay cycle learned from history or stated ("har Shanivaar dete hain"). |
| Weekly hisaab card | If time | Every Sunday, a card per employer, shareable on WhatsApp. |
| UPI screenshot to payment | First If time (see §16.5) | The PWA registers as a Web Share Target. Sharing a UPI screenshot to Daymark sends it to Claude vision, which reads amount, payer, date and UTR; the read-back asks "Sharma ji se 3,000 mile, 26 Nov. Sahi?" and the screenshot is stored with the event. |
| Money sent home, money lent | Roadmap | "Ghar 5,000 bheje", "Raju ko 500 diye". Personal ledger lines, kept separate from employer balances. |
| Shared-phone profiles | Roadmap | Several workers on one phone, picked by photo. |

### Ring 2: Smart (catches problems before they cost money)

| Feature | Tag | Detail |
|---|---|---|
| Settlement check | Demo | A payment said with "hisaab poora" or "full" while the ledger still shows money owed: "Aapke record mein ₹1,200 aur baaki hain", then the days are listed. Offers to send the hisaab to the contractor. |
| Understands real speech | Demo | sawa, dedh, dhai, paune, sau, hazaar; kal, parson, narson, pichhle Somvar; "wahi purani site". Covered by the extraction examples and validation. |
| Remembers people | Demo | One employer, many names; asks once when unsure. |
| Plausibility guard | Demo | The "saat sau ya saat hazaar?" check, duplicate-day check, future-date check. |
| Balance age and late-payment pattern | If time | "₹4,200, 23 din se baaki." "Sharma ji ne pichhli teen baar 2 hafte der se diya." |
| Big-balance nudge | If time | When an employer owes more than two weeks of wages, suggest sending the hisaab for confirmation. |
| Minimum-wage comparison | Roadmap until verified | Shown as a comparison with the order number and date, never a demand. The worker picks skill category and area; the app never guesses them. |

### Ring 3: A record you can show

| Feature | Tag | Detail |
|---|---|---|
| Sealed entries | Demo | Hash chain, server time, receipt code, original clip. Tap any line to hear yourself say it that day. Late entries show their delay. |
| Contractor confirmation | If time (see §16.2) | See flow 7.2. The contractor answers on a public page with no install, by tapping or by voice. His answer is sealed into the worker's chain. A "Nahi" with disputed dates produces a side-by-side view so the dispute shrinks to specific days. |
| Verify page | If time | Every printed page carries a QR code to `/v/[hash]`, which checks the chain and shows whether the entries are intact. |
| Evidence export | If time | ZIP of the statement, the clips, a hash manifest, and Part A of the BSA 2023 s.63 certificate prefilled for the worker to check and sign. The page says plainly that Part B needs an expert and the app can't sign it. |
| Co-worker backing | Roadmap | With consent, workers at the same site on the same days back each other's entries; the statement shows "3 saathiyon ne bhi in dinon ko darj kiya". Only counts are shown unless each worker agrees to show names. This is also how the app spreads. |
| Daily anchoring | Roadmap | Publish a daily root of all chains to an external timestamping service so even the server operator can't rewrite history. |

### Ring 4: Rights and welfare

| Feature | Tag | Detail |
|---|---|---|
| 90-day tracker | Demo | Progress ring on the home screen; milestone nudges; counts construction days in the last 365 days. |
| Work statement for the board | Demo | See flow 7.3. Delhi format for the demo: statement grouped by employer and site plus a draft self-certificate, with "what to bring" and the Delhi helpline 155214. Flags sites that may not count (own-house jobs, fewer than ten workers) under CoSS s.2(6). |
| Per-employer certificate sheet | If time | For states that want a third-party certificate (Maharashtra, Karnataka; Rajasthan per one secondary source, unverified): one sheet per employer for the contractor, union, Gram Sevak or panchayat to sign. |
| Wage-claim pack | If time | Agreed rate × days − payments − advances, timeline, contractor confirmations, clip index. Cites Code on Wages s.17, s.45 (three years) and s.59 for construction; no claim-route promises for domestic work. Asks one question to route central sphere (railways, mines, ports, central PSU) to SAMADHAN, everything else to the district labour office. Lists NALSA 15100, India Labourline 1800-833-9020 and the state helpline. |
| Scheme hints | If time | e-Shram (16+, not EPFO or ESIC, not a taxpayer), PM-SYM (18 to 40, up to ₹15,000 a month), building workers' board (18 to 60, 90 days). Ends with "confirm at CSC, the board, or 14434". |
| Income statement | Roadmap | Monthly earnings for a room rental or school admission, sealed and verifiable. |

### Ring 5: Organisations

| Feature | Tag | Detail |
|---|---|---|
| Share with helpline | Demo | "Helpline ko bhejo" (voice or button) asks for consent in Hindi, then creates a case. |
| NGO console: case inbox and case page | Demo | Cases arrive pre-filled: worker, employer, amount, timeline, contractor responses, clip count, days on record. A status pipeline (new, contacted, negotiating, settled, escalated, closed) and the amount recovered. Notes are a plain text area that counsellors fill by dictating with Wispr Flow on their laptop. |
| Call script and notice draft | If time | Claude drafts a call script and a notice letter to the contractor in Hindi and English for a counsellor to review and send. |
| Registration-drive mode | Roadmap | Scan statement QR codes at a camp and export a verified list. |
| Hotspot view | Roadmap | Anonymised totals of unpaid wages by area (at least 5 workers per cell) for labour departments. |
| Impact numbers | If time | Rupees recovered, workers with 90 days, days recorded. |

### Ring 6: Insights and training engine (the bigger idea inside)

Every "haan" turns a clip into a checked example: audio in the worker's own accent, the transcript, and structured events the worker approved. With separate consent, those examples feed two products.

| Feature | Tag | Detail |
|---|---|---|
| Pipeline log | Demo | Every step of every entry is a row in `pipeline_log(clip_id, step, provider, model, ms, payload_json, created_at)`: transcript, extraction, read-back text, the worker's answer, corrections. |
| Quality screen | Demo (one screen) | Edit rate by dialect and provider, share of entries needing a question, latency p50 and p90. It is also how Wispr is compared with the fallback. Seeded rows are labelled as seeded. |
| Labelled set export | If time | Entries with training consent become JSONL rows of audio path, transcript, events and self-reported dialect. Corrections are kept as error examples. |
| Small model for routine entries | Roadmap | Distil the extraction into a small model trained on the confirmed set. Routine entries ("Sharma ji, poora din") go to it and messy ones stay on the large model. This is the cost answer at crore scale. |
| Public speech data | Roadmap | With consent, share confirmed clips (money, dates, names, work-site noise, dialect-accented Hindi) with public datasets such as Bhashini's. |
| Work index | If time (seeded) / Roadmap (live) | Daily rates by trade and district, days from work to payment, unpaid amounts by area, from consented entries only, with at least 5 workers per cell. |
| Going rate for workers | Roadmap | "Is ilaake mein mistri ka rate 800 se 900 chal raha hai", spoken before a worker agrees a rate. Also shows which skills pay more. |
| Employer payment record | Held back | A contractor payment-reliability signal would help workers but carries defamation risk. Needs legal review before any design. |

Governance: three consents (record, statistics, voice training) logged separately in `consents`. Withdrawal removes clips from future training sets. Only aggregates leave the system; no individual rows go to employers or buyers, or to police without a court order. Dialect is self-reported at onboarding, never inferred.

## 7. Key flows

### 7.1 First run (about 60 seconds, voice-led)
1. Language picker with spoken samples (Hindi preselected).
2. "Aapki umar 18 saal se zyada hai?" A "nahi" stops here.
3. The consent notice plays in Hindi and shows itemised: what is recorded (your voice, your entries), what is optional (location), who sees it (only you, unless you send it), how to delete. "Haan" is recorded as a consent clip with the notice version hash.
4. "Aapka naam boliye." "Aap kya kaam karte hain?" (mason, helper, painter, domestic work...). "Kis shehar mein?"
5. "Abhi kis thekedar ke saath kaam kar rahe hain?" creates the first employer. Their phone number can be added later.
6. A practice entry with a coach mark, then a push-permission ask after the first successful entry, not before.

### 7.2 Contractor confirmation
1. The worker says "Sharma ji ko hisaab bhejo" or taps the button on the employer page.
2. The app freezes a snapshot (period, day list, amounts, balance), hashes it, and creates a token valid for 7 days, single use.
3. It opens WhatsApp through a `wa.me` link (to the contractor's number if known) with a Hindi message: "Namaste Sharma ji, Ramesh ka 18 se 24 Nov ka hisaab: 6 din, ₹4,200 baaki. Dekh kar 'Haan' ya 'Nahi' dabaiye: <link>".
4. The contractor page (server-rendered, Hindi with an English toggle) shows the days and amounts with two big buttons. "Nahi" lets him tap the days he disputes and optionally record a voice note.
5. The response becomes a `contractor_response` event in the worker's chain. The worker gets a push: "Sharma ji ne hisaab maan liya" or "Sharma ji ne 11 Nov par farak bataya", and the employer page shows both versions side by side.
6. Silence is recorded too: an expired link shows as "bheja, jawab nahi aaya".

### 7.3 Ninety-day statement (Delhi pack)
1. At 75 days the app starts collecting what the statement needs, one question at a time on later days: the employer's phone, who owns the building, the site address and PIN, roughly how many people work at the site.
2. At 90 days: "Aapke 90 din pure ho gaye. Welfare board ke liye kaagaz bana doon?"
3. The statement page `/s/[id]`: worker details, a table grouped by employer (employer, phone, owner, site address with PIN, trade, from and to dates, day count, daily wage), contractor confirmations, flags for doubtful sites, and the line "Yeh aapka apna rakha hua hisaab hai. Ise board ko dikha sakte hain. Yeh sarkari certificate ya kanooni saboot nahi hai."
4. A draft self-certificate in the shape of the Delhi board's proforma, marked as a draft to copy onto the current official form.
5. "What to bring" checklist and fees (Delhi: ₹25 first year, ₹20 a year to renew) from `state-rules.json`.
6. The demo shares a link to the page; printing to PDF from Android is a spike item.

### 7.4 Helpline case
1. "Helpline ko bhejo" asks consent for this one share.
2. A case appears in the NGO console with the timeline and amounts.
3. The counsellor calls, updates status and dictates notes. The worker sees status changes as pushes.

## 8. Edge cases and error states

| Situation | Behaviour |
|---|---|
| Mic permission denied | Picture guide for Chrome's site settings, spoken in Hindi. |
| Clip empty or too quiet | "Theek se sunai nahi diya, ek baar aur boliye." |
| Clip hits 28 s | Stops, processes what was said, and says "Baaki agli baar boliye." |
| Offline | Clip saved to the outbox: "Aawaz save ho gayi, network aate hi hisaab ban jayega." Pending badge on home. The read-back plays when the clip syncs. |
| Speech provider fails | Switch provider; if both fail, keep the clip queued and retry with backoff. |
| LLM refusal or null parse | Treat as unclear and ask the worker to say it again in a simpler way. |
| Unrelated speech | Help prompt with two example sentences. |
| Two clips for the same day | Duplicate check asks whether to replace or add. |
| Duplicate upload after reconnect | Rejected by `UNIQUE(client_clip_id)`; the client deletes it from the outbox. |
| Device clock wrong | Server time is what goes in the chain; a large gap between device and server time is stored and shown. |
| Contractor link expired or used | Clear message on the page; the worker can send a fresh one. |
| Worker wants everything deleted | Voice or settings: deletes clips and events and keeps only a tombstone with the deletion time. Consent withdrawal is logged. |
| Worker under 18 | Onboarding stops with a referral to a helpline. |

## 9. Privacy, consent and wording

- Built to the DPDP Act and Rules now, although notice duties start on 13 May 2027: notice in the worker's language with audio, itemised purposes, consent logged with the notice version hash, consent asked again at every share, one-tap withdrawal and deletion.
- Location is off by default. No voiceprint login. No Aadhaar or bank account numbers stored.
- Clips sit in private Blob storage and are served only through an authorised route.
- Wording rules for every output: say "record", "statement", "may be eligible", "check with". Never say "proof", "certificate", "legal", "guaranteed", "entitled". Documents cite the labour Codes (Code on Wages 2019; Code on Social Security 2020 s.106 "(earlier: BOCW Act 1996, s.12)") and add "Work before 21 Nov 2025: earlier law applied; ask legal aid" where relevant.
- Auth for the hackathon: one demo worker, identified by a random device ID kept on the phone. Real login (phone-number OTP) is Roadmap.

## 10. How it scales

- **Languages.** Screen strings, read-back templates and number-word functions live in locale files. Hindi first, then Bhojpuri-accented Hindi vocabulary, Bengali, Odia, Marathi, Tamil, Telugu, Kannada. Extraction is language-neutral because the output is a schema.
- **Trades.** A work profile is a small config: pay unit (day, hour, month, piece), what counts towards the 90 days, typical vocabulary for the speech provider, document set. Construction and domestic work first; brick kilns (per thousand bricks), farm work and home-based piece work next.
- **Channels.** The engine takes audio in and returns text and audio out, so WhatsApp voice notes and a missed-call phone line for basic phones are adapters on the same pipeline.
- **Who pays.** Free for workers. NGOs, helplines and unions pay per seat for the console. Welfare boards fund registration drives.
- **Running cost.** Speech is about ₹0.25 for a 30 s clip. The extraction cost per clip is not known yet and gets measured in the phone spike; prompt caching on the stable system prompt cuts its input cost.
- **Data growth.** Events are small and append-only; partition by month once the table passes tens of millions of rows.

## 11. Stack

| Layer | Pick |
|---|---|
| App | Next.js 16.4 (App Router, Node runtime), React 19.3, hand-written service worker, `app/manifest.ts`, Web Push via `web-push` 4.0 |
| Offline outbox | `idb-keyval` 6.3 |
| Speech-to-text | `transcribe()` adapter: Wispr Flow REST if a key arrives, else Sarvam Dictate through a plain `fetch` (the SDK examples use pre-release versions) |
| Extraction | `@anthropic-ai/sdk` 1.13, `messages.parse` + `zodOutputFormat`, `claude-opus-5-5`, effort low, server-side fallbacks; `zod` 4.6 |
| TTS | `speak()` adapter: ElevenLabs low-latency model (proposed), cached by sentence text; `speechSynthesis` fallback; Sarvam Bulbul as the cheaper option at scale |
| Database | Neon Postgres, `drizzle-orm` 0.45.4 on `pg` 8.23 Pool with `attachDatabasePool` from `@vercel/functions` 3.11 |
| Audio storage | `@vercel/blob` 2.9, private |
| Scheduling | One Vercel Cron job plus a guarded manual trigger |
| Documents | Server-rendered print pages, Noto Sans Devanagari via `next/font/google`; Puppeteer only if a real PDF file is ever needed |
| Hosting | Vercel; deploy once per day of the build |
| Skipped | eve, AI SDK and AI Gateway, Workflow, Queues, Schedules (beta), BotID, WhatsApp Cloud API (roadmap) |

## 12. Quality

- **Golden set.** 60 Hinglish utterances covering all event types, number words, relative dates, aliases, self-corrections and noise, each with the expected events. A script runs them through `understand()` + `validate()` and reports field-level accuracy. It runs on every prompt change.
- **Edit rate.** The share of entries the worker corrected after read-back, tracked per provider and accent. This mirrors Wispr's own "zero edit rate" goal and goes in the README.
- **Unit tests.** Projections (balances with rate changes, half days, corrections and voids), `toHindiWords`, date resolution, employer matching, hash chain verification, idempotent commit.
- **Phone spike before 27 Nov (throwaway).** Does Android honour the 16 kHz AudioContext; read-back volume after stopping the mic; echo cancellation on or off in noise; print to PDF from the installed PWA; end-to-end latency against section 5.3.

## 13. Demo cut line and recording

The smallest loop that fills a recording on its own: log by voice with a self-correction, read-back, "haan", sealed entry, ask a balance. Everything else adds in this order: settlement check → contractor confirmation → 90-day statement → helpline case and NGO console → reminders (manual trigger) → UPI screenshot → wage-claim pack → verify page.

Demo data: a seed script creates the demo worker with about three months of history across two employers in Delhi, so the 90-day ring is near the line. The README says the history is seeded.

Three-minute script:
1. 0:00 The problem in one line: Ramesh counts 24 days, the contractor counts 21.
2. 0:15 One spoken entry with "600, nahi 700", read-back, "haan", the seal.
3. 0:45 "Sharma ji pe kitna baaki?" and the spoken answer.
4. 1:00 "Sharma ji ne 3,000 diye, bole hisaab poora" and the ₹1,200 gap with days.
5. 1:20 Send the hisaab; the contractor page on a second screen; he taps Nahi on 11 Nov; the side-by-side view on the phone.
6. 1:55 The 90-day ring crosses the line; the statement page and the draft self-certificate.
7. 2:20 "Helpline ko bhejo"; the case lands in the NGO console; the counsellor dictates a note with Wispr Flow.
8. 2:45 Scale in one screen: trades, languages, channels. "Built by voice with Wispr Flow."

## 14. How Wispr Flow is used

- Building: specs, prompts to Claude Code, commit messages and the README are dictated through Flow. Keep a short log and Flow's usage screenshot for the submission note.
- In the product: Wispr's Voice Interface API does the speech-to-text for every worker entry, with `dictionary_context` for employer and site names and `conversation` for the pending question. Its auto-edits resolve spoken self-corrections such as "600, nahi 700". Client-side access tokens let the phone call Wispr directly. A fallback provider sits behind the same `transcribe()` function and is named in the README. The NGO console's note fields are plain text areas that work cleanly with Flow dictation.

## 15. Decided here, and left to the builder

Decided in this document (my calls unless the user said otherwise): everything in sections 5 to 13, including half days counting towards the 90 days, the 2-day threshold for late-entry labels, the 0.9 Jaro-Winkler cut-off, the 28 s clip cap, the 5 s latency target and the Delhi demo setting.

Left to the builder: visual design and component library, file layout, test runner, the exact wording of strings beyond the ones quoted here, and the extraction examples beyond the categories listed in section 12.

Open, needs the user: Wispr Flow sign-in and Round 1 unlock status; languages the user speaks fluently for the demo voice; Vercel plan (Hobby or Pro); a yes to the throwaway phone spike; permission to use a faster model if the spike misses the latency budget; whether pre-27 Nov code is allowed (Discord).

## 16. Stress test (25 Nov) and what changed

Three independent reviewers (a hackathon judge, a labour-rights field worker, a product and engineering strategist) and a builder check attacked this design. Where this section conflicts with earlier sections, this section wins.

1. **Round 2 brief may not fit.** Fatal, with no good answer. Rule (pending the user's OK): by noon on 27 Nov, if the brief is not about keeping a record by voice, keep the engine and build for the brief instead of stretching Daymark. No pack interface gets built in advance.
2. **Contractor confirmation** leaves the hero flow and the demo. A contractor who shaves days won't tap "Haan", and asking mid-job marks the worker as trouble. The weekly hisaab goes to the worker's own WhatsApp. Forwarding it to the contractor is optional, and replies are recorded as "sent to", never "confirmed by". A helpline can send it after the worker has left. Tag: If time.
3. **Habit.** Build around the weekly payday. `work_day` gains `people[]` and date ranges, so a week and two people fit in one sentence, and each person gets a separate record. No late label up to 7 days. Routine days get a short read-back of only what differs from usual.
4. **Reflexive "haan".** A bare "ha" or "na" in heavy noise counts as unclear. Earphone and silent modes keep read-backs private.
5. **Evidence.** UPI screenshot to payment is the first If time feature. Employer phone, building owner and a site photo are collected in week one, not at day 75. The statement prints entry cadence and account age. Seeded events carry `seeded: true` in the chain. A daily root hash is committed to the public repo as cheap anchoring.
6. **Settlement check** asks "Koi payment darj karna bhool gaye?" before stating a gap.
7. **Domestic work** is an exceptions-only profile (leave, advances, salary dates) with no employer link. The demo stays on construction.
8. **Welfare board wording.** Bihar accepts a self-declaration. Delhi accepts a self-certificate only when no employer or authorised-union certificate is available. Elsewhere the statement is what an employer or union certifies from. Precedent: MoLE's Model Welfare Schemes (2018) suggest an employment diary to raise confidence in self-certification (cited in Indus Action's BoCW whitepaper, Feb 2026). Aajeevika Bureau and Disha Foundation already issue paper attendance diaries.
9. **Scheme hints** check recorded income. Rs 700 a day for 26 days is Rs 18,200 a month, above PM-SYM's Rs 15,000 limit.
10. **Privacy.** The consent notice names every service that hears the audio or text (Wispr, the fallback speech provider, Anthropic, the TTS provider, Vercel, Neon). The contractor page carries its own notice. OTP login, a passcode and NGO-assisted recovery come before any pilot, with a retention limit and a police-request policy.
11. **Cost.** Cached TTS by sentence, the phone's voice for routine read-backs, a small model for routine entries (Ring 6), and compressed audio storage with the stored file hashed.
12. **Funding.** Per-seat NGO pricing is a hypothesis, not the scale claim. Paths to test: board-funded registration drives, grants, anonymised reports for labour departments.
13. **Channel.** At scale WhatsApp voice notes are the main channel. The PWA is the first client of the engine.
14. **Wispr.** Primary speech-to-text once the key arrives. The counsellor-dictates-in-Flow beat is cut from the demo. The submission note says plainly how Flow was used to build and which provider ran in the app.
15. **Builder questions, decided.**
    - Rate: a rate said inside a day entry becomes the standing rate from that date (a `RateAgreed` event is emitted) unless the worker says "sirf aaj". Overtime is valued only if a rate was stated; otherwise it is shown as hours.
    - Answering: the mic reopens on its own after a question if phone-test step 4 passes. Tapping always works.
    - Clock: dates resolve against the device's `recordedAt`, and both times are stored. A clip that arrives within 10 minutes of recording but shows a device-to-server clock gap over 10 minutes is flagged.
    - Commitment: Demo means the beats below plus what they need. Everything else is If time, in this order: UPI screenshot, weekly WhatsApp hisaab, offline outbox, reminders, work index (seeded), contractor page, NGO console.

**Demo, replacing the §13 script:**
1. 0:00 The problem in one line.
2. 0:15 One sentence with a week, two people and an advance, including "600, nahi 700"; the read-back; "haan". One turn is left uncut with a visible timer.
3. 1:00 "Sharma ji pe kitna baaki?"
4. 1:25 A payment logged as "hisaab poora"; the forgot-a-payment question; the gap with days.
5. 2:00 The 90-day ring crosses the line; the statement page.
6. 2:30 Ring 6 on one screen: edit rate by dialect and the work index, labelled as seeded. Close on "built by voice with Wispr Flow".

Production: English subtitles burned in, one entry recorded outdoors, no hash codes on screen, and the screen-recorder mic test (phone-test step 5) done first.

**Alternative considered:** voice hazri for the thekedar, with an SMS receipt for each worker. It scores higher on voice-first and feasibility, but the side that shaves days would own the record. Daymark stays; it borrows the one-sentence group entry.

**Accepted risks with no full answer:** the brief may not fit; nothing fully stops invented entries (cadence, screenshots and anchoring make them costly); retention is unproven until a pilot.

## 17. Engineering stress test (25 Nov) and what changed

Full report: `docs/engineering-stress-test.md` (25 findings, cost check, smallest tests, spec contradictions). This section overrides every earlier section, including 16, where they conflict.

**Before demo, adopted:**
1. Confirm guard (E1). The yes/no lexicon matches Devanagari and Latin ("हाँ", "haan ji", "जी नहीं"). The mic opens only after the read-back has finished, plus a short delay, and a transcript that is just the read-back's own "सही है" is ignored.
2. Words, not values (E2). The model returns the spoken words for dates, amounts and hours; code resolves them with one IST helper. The model does no arithmetic. (The old 5.1 example even had the weekday wrong.)
3. Draft binding (E3, E8). A confirm sends `{draftId, readBackHash}`. A repeated upload or confirm returns the existing state instead of an error.
4. Validate again at commit (E4), inside the worker's lock.
5. Frozen rates (E5). Each work day stores the rate in force when it was confirmed; a later rate never reprices confirmed days. Money is integer paise; bigint columns are parsed explicitly.
6. Span check (E6). A span must appear in the transcript and its digits must match the value. If not, the field counts as "from memory" and is read back that way.
7. Spike first (E7). Ten real utterances on Opus 5.5 at low effort and on Haiku 5.5 with thinking off: latency, output tokens, accuracy. `max_tokens` leaves headroom for thinking.
8. Identity and spend (E9). A signed httpOnly cookie per device, a daily call counter per worker, spend caps at every provider, and a Vercel firewall rate limit keyed on the device cookie, not IP alone.
9. People (E10). Every event carries `person`. Balances and the 90-day count use the worker's own events; a spouse's days are a separate person record.
10. Explicit timeouts and `maxRetries` per provider (E11), so a slow call can't bill twice.
11. A provider badge and trace rows on screen in dev mode (E16), so every take shows which provider ran.
12. One test file, `lib/ledger.test.ts` on `node --test`, with the eight checks listed in the report, plus about 10 recorded audio fixtures run through speech-to-text once.

**Spec fixes:**
- Demo voice: ElevenLabs Flash plus `speechSynthesis`, with fixed phrases rendered once as static audio files. Sarvam Bulbul v4 Flash stays the scale option.
- The extraction latency budget is unknown until the spike; Opus 5.5 thinks at every effort level.
- One clarifying question, not two. The late label starts after 7 days. Transcription always goes through the server, never with a token in the browser.
- Memory never fills money silently, so a short read-back still speaks every amount.
- The chain carries the hash of the stored (compressed) file.
- The data model adds `sessions`, `worker_profile`, `pipeline_log`, `channel`, `person`, `draft_id`, `readback_text` and `seeded`.

**Cut for the two-day build:**
- Event types beyond WorkDay, RateAgreed, Advance and Payment (Deduction if cheap).
- Fuzzy name matching: alias equality plus a question.
- A second speech-to-text provider. One adapter, one provider at a time, chosen by the 27 Nov noon rule.
- Population memory, the IndexedDB session mirror, Ring 6 export and distillation.
- The live work index: a seeded static page instead.
- Multi-channel beyond the function signature.
- Anchoring, the verify page and receipt codes.
- Push, cron, the NGO console and contractor links.

**Cost, corrected (model and speech APIs only, Rs 85 to $1):**
- At hackathon and early-pilot volume the cache is usually cold, so one Opus 5.5 entry costs about $0.04 to $0.06; warm, $0.011 to $0.031.
- Per worker a month:
  - about $0.92 on Opus with ElevenLabs
  - about $0.28 with code first, Haiku 5.5 (thinking off) on most calls and Bulbul for dynamic read-backs
  - about $0.05 at the floor: a small model and the phone's own voice
- Levers added:
  - the 1-hour cache TTL while traffic is sparse
  - thinking off on Haiku 5.5 and Sonnet 5.5
  - chip taps and closed-set answers resolved in code
  - fixed phrases as static files
  - drop the second cache breakpoint unless measured reads justify it
- Batch requests can't carry `fallbacks`.
- Peak load at a crore workers is about 700 entries a second in the evening, which needs negotiated limits with every provider.

**Owner decisions, with the default used unless the owner says otherwise:**

| Decision | Default |
|---|---|
| Model and effort | Decided by the spike numbers |
| Demo voice | ElevenLabs Flash |
| Speech-to-text | Wispr if the key arrives by noon on 27 Nov, otherwise Sarvam behind the same adapter |
| Money entries | Tap to confirm until the echo guard is proven on the phone |
| A spouse's days | A separate person under the worker, consent asked by voice once |
| Rates | Frozen per day |
| Hours | As spoken, no lunch deduction unless said |
| "Aaj" between midnight and 4 am | Asked, not assumed |
| Deletion | A 7-day grace period confirmed by voice |
| Public demo URL | Seeded data only |
| Retention | Set before any pilot |

## 18. UI stack, design system and component picks (revised 26 Nov)

Full system: `docs/design/design-system.md`, published at https://claude.ai/artifact/TQybXtBysVdorHKadM3tNq. Research: `docs/research/ai-ui-libraries.md` and `docs/research/ui-components-by-screen.md`. This section overrides section 11 for the UI layer.

**Stack.**
- Next.js 16 App Router, React 19, TypeScript.
- Tailwind v4 with CSS-first `@theme` tokens, and shadcn/ui as the base.
- `motion` 14 for animation, Lenis 1.3 for scrolling (pitch page and Insights only), Zod.
- Icons: Phosphor (`@phosphor-icons/react` 2.1.10), replacing lucide.
- Type: Anek by Ek Type, Latin plus Devanagari, through `next/font`.
- The server talks to Claude through `@anthropic-ai/sdk` directly; the AI SDK's `useChat` is not used. The server returns one of `readback`, `question` or `balance`, and one client component switches on it.

**Look.** Calm, exact and modern. India shows in the content: rupees, lakh grouping, scripts. There is no ornament.
- Colours: a porcelain canvas, navy ink, and one cobalt `signal` colour for the mic, the confirm tick and focus.
- Money states: paid is teal, owed is ink, and gap is red with a hatch and an icon.
- The bold element is the figures, set in condensed Anek, and the DayStrip, one mark per day worked. The DayStrip replaces the circular 90-day ring.

**Motion rules.**
- `LazyMotion` loads `domMax` asynchronously, because the read-back card folds into its ledger row with a layout animation, which `domAnimation` does not include. Components use `m`, and `strict` is on.
- Copied ElevenLabs, Magic UI and Animate UI files import `motion`, so each gets `motion.` swapped for `m.` when added.
- `MotionConfig reducedMotion="user"`. Transform and opacity only.
- Continuous animation runs only while something is live: the mic meter while listening, the thinking orb while the server works.
- No WebGL or three.js in the worker app.

**Worker app.**

| Part | Source |
|---|---|
| MicDock | ElevenLabs `live-waveform` meter, `voice-button` state model, `shimmering-text` status; `thinking-orbs` (libraries.dev, 2D canvas) for the thinking state |
| ReadbackCard | shadcn `card` and ElevenLabs `transcript-viewer`; folds into a LedgerRow after "haan", following the tool-approval pattern on aisdkagents.com |
| QuestionChips | shadcn `button`, following the multiple-choice question pattern on aisdkagents.com |
| BalanceCard | Own markup, Magic UI `number-ticker` |
| DayStrip, EmployerChip, LedgerRow | Own, rows entering through Magic UI `animated-list` |
| Consent switches | Animate UI switch |
| Toasts, drawers, skeletons | shadcn `sonner`, `drawer`, `skeleton` |
| PermissionPrimer, InstallSheet | Own sheets on shadcn `drawer` |

**Insights (seeded data):** shadcn `chart`, `table`, Animate UI `tabs`, Kibo `contribution-graph`, Lenis.

**Pitch page (Later, unless Round 2 asks for a site):** Magic UI `light-rays`, `bento-grid`, `dotted-map`, `border-beam` and `number-ticker` (for 31.89 crore, 18,000 rupees and the cost per entry); Aceternity `text-generate-effect`; and a text-on-path moment in our own words.

**Kept from the 25 Nov picks:** the printable 90-day statement is plain HTML with print CSS. Replaying the worker's own clip uses ElevenLabs `scrub-bar` (ClipPlayer, Later).

**Installable on Android and iPhone.** This is a web app with a manifest and a service worker.
- Android: its own install button after the first saved entry, and a share target for UPI screenshots.
- iPhone: a spoken Add to Home Screen sheet, because iOS has no install prompt, and a file picker instead of the share target.
- Audio: recorded as PCM through Web Audio and encoded as 16 kHz WAV on both platforms.
- Status: it installs on both, but the voice loop is tested on Android only until an iPhone runs it.
- Later: store listings through a Trusted Web Activity (Play Store) and a native wrapper (App Store).

**Not used, and why.**
- Skiper UI: mostly paid.
- assistant-ui, prompt-kit and AI Elements: chat layouts.
- Pipecat, simple-ai and LiveKit: each needs its own backend.
- ElevenLabs `orb`, `voice-picker` and `waveform`, libraries.dev `metal-fx` and `img-fx`, and Magic UI `globe`: WebGL or too heavy.
- libraries.dev `liquid-gooey`: no screen needs it.
- Kokonut slide and hold gestures: hard for people who read little.
- ElevenLabs `speech-input`: tied to ElevenLabs speech-to-text.
- aisdkagents.com components: Premium and behind a bot checkpoint, so they are used as patterns only.
- Animate UI's "animate all": only the switch and tabs are taken.

**Still to check during the build.**
- Each copied component compiles under Tailwind v4 and React 19.
- The lucide-to-Phosphor swap, either by hand or through the shadcn `iconLibrary` setting.
- Mic meter and list frame rate on the test phone.
- The read-back audio on a real iPhone.
- Magic UI `light-rays` and `dotted-map` dependencies, and whether Aceternity Labs items are free.

## 19. Languages (added 26 Nov)

Full research: `docs/research/languages-and-voice-providers.md`. The owner now wants every Indian language. This widens the earlier "Hindi and English" answer; Hindi and Hinglish stay first.

**What the providers cover:**
- Sarvam Saaras v4 hears all 22 scheduled languages plus English, with keyterms for employer names, and costs ₹0.49 a minute.
- Bulbul (11 languages) and ElevenLabs v4 can speak back in 15 of them, counting English.
- Anek covers ten scripts. Noto covers Perso-Arabic, Ol Chiki and Meetei Mayek.

**How the engine changes:**
- One `languages.ts` table holds each language's code, script, direction, font, provider order, yes and no words, templates and strings.
- Speech-to-text and text-to-speech each go through a router behind one function.
- Proposed, needs the owner's OK: the model also returns a canonical date form from a closed set, so date words need no hand-made lists for each language. Code still resolves dates and does all arithmetic. This loosens rule E2 in section 17; until agreed, E2 stands.
- Read-back templates are translated once, ahead of time, and checked by a native speaker.

**Agent platforms:**
- Sarvam Voice Agents (Samvaad, ₹3 to ₹3.50 a minute, data in India) and ElevenAgents ($0.08 a minute plus LLM and telephony) fit the phone channel later. On that channel the agent calls the engine as a tool and speaks its read-back word for word.
- They are not used in the app flow, because code must write every read-back.

**Demo:**
- Hindi and English, plus one proof language (Bengali or Tamil, owner's pick) through the same engine.
- All 22 rows exist from the start; only tested ones are switched on.
- Text-to-speech stays ElevenLabs, as decided. Its Flash model speaks only Hindi and Tamil among Indian languages, so other languages use v4 Turbo. Proposed, owner to decide: Bulbul for the 11 languages it covers.
