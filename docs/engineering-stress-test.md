# Daymark: engineering stress test (25 Nov 2026)

Scope: the engineering in `docs/superpowers/specs/2026-11-25-daymark-design.md` (section 16 wins where it conflicts) and `docs/round1/activity-2-prompt.md`, with `research/voice-layer.md` and `research/stack-decision.md` for provider facts. The product idea is out of scope. No deployed site was fetched. Claude API facts come from the claude-api skill reference (model table cached 3 Nov 2026) and `stack-decision.md`. One public doc lookup: Vercel's firewall rate-limiting SDK page, cited in E9. Anything not settled by a source is marked UNVERIFIED with the spike check that settles it.

Severity: fatal (breaks the core promise or the demo), high (wrong money, dates or records, or a likely demo failure), medium (real but bounded), low. Tags: Before demo, Before pilot, At scale.

## Top 10

1. E1 (fatal, Before demo): the app can hear its own "सही है?" or a bystander's "haan" and commit an entry nobody confirmed.
2. E2 (high, Before demo): the LLM does date, unit and clock arithmetic, and the spec's own example has the wrong weekday.
3. E3 (high, Before demo): a "haan" commits whatever draft is current, not the read-back the worker heard.
4. E4 (high, Before demo): duplicates are checked at draft time only, so two drafts for one day both commit.
5. E5 (high, Before demo): late rate entries reprice days already confirmed; `pg` returns bigint as strings.
6. E6 (high, Before demo): spans are never checked, so hallucinated or memory-filled fields pass silently.
7. E7 (high, Before demo): Opus 5.5 always thinks; latency, truncation at a small `max_tokens`, and cost are unmeasured.
8. E8 (high, Before demo): duplicate uploads and double confirms return errors instead of the existing state.
9. E9 (high, Before demo): a device ID is the only identity; any caller can read ledgers or burn paid API calls.
10. E10 (high, Before demo): `people[]` puts a spouse's days into the worker's 90-day count and balances.

## Findings, most severe first

### E1. Self-echo and bystander "haan" commit entries
- Angle: confirm loop; audio capture; noisy sites.
- Scenario: the read-back ends "...सही है?" (5.1). Section 16.15 reopens the mic after a question. The mic is closed during playback to avoid call mode, so echo cancellation has no reference signal. Speaker latency, room echo or Bluetooth delay (size UNVERIFIED; phone test) lets the tail of "सही है" into the new recording. Sarvam `codemix` returns it in Devanagari, the YES lexicon contains "sahi", and the entry commits with nobody speaking. The same happens when a co-worker shouts "haan" inside a 20 s listening window. The lexicon is written in Latin while the provider returns Devanagari (हाँ, हां, नहीं), so real answers miss. The tempting fix is substring matching, which makes "जी नहीं" match YES through "ji".
- Severity: fatal. Section 2 says nothing unconfirmed is saved.
- Fix: YES only when the whole normalised transcript equals one item of a short list in both scripts (हाँ, हां, हाँ जी, haan, haan ji, ha). NO works the same way, and anything longer goes to the correction path. Drop "sahi", "theek" and bare "ji" from YES, or end the read-back with words that are not in YES ("दर्ज करूँ?"). Discard any transcript that appears inside the last prompt the app spoke. Open the mic 600 ms after the audio element's `ended` event and listen for at most 5 s. When a clip is noisy (a speech-to-noise ratio from frame RMS, threshold set in the phone test), money entries need the tick.
- Tag: Before demo.

### E2. The model computes dates, paise and hours
- Angle: date resolution; money arithmetic; schema failure modes.
- Scenario: the schema says "dates are ISO; relative words are resolved against `today`" and "amounts are integers in paise", and "9 se 6" becomes 9 hours. So the model does weekday arithmetic, range expansion, multiplication by 100 and clock maths. The spec's own context example pairs `2026-11-28` with "Shukravaar". 28 Nov 2026 is a Saturday (Shanivaar). On Monday 30 Nov, "Somvar se Shanivaar" means 23 to 28 Nov. A model that answers 16 to 21 Nov passes every check, and a read-back that speaks weekday names sounds right. "500 advance" returned as 500 paise reads back as "पाँच रुपये", and advances have no bounds check. "Kal payment milega" resolved as yesterday records a payment that hasn't happened.
- Severity: high. The demo's week entry is exactly this case.
- Fix: the model copies and code computes. Date = `{kind: today | yesterday | day_before | tomorrow | weekday | calendar, weekday?, weeksAgo?, day?, month?}`, a range is `{from, to}` of those, money is rupees as spoken, and time is `{from, to}` clock hours. Code resolves in IST, expands ranges, multiplies by 100 and computes hours (an end at or before the start adds 12; over 16 asks). Ledger events dated tomorrow or later get "aage ki tareekh?". Read-backs say calendar dates for anything older than yesterday ("17 से 22 नवंबर"). Code fills the weekday in the context, and the 30 worked examples get their dates from code.
- Tag: Before demo.

### E3. The commit is not bound to the read-back the worker heard
- Angle: confirm loop; concurrency; sessions across devices and channels.
- Scenario: `/api/confirm` commits "the draft entry waiting for haan" from a session keyed by worker (5.4). (a) The worker says "nahi, 700, aur 200 advance bhi", and while that turn is processing he taps the tick still on screen. Timing decides whether the old or the new draft commits. (b) Under device-ID auth a second phone is a different worker, but once OTP login or a WhatsApp channel exists, a second phone or chat shares the worker-keyed session, and a "haan" there commits the draft read back on phone A. (c) The confirmed sentence is not in the hashed record, so "what the worker confirms is exactly what the ledger stores" can't be checked later.
- Severity: high.
- Fix: each draft has an id and a version. The read-back response carries `readBackHash = sha256(readBackText)`. Confirm sends `{draftId, readBackHash}`, and the server commits only when both match the current draft; otherwise it returns the new read-back. Put the read-back text in each event's canonical JSON. Key sessions by worker and device (later, channel).
- Tag: Before demo.

### E4. Duplicate and consistency checks run only at draft time
- Angle: concurrency; offline replay; two devices.
- Scenario: draft A ("aaj Sharma ji poora din", Monday) waits for "haan". The worker records the same thing again. Draft B is validated against a ledger that doesn't contain A yet, both get "haan", and Monday is logged twice with ₹700 extra. The outbox replaying does the same, and so will two phones logging the same day once OTP login lets one worker use both.
- Severity: high. An inflated record discredits every true line next to it.
- Fix: inside the commit transaction, after the lock, run the same pure `validate()` against the ledger. On a conflict, commit nothing and return the duplicate question. It is one extra call to an existing function.
- Tag: Before demo.

### E5. Money arithmetic: retroactive rates, rounding, string sums
- Angle: money arithmetic.
- Scenario: (a) `balance` uses "rate in effect that day" from `RateAgreed` events, and a rate said inside a day entry becomes the standing rate (16.15). On Saturday the worker logs last Monday late, "700 roz". Tuesday to Friday were confirmed at 600. Under an effective-date rule they now price at 700 and the balance rises ₹400 for days he confirmed at 600. Voiding a `RateAgreed` reprices days silently the same way. (b) A half day at ₹725 is ₹362.50, and hourly pay such as 75000/9 paise has a fraction. Summing floats and rounding at the end gives a total one rupee off the sum of the lines the app read out. (c) `pg` returns `bigint` columns and `SUM()` results as strings, so `usualRate + amount` gives `"70000" + 50000 = "7000050000"`. (d) The formula's "agreed extras" has no event type.
- Severity: high.
- Fix: freeze `rate_paise` and `day_fraction` into each work_day payload at confirm. `RateAgreed` only sets the default for new drafts, and past days change only through corrections that are read back. Round each line once to integer paise; a total is the sum of lines, so the spoken total equals the listed lines. Use `integer` columns (int4 holds ₹2.1 crore in paise per value) or Drizzle `bigint({mode: "number"})`, and never sum in SQL for display. Drop "agreed extras".
- Tag: Before demo.

### E6. Spans are decorative, so invented fields pass
- Angle: schema failure modes; hallucinated fields; memory.
- Scenario: "every field = {value, span}", but `validate()` never reads a span. For "aaj poora din" (no employer, no amount) the model fills `employerRef: {id: sharma}` and the usual rate, with span "Sharma ji". Nothing catches it. Section 5.4 says memory-filled values are read back with their source, but code can't tell a value the model filled from one the worker said. Number normalisation adds another case: "chhe, saat sau" can arrive as "6700", and an amount of 670 with span "6700" also passes.
- Severity: high.
- Fix: in `validate()`, a span must be a substring of the cleaned transcript (NFC, collapsed whitespace). For money, the value's digits must equal the digits in the span whenever the span has digits. An employer span must normalise to an alias of the chosen employer. A field that fails is "from memory" (read back as "700, pichhli baar jaisa") or gets a question. Put spans on money, dates, employer and people only, which also cuts output tokens.
- Tag: Before demo.

### E7. Opus 5.5 always thinks: latency, truncation and cost are unmeasured
- Angle: latency; cost; schema failure modes.
- Scenario: on Opus 5.5, thinking can't be disabled (`disabled` returns 400), effort defaults to `medium`, and `low` still thinks adaptively. Thinking is billed as output and counts against `max_tokens`. Section 5.3 gives extraction 2.5 s and 5.6 assumes 500 output tokens; neither is measured. The uncut on-camera turn (a week, two people, an advance, a self-correction) produces long JSON with Devanagari spans plus thinking. With "`max_tokens` stays small" (say 600), a long think truncates, `stop_reason` is `max_tokens`, the parse is null, and "unclear" asks the worker to repeat on camera, paid twice.
- Severity: high.
- Fix: `max_tokens` about 2,000, and log `stop_reason` and `output_tokens` on every call. Spike: 10 real utterances at effort `low`, recording p50 and p90 latency and output tokens. Keep output short: no range expansion by the model, spans only on key fields, short enum values. If p90 extraction is over 4 s, the owner chooses: `speed: "fast"` on Opus 5.5 ($8/$40, up to 2.5x output speed), Sonnet 5.5 with `thinking: {type: "between_tools"}`, or Haiku 5.5 with thinking disabled (allowed at effort `high` or below). Changing effort or speed invalidates the prompt cache, so don't alternate them per call.
- Tag: Before demo.

### E8. Idempotency returns errors instead of state
- Angle: idempotency; retries; offline replay; corrections.
- Scenario: (a) Section 8: a duplicate upload is "rejected by `UNIQUE(client_clip_id)`; the client deletes it from the outbox". If the first POST was processed but the response was lost, which is common on patchy networks, the retry is rejected and deleted. The worker never hears the read-back, and the draft sits unconfirmed. (b) The tick and the voice "haan" both fire, or a confirm is retried after a timeout. The second hits `UNIQUE(clip_id, event_index)`, returns 500, the app says something failed, and the worker says "haan" again. (c) One draft built from clip A plus clip B's "aur 200 advance bhi" has no single `clip_id` for `event_index`. (d) "Pichhla hata do" voids "last", which after a week entry is one of 12 events.
- Severity: high.
- Fix: key commits by a server `draftId` with `UNIQUE(draft_id, event_index)`. A clip POST with a known client id returns that clip's current state (draft read-back or receipt). Confirm runs `INSERT ... ON CONFLICT DO NOTHING` and returns the existing receipt. Void and correct target a draft group.
- Tag: Before demo.

### E9. A device ID is the only identity, and every request spends money
- Angle: security; abuse; cost.
- Scenario: identity is a random device ID kept on the phone (9). If routes take `workerId` from the request, anyone who reads the seed script in the public repo, or guesses an ID, can read balances, stream private clips through the "authorised route" and write entries. On a shared phone, two workers get one ledger, and whoever holds the phone can play the other's clips, void entries or say "haan". Every clip POST buys speech-to-text, Claude and TTS, about $0.02 to $0.06 (estimate). A loop at 5 requests a second for an hour is 18,000 calls, roughly $400 to $1,000. Wispr documents no dashboard spend limit (voice-layer 1.6). On the firewall: Vercel's documented way to limit per user is `checkRateLimit` from `@vercel/firewall`, called inside the function with a custom `rateLimitKey`; the default key is the client IP (https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk). So a per-device limit runs after the function has started (billed, though before any provider spend), and a per-IP limit lumps together everyone behind one carrier NAT address. Whether a dashboard rule can key on a header is UNVERIFIED.
- Severity: high.
- Fix: at onboarding, set an HttpOnly cookie holding `workerId` and an HMAC with a server secret. Every route derives the worker from it and ignores body fields, and the clip route checks ownership. Add a global daily counter (one Postgres row per day) that answers "busy" past N calls, checked before any provider call. Set an Anthropic workspace spend limit and keep Sarvam and ElevenLabs on small prepaid balances. Keep the live URL out of the public README while judging runs, or gate it with a passcode env var.
- Tag: Before demo.

### E10. `people[]` mixes two people's days and wages in one ledger
- Angle: money; welfare-board days; privacy.
- Scenario: "Somvar se Shanivaar Sharma ji ke yahan, main aur meri biwi dono" writes 12 work_day events into Ramesh's chain. If his wife also worked Wednesday and Ramesh didn't, her Wednesday counts towards his 90 days. Sharma ji's balance mixes two people's wages. Her own record can't back her own board application, and her data sits in his account without her consent.
- Severity: high. The 90-day statement is the rights output.
- Fix for the demo: `work_day.person` is `"self"` or a name. `bocwDays`, the statement and the rights documents filter on `person = "self"`. The employer page shows balances per person, and the read-back names each person. The owner decides whether others get their own accounts.
- Tag: Before demo.

### E11. Provider failures stretch the wait and can bill twice
- Angle: provider failure; latency; cold starts.
- Scenario: Wispr hangs. The route waits 6 s, then Sarvam takes 1 s, then Claude. The Anthropic SDK defaults to a 10-minute timeout and 2 retries, and timeouts are retried, so a stuck call can hold the worker on a spinner for minutes and bill a generation more than once. `fallbacks: "default"` reroutes refusals only; a 529 or 5xx is not covered. If TTS is bundled into the same response, a TTS failure after a good extraction fails the whole turn. Before the first take everything is cold: the Neon compute (scale-to-zero default for the plan UNVERIFIED), the function, a new structured-output schema (compiled on first use, then cached 24 h) and the prompt cache.
- Severity: high.
- Fix: speech-to-text timeout 4 s, and start the fallback provider at 2.5 s instead of waiting 6. Claude timeout 15 s with `maxRetries: 1`, TTS 3 s, route `maxDuration` about 30 s. Return the read-back text and draft first and fetch audio with a second GET, so a TTS failure falls back to `speechSynthesis` and the screen. When Claude fails, keep the clip as a pending draft ("thodi der mein hisaab banega") rather than showing an error. Before each recording session, run one throwaway entry to warm the database, function, schema and cache.
- Tag: Before demo.

### E12. Fuzzy employer matching merges different people
- Angle: memory; misheard aliases; code-switching.
- Scenario: Jaro-Winkler at 0.9 or above. Computed here: ("ramesh", "rakesh") 0.911, ("ramesh", "rajesh") 0.911, ("pappu", "pappi") 0.92. A new contractor Rakesh resolves silently to the existing Ramesh, and his days and money land on the wrong employer. Speech-to-text vocabulary also pulls names towards the known list. Sarvam Dictate's `corrections[]` reports "heard X, wrote Y, source vocabulary", which is exactly the signal that a name was guessed. The design stores `corrections` but never uses them, and Wispr returns no such signal. The Devanagari-to-Latin map is code that can go.
- Severity: high.
- Fix, with less code: send employers with ids, and the model returns `{id}` or `{newName}`. Code accepts silently only when the span normalises (NFC, lowercase, strip ji/sahab/bhai/seth and जी/साहब/भाई/सेठ) to a stored alias in the same script. Otherwise it asks "Ramesh ji?" with chips and stores the new alias on "haan". A name that appears in `corrections[]` with source `vocabulary` always gets the question. Delete Jaro-Winkler and the transliteration map.
- Tag: Before demo.

### E13. Timezone and device-clock errors shift dates
- Angle: date and time; fraud.
- Scenario: (a) Functions run in UTC. `new Date().toISOString().slice(0, 10)` gives the previous date between 00:00 and 05:30 IST, so late labels, the future-date check and the 365-day window all move by a day for entries made then. (b) Section 16.15 resolves dates against the device's `recordedAt`. Set the phone clock back 5 days, say "aaj", and the entry lands on a past date with no late label, looking exactly like an offline clip. The design's flag only fires when a clip "arrives within 10 minutes of recording", and that test itself relies on the device clock.
- Severity: high.
- Fix: one `istDate(instant)` helper (`Intl.DateTimeFormat("en-CA", {timeZone: "Asia/Kolkata"})`) and all date maths on `YYYY-MM-DD` strings. Lateness is the IST date of the server's `receivedAt` minus the event date. Clips that waited in the outbox are labelled "offline, phone time ...". The client stores `serverTime - deviceTime` at each successful request and sends it with every clip; a change in that offset above 10 minutes flags a clock change. The owner decides whether "aaj" said after midnight means the previous working day.
- Tag: Before demo.

### E14. Memory can learn wrong facts and fill money silently
- Angle: memory.
- Scenario: (a) Section 5.4 learns "number-word fixes ... from past corrections". "600, nahi 700" was the worker correcting himself, not a transcription error. Learning that "600 means 700" for him rewrites a true 600 later. (b) Section 16.3's routine read-back says "only what differs from usual", while 5.4 says money is never filled silently. "Sharma ji, poora din. Sahi?" commits ₹700 from memory after the contractor quietly moved to ₹650, and no amount was said or heard. (c) An alias learned from a false "haan" (E1) stays forever.
- Severity: medium.
- Fix: delete number-word learning. Learned names go only to the speech-to-text dictionary or vocabulary, never to code rewrites. The short read-back always includes the amount and employer. Each learned fact keeps its source event id, so voiding that event unlearns it when the profile rebuilds.
- Tag: Before demo.

### E15. Seeded history will look fake on camera
- Angle: demo-day.
- Scenario: the seed script writes three months in one run, so `received_at` and `confirmed_at` are the seed time. Every row shows "baad mein darj, 60 din baad", the statement's cadence line puts every entry on one day, and account age is zero. Seed to fixed calendar dates, record a day later, and the 365-day window drops days, so the ring may not cross the line. Seeded days that overlap the on-camera week trigger "Pehle se darj hai" mid-take.
- Severity: medium.
- Fix: `seed --asOf <recording date>` run just before recording. Received and confirmed times go to the evening of each event day, with `seeded: true` in the chain (16.5). Leave the on-camera week empty, and stop at the day count the script needs (84 if the on-camera week adds 6).
- Tag: Before demo.

### E16. No way to see which provider ran during a take
- Angle: observability; honesty of the submission note.
- Scenario: a take is slow or wrong, and the only record is the Vercel runtime logs. If Wispr fails over to the fallback mid-take (say a 401 on an expired key), the recording shows fallback output while the note says Wispr transcribed it. `console.log` of transcripts puts names and amounts into Vercel logs, outside the deletion path.
- Severity: medium.
- Fix: one `traceId` per turn returned to the client, and a `pipeline_log` row per step with provider, model, ms, tokens and `stop_reason`. A dev-only corner badge shows the provider and step timings. No transcripts in `console`. The same rows feed the Insights cost line.
- Tag: Before demo.

### E17. Phone testing and capture traps on Android Chrome
- Angle: audio capture; build cost.
- Scenario: (a) Over `http://192.168.x.x`, the page is not a secure context, so `getUserMedia` and AudioWorklet are unavailable. The shortcut is deploying every change, which the owner measured at $0.10 to $0.20 a build. (b) `AudioContext({sampleRate: 16000})` on Android is UNVERIFIED (voice-layer 3.1). If the context runs at 48 kHz and the WAV header says 16 kHz, the provider transcribes audio three times too slow. (c) Auto-listen after TTS is not a user gesture, so a fresh AudioContext can start suspended and record silence. (d) The outbox sits in best-effort storage, and Chrome can evict it on a nearly full phone.
- Severity: medium.
- Fix: `adb reverse tcp:3000 tcp:3000`, open `http://localhost:3000` on the phone (localhost counts as secure), and debug through `chrome://inspect`. Check `ctx.sampleRate` and downsample in the worklet when it isn't 16000 (average every 3 samples from 48 kHz). Create one AudioContext on the first tap, reuse it, and check `state === "running"` before recording. Call `navigator.storage.persist()` once.
- Tag: Before demo.

### E18. The hash chain proves less than the wording implies, and small details break verification
- Angle: what the hash chain proves.
- Scenario: the chain shows that rows weren't edited after insert without rewriting every later hash. It does not show that an event happened, when it was spoken (device clock), or who spoke, and it does not bind the operator, who holds every input and can recompute the whole chain. The 8-hex receipt is 32 bits and lives only on the screen; section 16 drops it from the recording. Bugs to avoid: (a) `canonical` stored as `jsonb`, which reorders keys, so verification fails; (b) Devanagari in NFC from one source and NFD from another hashes differently; (c) a key sort that isn't recursive; (d) 5.1 puts the sha256 of the phone's WAV into the chain, while 16.11 stores compressed audio and hashes that file. If the chain keeps the WAV hash, "tap to hear yourself" can't be checked against it.
- Severity: medium.
- Fix: `canonical` as `text`, NFC before hashing, recursive key sort, and the chain carries the hash of the bytes actually stored (compress first, then hash). Say "shows later edits". The daily root in the public repo is the only part that constrains the operator; keep it out of the two-day build.
- Tag: Before demo.

### E19. The 5.6 cost estimate assumes warm caches and short read-backs
- Angle: cost.
- Scenario: in a 200-worker pilot, calls are minutes apart outside the evening peak, and a call that starts more than 5 minutes after the previous one writes the whole static prefix at 1.25x. With a realistic 6,000-token prefix (30 Hinglish examples with JSON and spans, rules and schema), that write is 6,000 × $5/M = $0.03 per call, more than twice the design's whole $0.012. The read-back in 5.1's own example is 85 characters, not 60, and a week with two people runs 150 to 250. Speech-to-text runs on two or three clips per entry, not one. Numbers are in the cost section below.
- Severity: medium.
- Fix: `ttl: "1h"` on the static breakpoint while traffic is sparse (a 2x write once an hour, then 0.05x reads). A `max_tokens: 0` keep-alive isn't allowed with structured outputs, so the longer TTL is the option. Measure the prefix with `count_tokens` and keep only the examples the eval shows matter. Send the cleaned transcript only, and the raw one only when its digits differ. Pre-render fixed phrases as static audio files.
- Tag: Before pilot.

### E20. Public pages and links leak personal data
- Angle: privacy; token links.
- Scenario: (a) `/s/[id]` shows the worker's name, the employer's phone, the site address and PIN, and wages; a serial or short id can be enumerated. (b) If `/v/[hash]` takes the 8-character receipt code, that is a 32-bit space anyone can walk, and if the page shows entry content, it leaks. (c) The contractor link is "single use", and WhatsApp fetches the URL to build its preview. If the GET consumes the token, the contractor opens a "link used" page (the case section 8 lists), and amounts in OG tags show up in the preview.
- Severity: medium.
- Fix: 128-bit random ids, `noindex` and expiry on every public page. The verify page shows only intact or not intact. Consume the token on the POST that carries the answer, never on GET, and keep amounts out of meta tags.
- Tag: Before demo (the demo shares a statement link; the rest costs little).

### E21. Deletion misses several stores, and voice deletion is a coercion lever
- Angle: privacy; consent withdrawal; training-set PII; coercion.
- Scenario: sections 8 and 5.4 delete clips, events, the profile and sessions. Transcripts and amounts also sit in `pipeline_log.payload_json`, the Ring 6 tables and JSONL exports, the IndexedDB outbox, Vercel logs, provider-side retention (Anthropic, speech-to-text, TTS) and Neon's restore history. The training set also carries other people: clips name contractors, co-workers and sites, and the worker's consent doesn't cover them. And "sab mita do" by voice is instant, so a contractor standing over the worker can make him say it and erase the record of unpaid wages.
- Severity: medium.
- Fix: one `deleteWorker()` that lists every store, with a tombstone that keeps chain hashes only. Give deletion a 7-day grace period with undo, and require a passcode. Exported transcripts replace names with placeholders, and clips stay out of any public speech set until reviewed. The consent notice says what providers keep and that a trained model keeps what it learned.
- Tag: Before pilot.

### E22. Offline clips lose their context
- Angle: offline replay; sessions.
- Scenario: "aur 200 advance bhi" or "nahi, 700" recorded offline is processed at sync time against whatever draft is pending then, or none, since sessions expire after 10 minutes. It attaches to the wrong entry or becomes a standalone ₹200 advance. Several queued clips syncing together validate against the same ledger (E4).
- Severity: medium.
- Fix: store `pendingDraftId` with the clip at capture. Drain the outbox one clip at a time in `recordedAt` order. Each synced clip gets its own draft, listed on home as waiting for a "haan". A contextual clip whose draft expired goes to the correction question.
- Tag: Before pilot.

### E23. Pay-as-you-go rate limits cap a pilot at a few thousand workers
- Angle: provider limits; scale.
- Scenario: Sarvam pay-as-you-go allows 60 requests a minute for Saaras REST speech-to-text (voice-layer 2.1). The design calls Dictate, whose limit the docs don't give (UNVERIFIED). Bulbul TTS is also 60 a minute (2.3), which matters if Bulbul is chosen. An entry needs about 2.5 speech-to-text calls (the entry, a spoken "haan", some answers). If Dictate has the same limit and most workers log between 18:00 and 22:00 IST, the ceiling is 60 × 240 / 2.5 ≈ 5,800 entries a night. Above that, 429s queue clips and read-backs arrive minutes late. Anthropic and ElevenLabs limits for this account are plan-based and UNVERIFIED.
- Severity: medium.
- Fix: written enterprise limits before a pilot passes about 1,000 workers. Static audio files for fixed phrases cut TTS calls roughly in half. The outbox already gives backoff.
- Tag: Before pilot.

### E24. WAV is the wrong upload and storage format past the demo
- Angle: latency on patchy networks; hosting cost; storage.
- Scenario: a 10 s WAV is 320 KB (5.3). On an illustrative 200 kbps uplink, that's about 13 s before speech-to-text starts, against a 0.6 s budget. Every byte goes through the function both ways (audio in, TTS out), which is origin transfer, the line the owner's notes say moved their bill, and 5.6 excludes hosting. At 30 to 40 clips a month, that's 10 to 13 MB per worker per month, over 100 TB a month at a crore workers. Opus at about 16 kbps is about 20 KB per 10 s, roughly 16x smaller.
- Severity: medium.
- Fix: for the pilot, record Opus with MediaRecorder for Sarvam (it accepts OGG and WebM) and for storage, and keep WAV only while Wispr is the provider (it requires 16 kHz WAV). Hash what's stored (E18), serve fixed phrases as static files from the CDN, and set a retention period for "haan" clips.
- Tag: At scale.

### E25. Channel identity splits ledgers and double-counts money
- Angle: channel identity and dedup.
- Scenario: many workers use a family member's WhatsApp, so the OTP number in the PWA and the WhatsApp sender differ, and one worker becomes two chains; merging two hash chains means rewriting one. Idempotency keys are per channel, so a ₹500 advance sent as a PWA clip and as a forwarded voice note is two clips. The duplicate check covers work days only, so the advance counts twice.
- Severity: low.
- Fix: link identities with a `linked_identity` event and never merge chains. For money events, the same kind, employer and amount within 24 h gets a question. The Twilio sandbox stays out of the two-day build.
- Tag: At scale.

## Cost check (section 5.6)

What the figures cover: model and speech API calls only. They exclude Vercel, Neon, Blob and every subscription line. They are estimates to replace with measured `usage` numbers. Exchange rate assumed: ₹85 to $1.

### Assumptions against a re-estimate

| Item | 5.6 assumes | Likely (measure in the spike) | Effect |
|---|---|---|---|
| Static prompt | 2,000 tokens, always a cache read | 5,000 to 8,000 tokens; a read only if the previous call started under 5 minutes earlier | Low traffic pays a 1.25x write each call: 6,000 × $5/M = $0.03 |
| Cache read price | "about 0.1 times" input | 0.05x on Opus 5.5 ($0.20) and Sonnet 5.5 ($0.10) | Reads cheaper, misses relatively dearer |
| Uncached input | 400 tokens | 800 to 1,500 (profile, 5 recent events, 3 turns, raw and cleaned Devanagari transcripts) | +$0.002 to $0.004 |
| Output including thinking | 500 at effort low | 300 to 1,300; thinking can't be turned off on Opus 5.5 | $0.006 to $0.026 |
| Model calls per entry | about 1 | 1.2 to 1.5 with clarifications that reach the model | ×1.3 |
| Read-back | 60 characters | 85 for 5.1's own example; 150 to 250 for a week with two people | TTS ×1.5 to 4 |
| Speech-to-text | one 10 s clip | entry, spoken "haan", some answers: 13 to 15 s | ×1.4 |

One Opus 5.5 extraction: 5.6 says $0.012. Re-estimate: $0.011 to $0.031 with a warm cache, $0.04 to $0.06 with a cold one (the normal case at hackathon and early-pilot volume).

### Per worker and at scale (30 entries and about 35 model calls a month)

| | Per worker a month | 1 lakh workers | 1 crore workers |
|---|---|---|---|
| 5.6 (Opus, ElevenLabs) | $0.50 | $50k (₹43 lakh) | $5M (₹43 crore) |
| Re-estimate, same choices, warm cache: model $0.70, TTS $0.18, speech-to-text $0.04 | $0.92 | $92k (₹78 lakh) | $9.2M (₹78 crore) |
| With levers: code first, Haiku 5.5 with thinking off on 80% of calls at about $0.0005, Opus on 20%, static fixed phrases, Bulbul for dynamic read-backs | $0.28 | $28k (₹24 lakh) | $2.8M (₹24 crore) |
| Floor: a small model for almost everything, the phone's own voice | $0.05 | $5k (₹4 lakh) | $0.5M (₹4 crore) |

At the floor, speech-to-text is most of what's left (Wispr's price is unknown). "Roughly a tenth" in 5.6 needs the distilled model and on-phone voice; a Haiku cascade alone gets to about $0.28. Peak load at a crore workers logging mostly 18:00 to 22:00 IST is about 700 entries a second: roughly 1,700 speech-to-text, 800 model and 1,000 TTS calls a second, which needs negotiated limits with every provider.

### Traps

1. Thinking on Opus 5.5 can't be disabled, is billed as output, and eats `max_tokens` (E7).
2. Cold caches at low volume (E19). Caches are per model, and an effort or speed change also invalidates them, so a Haiku-to-Opus cascade at low volume keeps two cold caches. Count escalations in cost per completed entry.
3. Retries: the SDK retries twice by default and retries timeouts. Zod bounds (`.min`, `.max`) are stripped from the API schema and checked by the SDK after the response is paid for, so a bound failure throws on a paid call. Keep bounds in `validate()`, which asks the worker instead of calling again.
4. Refusal fallbacks bill at the fallback model's rates with a cold cache. `fallbacks` is rejected on the Batches API, so lever 7's batch requests must leave it out.
5. TTS on every turn. Dynamic read-backs almost never repeat (dates, amounts), so caching by sentence saves little. The repeating part is fixed phrases, and static files beat a cache.
6. Abuse traffic, with no spend cap on Wispr (E9).
7. Deploying to test on the phone (E17).
8. The 60-utterance golden set costs 60 calls per prompt change. Run it back to back so the cache stays warm, or through the Batch API at half price without `fallbacks`.
9. The second breakpoint after the worker profile is a 1.25x write on each session's first call and is read only if a correction comes within 5 minutes. Drop it unless measured reads justify it.

### Levers missing from 5.6

- The 1-hour cache TTL while traffic is sparse.
- Send the cleaned transcript only.
- Resolve chip taps and closed-set spoken answers (`pending.expects`) in code, so clarifications skip the model.
- Fixed phrases rendered once at build time as static files: no TTS call and no function on the way out.
- Thinking off on Haiku 5.5 or Sonnet 5.5, which Opus 5.5 can't do.
- Sarvam Dictate's `output_rules` returns a JSON record from the same speech-to-text call (voice-layer 2.2). Run it through the same eval as Haiku on routine entries. It sits awkwardly with the sponsor story, so that's the owner's call.
- Compressed audio and the origin-transfer line (E24).
- The weekly habit (16.3): measure cost per day of work logged, not per call.

## Smallest tests that prove money and date logic

One file, `lib/ledger.test.ts`, on Node's built-in runner (`node --test`, on a Node version that strips TypeScript types). Pure functions only:

1. `toHindiWords`: every number from 0 to 99 against a typed reference list (Hindi number words are irregular, and one typo means a wrong amount spoken), plus 100, 105, 350, 1,500, 4,200, 1,00,000, 12,50,000 and ₹362.50.
2. Date resolution with today = Monday 30 Nov 2026 IST: yesterday is the 29th; day_before the 28th; Monday one week ago the 23rd; "Somvar se Shanivaar" is 23 to 28 Nov; tomorrow is rejected; the instant `2026-11-29T19:00:00Z` is 30 Nov in IST.
3. Hours: 9 to 6 is 9; 10 to 2 is 4; 9 to 9 asks.
4. Balance: four days frozen at 600, then a late Monday at 700, does not reprice Tuesday to Friday; a half day at ₹725; advance and payment; voiding a payment restores the balance; a correction moves a day between employers; the total equals the sum of the lines.
5. `bocwDays`: the 365-day boundary (366 days back excluded), the person filter (the wife's day not counted), a half day counts once, two employers on one date count once.
6. Hash chain: three events verify, one flipped byte fails, and NFC and NFD forms of "शर्मा" hash the same after normalising.
7. Confirm lexicon: "हाँ" and "haan ji" are yes; "जी नहीं" is no; "haan par 700 tha" goes to correction; "सही है" right after a read-back ending "सही है?" is ignored.
8. Span check: 700 with span "700" passes; 7000 with span "700" fails; an employer span missing from the transcript counts as "from memory".

By hand on the phone, once: confirm the same draft twice (one set of events), and log Monday twice before confirming either (the second is refused at commit).

Audio fixtures: the section 12 golden set is text through `understand()` and `validate()`, so it never tests where amounts are born, which is the speech-to-text number normalisation. Record about 10 clips once ("dedh hazaar", "saade teen sau", "chhe saat sau", "9 se 6 kaam, 700 roz", "do-teen sau", two names one sound apart). Run them through the chosen provider once, store the transcripts as fixtures, and run the text pipeline on those. Re-run speech-to-text only when the provider or its pinned model changes.

## Spec contradictions the builder will hit

1. TTS provider: 5.1, the 5 diagram and the locked notes say Sarvam Bulbul; 11 says ElevenLabs; the brief says ElevenLabs Flash.
2. The 5.1 context example labels 28 Nov 2026 "Shukravaar". It's Shanivaar.
3. 5.3 gives extraction 2.5 s "at low effort", but Opus 5.5 thinks at every effort level.
4. 5.4 says money is never filled silently; 16.3's short read-back says only what differs from usual.
5. 5.1 and Ring 1 describe Hobby cron limits (an 18:30 to 19:29 window, no hourly cron); the project is on Vercel Pro, which allows per-minute schedules.
6. 14 has the phone calling Wispr directly with client tokens; 5 uploads, hashes and stores first, then transcribes on the server. Keep the server path: the direct path means a second upload and a token in the browser that transcribes on your bill.
7. 5.6 says cache reads cost about 0.1x; on Opus 5.5 it's $0.20 against $4, which is 0.05x.
8. 5.1 labels entries late after 2 days; 16.3 says no label up to 7 days. Section 16 wins, so `validate()` uses 7.
9. The 5.2 data model lacks `sessions` and `worker_profile` (5.4), `pipeline_log` (Ring 6), the per-event `channel` (5.5), `people` on work_day (16.3) and `seeded` (16.5). This report adds `draft_id`, `person` and the read-back text (E3, E8, E10).
12. 5.1 hashes the WAV on the phone and puts that hash in the chain; 16.11 hashes the compressed file it stores. The chain should carry the stored file's hash (E18).
10. 5.6 lever 7 (Batch API) and the `fallbacks` parameter can't be combined.
11. 5.1 allows two clarifying rounds; the brief says one short question.

## Over-building and under-building for a two-day build

Over-built, cut or defer:
- Ten event types. The demo needs WorkDay, RateAgreed, Advance and Payment (Deduction if cheap). Remit, Lend, Borrow, Leave and NoWork leave the schema, which also shortens the prompt.
- Jaro-Winkler plus a transliteration map (E12): alias equality plus a question.
- Three TTS paths: one provider plus `speechSynthesis`, with fixed phrases as static files.
- Two speech-to-text providers with automatic fallback: build one adapter and record with one provider; add the fallback only if the Wispr key arrives.
- Memory's population layer, the IndexedDB mirror of sessions, Ring 6 export, distillation, and a live work index (a seeded static page is enough).
- The multi-channel contract and the Twilio sandbox: the function signature is the contract.
- Daily anchoring, the verify page and receipt codes (16 already drops codes from the recording).
- Push, cron, `nudges_sent`, cases, the NGO console and contractor links stay out of the demo schema.
- `pg_advisory_xact_lock` on a hashed id: `SELECT ... FOR UPDATE` on the worker row does the same with one less concept. Either is fine.

Under-built, add:
- The echo and lexicon guard (E1), draft binding (E3), re-validation at commit (E4), span checks (E6), the IST helper (E13).
- The signed cookie, the daily call counter and provider spend caps (E9).
- Explicit timeouts and `maxRetries` (E11), and a `max_tokens` with headroom (E7).
- The provider badge and trace rows (E16).
- The one test file above.

## Accepted risks with no good answer

- A worker can invent entries. The chain cannot show that an event happened; cadence, screenshots and anchoring only make invention costly (as 16 says).
- Until the daily root leaves the server, the operator can rewrite history undetected.
- A misheard amount that the worker confirms by reflex can still get through. E1 and E6 narrow the window but don't close it.
- Providers keep audio and text under their own retention terms, outside our deletion path. The notice can name them; the system can't erase them.
- A trained model keeps what it learned after consent is withdrawn.
- Wispr's Hindi output script and number handling are unknown until the first real call, and access may never be granted.
- Android audio routing (call mode, echo cancellation, output latency) varies by maker, and the build can test one or two phones.
- On a shared phone, a passcode helps, but a family member who knows it can still act as the worker.
- A contractor in the room can coerce entries or voids. Append-only history keeps the trail but can't stop it.
- The Round 2 brief may not fit (16.1).

## Decisions only the product owner can make

1. Extraction model, effort and speed after the 10-utterance spike: Opus 5.5 at low effort (always thinks), fast mode for the recording, or Sonnet 5.5 or Haiku 5.5 with thinking off.
2. One TTS provider: ElevenLabs or Sarvam Bulbul.
3. Which speech-to-text provider the recording uses, and the date to freeze it if the Wispr key is late. The golden set must run on that provider's output.
4. Auto-listen after questions, or a tap for money entries (speed against false "haan").
5. `people[]`: co-workers' days inside the speaker's ledger, or their own accounts, and whose consent covers them.
6. Rates: frozen per day (recommended) or retroactive standing rates.
7. The hours rule (where a half day ends) and overtime with no stated rate.
8. The late label from server receipt time (recommended) or device time (16.15), and what "aaj" means after midnight.
9. Deletion: immediate, or with a grace period and passcode; what survives as a tombstone.
10. Unit economics: who pays per active worker, and whether routine read-backs use the phone's voice.
11. Whether the live URL appears in the public README while judging runs.
12. Retention periods for clips, "haan" clips and `pipeline_log`.

## Angle index

| Angle | Findings |
|---|---|
| Money arithmetic | E2, E5, E6, E10 |
| Date and time (relative dates, late entries, device clock) | E2, E13, E15 |
| Idempotency and concurrency (double taps, retries, offline, two devices, shared phones) | E3, E4, E8, E22, E9 |
| Confirm loop (false "haan", TTS bleed, auto-listen) | E1, E3 |
| Audio capture on low-end Android | E1, E17, E24 |
| Provider failure, latency, cold starts | E7, E11, E23 |
| Schema and prompt failures (hallucinated fields, code-switching, number words, people, ranges) | E2, E6, E7, E10, E12 |
| Memory (wrong facts, misheard alias, stale rate, sessions across channels) | E3, E12, E14 |
| Hash chain | E18 |
| Privacy and security (shared phones, token links, Blob, logs, training set, withdrawal, deletion) | E9, E16, E20, E21 |
| Fraud and coercion | E13, E21 |
| Channel identity and dedup | E25, E3 |
| Observability during the recording | E16 |
| Smallest tests | Tests section |
| Cost | E7, E9, E19, E23, E24, cost section |
| Demo-day risks | E1, E7, E11, E15, E16, E17 |
