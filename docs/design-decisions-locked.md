# Daymark: decisions locked so far (2026-11-24)

Working notes for the full design doc, which is not written yet. Sources: docs/research/stack-decision.md, voice-layer.md, domain-rules.md.

## Product
- The bigger version: five rings (Everyday, Smart, Record, Rights and welfare, Organisations). Every feature gets a tag: Demo, If time, or Roadmap.
- Split the engine (capture → speech-to-text → extraction → validation → read-back → confirm → sealed ledger) from the wage-record "domain pack". The 27 Nov brief may change only the pack.
- The demo is set in **Delhi**: its board accepts a worker's self-certificate in a prescribed proforma. Bihar accepts self-declaration too. Maharashtra and Karnataka need a third-party certificate.
- Wording: "a record to show", "tamper-evident". Never "proof", "certificate", "legal" or "entitled".
- Documents cite the labour Codes, in force since 21 Nov 2025: Code on Wages s.45 (claims, 3 years) and s.59 (burden on the employer); Code on Social Security s.106 "(earlier: BOCW Act s.12)". Domestic workers get the record and the helplines, with no promises about claim routes.
- The minimum-wage comparison stays off the demo path until one rate is verified from an official order. Never auto-assign skill category or area.
- Location is opt-in, not stamped on every entry. Record only the worker's own voice by default.
- Helplines: NALSA 15100, e-Shram 14434, Delhi Shramik Helpline 155214, India Labourline 1800-833-9020.

## Engine and stack
- **Read-back is rendered by code** from the validated events, in Devanagari. The LLM never writes what the worker confirms.
- **Speech-to-text:** a `transcribe()` adapter, chosen by the `STT_PROVIDER` env var. Wispr Flow REST if the organisers grant a key; otherwise Sarvam Dictate (`/v2/dictate`, hi-IN, codemix, vocabulary = employer and site names). Automatic fallback on 401, 5xx or timeout. Clips stop at 28 s (Sarvam rejects anything over 30 s). Wispr returns edited text only, so the WAV and its SHA-256 are the raw record. Keep the competing provider out of Round 1 text and the demo narration.
- **Capture:** AudioContext at 16 kHz plus an AudioWorklet, encoded to WAV. One big tap-or-hold button. Stop the mic tracks before playback; Android call mode otherwise drops the read-back volume.
- **TTS:** Sarvam Bulbul v4 Flash (hi-IN, Devanagari input), with speechSynthesis as the fallback. Text is always shown on screen too.
- **Extraction:** `@anthropic-ai/sdk` `messages.parse` with `zodOutputFormat`, model `claude-opus-5-5`, explicit effort (start at low), `z.union` for event types, refusal and null-parse handling, server-side fallbacks. Money is never calculated by the LLM.
- **App:** Next.js 16 on the Node runtime, a hand-written service worker, Web Push (VAPID), and an `idb-keyval` offline outbox. The client clip UUID is the idempotency key.
- **Ledger:** Neon Postgres, Drizzle 0.45 on a `pg` Pool with `attachDatabasePool`. Append-only, money in paise. Each append runs in one transaction with a per-worker lock, SHA-256 hash chain, `UNIQUE(worker_id, seq)`, `UNIQUE(clip_id, event_index)`, and the hashed string stored.
- **Audio:** private Vercel Blob. **Nudges:** one daily Vercel Cron plus a guarded "send now" trigger for the demo. **Contractor:** public `/c/[token]` page shared via a wa.me link. **Documents:** print-CSS HTML pages; the demo shares a link (Android print-to-PDF untested).
- **Skipped:** eve (the Claude calls would have to go through AI SDK/Gateway, there is no agent loop to run, and it is 9 days old), Workflow, Queues, the WhatsApp Cloud API channel (roadmap), AI Gateway, BotID.

## Open (ask the user)
- Is Wispr Flow sign-in with the registration email done? Is Activity 1 unlocked? (Round 1 closes 26 Nov.)
- Which languages does the user speak fluently (for the demo voice)?
- Is the Vercel plan Hobby or Pro?
- A yes to a throwaway phone spike: 16 kHz capture, read-back volume, print, loop latency.
- Permission to use a faster model for extraction if the spike misses the latency budget.

## Still to do
- The full design doc with the rings in detail, flows, cut line and latency budget. Then the builder check, a humanizer pass and the user's approval, and after that writing-plans (only once the 27 Nov brief lands).
- Activity 2 (Prompt, ≤1,000 words) and Activity 3 (Impact, ≤1,000 words) drafts.
- A humanizer pass on activity-1-idea.md and tech-building-blocks.md.
