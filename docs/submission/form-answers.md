# Daymark: draft answers for the Round 2 submission form

Draft of 29 Nov 2026. Submission closes 30 Nov at 9 pm IST.

The form's questions come from the Round 2 checklist in `docs/research/hackathon-and-wispr-flow.md` (section A6, taken from the participant dashboard): the pain point, the solution's impact in India, a 3-minute screen recording, a GitHub link, a short note on how Wispr Flow was used, and a choice between extending the Round 1 idea or starting a new one. The dashboard text is provisional, so check the live form's wording before pasting. The sections after the first six are extra material in case the form asks for them.

Every figure below is already in the repo, with its source in `docs/research/pain-points.md` or the README.

## One-line pitch

Daymark is a Hindi-first web app where a construction worker or delivery rider says their day once, hears it read back, and keeps a record of work and pay that no one can quietly change.

## Extend the Round 1 idea, or start a new one?

Extends it. The Round 1 idea was already Daymark: a work and pay record that informal workers keep by voice. Round 2 built it.

## The pain point being solved

A construction worker in Delhi has to show 90 days of work in the last 12 months to join the welfare board. The board's online form has room for only the last employer, and some contractors decline to confirm a short job. The worker's own account of the days is the one thing nobody keeps.

The board itself shows the strain. Delhi's board could produce complete records for 1.98 lakh of the 6.96 lakh workers it called registered, and only 7.3% of its registered workers had renewed, against 74% nationally (CAG Report No. 2 of 2025). Nationally, 5.73 crore workers are registered with construction welfare boards (PIB, 14 Jan 2025).

The same gap shows up in pay. After advances and rate changes, a mason cannot tell what a contractor owes, and when a dispute starts his account and the contractor's register differ. A delivery rider has the mirror problem: platforms report the days, so she needs a count of her own, 90 days on one platform or 120 across several in a financial year.

Typing is not an option for many of these workers. About 20.1% of Bihar's migrant workers are illiterate (board tender, 23 July 2026). Dictation tools make it worse for Hindi mixed with English, because they rewrite words and can drop a "not", which matters when the words are an amount or a yes.

## The solution

Daymark lets a worker keep the record three ways: talk, type, or add by hand. One ElevenLabs agent, with Claude as its model, runs both voice and chat. It reads the worker's words and fills in an entry card.

Code, not the model, writes every amount, date and count. The agent reads the entry back, and nothing is saved until the worker says yes or taps the tick. Before saving, code checks that the agent's quote is in the worker's own words and that every number matches the card. Undo stays open for 8 seconds.

From that record the app gives the worker:

- A balance for each employer, with "how this was worked out", and a settlement check.
- A weekly hisaab card for the worker's own WhatsApp. It ends with a private link, so the employer can open the week's account without signing in and answer "सही है" (right) or "कुछ गलत है" (something wrong). The answer is kept once, with its date.
- A "pay is stuck" sheet for an employer who owes money: a polite reminder to send on WhatsApp, a one-page summary to print, and free help numbers.
- A board pack for Delhi: a copy sheet in the portal's order, a page to sign, and a Self Declaration that lists every employer for when nobody will sign. The board line on Home is a plain count, "बोर्ड: 84 / 90 दिन".
- A gig pack that counts days for each platform against 90 and 120.
- Help numbers with tap to call, and a case summary a helpline can read. For a Delhi construction worker the case summary and the pay-is-stuck sheet also show the minimum wage check, and the case summary adds a photo page from photos kept on the phone.
- A minimum wage check for Delhi construction: the worker's day rate against the Delhi Labour Department's order of 15 Apr 2025 (₹710 unskilled, ₹784 semi-skilled, ₹862 skilled a day), the gap per day and the total shortfall since 1 Apr 2025, with a note that a newer order may have come out.
- A co-worker link: a co-worker opens a private page, sees the days the worker says they worked, and answers yes or no with a name. The first answer is kept, and a yes prints in the co-worker column of the Self Declaration.
- Speaker buttons on answers, read-backs and balance cards. Cards are read aloud in the agent's voice (Anu) or in Sarvam's voices, and the phone's voice is the last step.
- A Sarvam mic that turns speech into text for the eight languages the voice agent cannot hear. The worker reads the text and taps send.
- A Verify page that checks the record's chain on the server and shows a short code that can be read aloud.

The record is append-only and hash-chained. A fix, a removal and an Undo are new entries that point at the old one, so a changed entry stays visible next to its replacement. The app works in 23 languages. Hindi, English and Tamil are checked by native speakers, and the rest are marked as unchecked translations. Daymark prepares the papers. It files nothing, moves no money and gives no advice on claims.

The live app is a PWA built to run on a cheap phone: an offline banner, hand entries kept on the phone until the network returns, an optional PIN lock for a shared phone, and a restore code for a lost one.

## Why voice

The worker can say a whole week, two people and an advance in one sentence, in ten seconds, in the words they already use. Writing the same record is slow and, for many workers, out of reach. Voice also suits the way the days are remembered: at night, from memory, with corrections halfway through ("700, no, 800").

The hard part of voice is trust. A wrong amount saved from a misheard sentence is worse than no record. So the voice flow is built around the read-back: the agent listens and talks, and code decides what is saved. A worker who cannot read still gets a mic in the middle of the dock, icons with words and sound, and a speaker button on every answer.

## Impact in India

Informal workers have the least paperwork and the most to lose from a missing day or a disputed amount. A record they keep themselves, in their own language and on a phone they already own, helps in three places:

- For a welfare board, the worker arrives with each employer, the days, the sites and the late-logged entries already set out, instead of one employer and a memory.
- For pay, the worker can state a balance and the days behind it, and the employer can answer the same week's account with one tap.
- For help, numbers to call and a case summary are one tap away. The app says plainly that it is not an official document and that it sends nothing to anyone unless the worker shares it.

Scale, stated as plan and not as result: the engine is one codebase, and each state and each kind of work is a pack of data. Construction and gig packs both work end to end today. Exact board packs come state by state, starting with Bihar, Maharashtra and Karnataka. Bihar's construction board tendered worker help centres in 12 cities in July 2026, each to draft wage complaints, which is the kind of helper Daymark's record can feed. The same agent can take WhatsApp and a phone line later, and helpers such as unions and NGOs can reach many workers at once. At the usage we assume, one active worker costs about ₹284 a month in ElevenLabs and Anthropic fees, with hosting not counted (prices checked 27 Nov 2026).

What is not done: a feature phone cannot use it yet, the minimum wage check covers Delhi only, and 20 of the 23 languages still need a native speaker's review. The deck lists every pain point we audited, 21 covered, 11 partly and 1 gap, with the gap named.

## Tech stack

- **App:** Next.js 16, React 19, TypeScript, a PWA with a hand-written service worker. Icons are Phosphor. The voice screen has a three.js orb.
- **Voice and chat:** one ElevenLabs agent with Claude as its model (Claude Haiku 5.5 answers, Claude Sonnet 5.5 is the backup). ElevenLabs runs the agent and needs one key. The agent lives in the repo as code (`pnpm agent:sync`), with 27 client tools and 13 procedures, and speaks as Anu, a warm natural Hindi voice. ElevenLabs keeps no voice recording and holds no memory.
- **Second provider, optional:** Sarvam (Bulbul v4 Flash and Saaras v4) reads cards aloud in nine languages first and hears eight chat-only languages. Without its key the app falls back to ElevenLabs and the browser voice. Daily caps limit both providers, and a restore code is never sent to either.
- **Data:** Drizzle ORM on Postgres (Neon) in production and on PGlite, an embedded Postgres, when no database URL is set. Entries are append-only, enforced by a database trigger, and hash-chained. Entry photos stay on the phone, outside the chain.
- **Hosting:** Vercel, with functions in Singapore. Pages answer in 230 to 390 ms from India. Firewall rules, not application code, limit restore-code guessing (5 a minute per IP) and API writes (120 a minute per IP).
- **Run it with no keys:** `docker compose up` starts the app and Postgres, with two demo workers. Without a key, Talk says so and hand entry still saves.
- **Checks:** typecheck, lint and build on every push, and Docker compose in CI on x86 and ARM, with a 6 step smoke test (a new worker saves a day, the chain verifies, and an employer answers a hisaab once).

## Links

- Live app: https://daymark-jade-five.vercel.app
- GitHub: https://github.com/vedant-achh/daymark
- 3-minute screen recording: [OWNER TO ADD after recording, public YouTube link; script in `docs/submission/video-script.md`]
- Pitch deck (PDF): `docs/submission/deck/daymark-deck.pdf`

## How did you use Wispr Flow to build?

[OWNER TO CONFIRM] The repo does not show how Wispr Flow was used while building Daymark, so no claim is written here. The Round 1 notes in `docs/round1/` carry the dashboard's own heading, "dictate through Wispr Flow", but a heading is not evidence of use.

Suggested line, to keep only if it is true: "I dictated the Round 1 idea, prompt and impact notes with Wispr Flow, and spoke most of my instructions to Claude Code with it during the build."

If Wispr Flow was not used, say so plainly and use the space for what the build did use: Claude Code for the code, and an ElevenLabs agent with Claude inside for the voice. Sarvam adds read-aloud voices and a mic for eight more languages.
