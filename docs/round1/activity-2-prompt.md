# Activity 2: Prompt (dictate through Wispr Flow, target 800 words)

Build "Daymark", a voice-first PWA in Next.js and TypeScript that lets an informal worker in India keep their own record of days worked, agreed rates, advances and payments by speaking Hindi or Hinglish. It remembers each worker's context, serves several channels from one engine, and with consent feeds an insights and training engine. It must run in Chrome on a cheap Android phone.

Target users
- Construction workers, often migrants in Delhi, who read little and are paid by a thekedar in cash or UPI.
- Domestic workers, who log only exceptions: leave, advances, salary dates.
- Later: farm, brick kiln and home-based piece workers.
- Staff at NGOs, helplines and labour departments, who see only anonymised totals.

Core journey
1. The worker taps the mic and says: "Aaj Sharma ji ki site pe 9 se 6 kaam kiya, 700 roz tay hai, 500 advance liya." A week works too: "Somvar se Shanivaar Sharma ji ke yahan, main aur meri biwi dono, poora din" becomes one record per person per day.
2. Wispr Flow's Voice Interface API transcribes 16 kHz WAV, with the worker's memory as context. A Hindi fallback uses the same transcribe() function.
3. An LLM with a strict JSON schema returns typed events: work_day (employer, people, date words, full or half day, hours), rate_agreed, advance, payment, correction, query. Each field carries its source words, which code checks against the transcript. Code, not the LLM, turns words into dates, rupees and hours. A new rate applies from that day on.
4. Code checks the events, and again at save: no future dates, amounts in the usual range, no day logged twice. If something is missing, the app asks one short question ("Kis thekedar ke yahan?") with known employers as buttons.
5. Code, never the LLM, writes and speaks the Hindi read-back: "Aaj, Sharma ji, poora din, 700 rupaye. Advance 500. Sahi hai?"
6. The mic opens only after the read-back ends. The entry is saved only on "haan" (Devanagari or Latin script) or the green tick, tied to that read-back. A bare "ha" in noise counts as unclear; "nahi" asks "Kya galat hai?"
7. Entries are append-only and hash-chained (audio hash, transcript, JSON, both timestamps), so any change shows. A correction points to the entry it fixes.

Memory
- Short-term: the open question, the pending draft and the last three turns, so "nahi, 700" fixes the right entry.
- Long-term: employer aliases, sites, rates, usual hours and past corrections, built only from confirmed entries, so "aaj bhi kal jaisa" is a full entry.
- Anything filled from memory is read back with its source: "700, pichhli baar jaisa. Sahi?"

Asking by voice
"Sharma ji pe kitna baaki?" is answered from the ledger, spoken, with one big number on screen. If "hisaab poora" is logged while money is still owed, the app first asks "Koi payment darj karna bhool gaye?", then states the gap.

Screens
1. Home: mic, a card per employer with the balance ("Sharma ji: ₹4,200 baaki"), 90-day ring.
2. Weekly hisaab: every Saturday, one tap sends it to the worker's own WhatsApp.
3. A shared UPI screenshot logs a payment after a read-back.
4. 90-day page: construction days in the last 12 months, with a printable statement labelled as a record the worker kept.
5. Insights (staff only): rates by area, payment delays, unpaid amounts, edit rate by dialect and cost per entry, each figure backed by at least 5 workers.

Channels
One engine takes audio, text or an image and returns events and a read-back. The PWA comes first; WhatsApp voice notes, a missed-call line and NGO-assisted logging reuse it later.

Insights and training engine
Log every step and compute edit rate, latency and cost by dialect and provider. With a separate opt-in, confirmed entries train dialect speech models and a small model for routine entries.

Cost
Code answers "haan", "nahi", "kal jaisa" and balance questions without the LLM. Cache the static prompt, keep output terse and play fixed phrases from audio files.

Consent and privacy
A spoken Hindi notice names every service that hears the audio. Record-keeping, anonymised statistics and voice training are separate switches.

Languages, noise, connectivity
Hindi and Hinglish first, with Bhojpuri, Magahi and Rajasthani accents, number words (sawa, dedh, dhai, paune) and relative dates (kal, parson, pichhle Somvar). Use noise suppression, a 28-second cap and a sound meter. Save each clip to IndexedDB first; a client ID stops duplicates. Offline, say "Aawaz save ho gayi, network aate hi hisaab ban jayega" and notify when the read-back is ready.

Done means
On a real Android phone, a worker logs a week in one sentence, corrects it, asks for a balance, shares the weekly hisaab and opens the 90-day statement by voice. Insights shows edit rate and cost per entry.
