# Worker pain points: what Daymark solves, half solves and misses

Audit date: 28 November 2026, about 38 hours before the feature freeze (3 pm IST, 30 Nov). It covers two workers: Ramesh, a mason in Delhi on the construction pack, and Selvi, a delivery rider on the gig pack. Two features added on 28 Nov are treated as planned: B22 (a play button on each spoken entry, and the clips in the export) and answer cards (code-written cards for balance, days, entries, schemes and help, each citing the entries behind its numbers and carrying next-step chips).

How to read the sources. Paths are under `docs/`. Short names: `spec` is `superpowers/specs/2026-11-27-daymark-round2-design.md`; `VPS` is `research/voice-problem-space.md`; `DR` is `research/domain-rules.md`; `PA` is `research/round2-prior-art-and-adoption.md`; `OR` is `research/round2-official-routes.md`. A number after a colon is a line. Where a row rests on a source the research marks unverified or secondary, the row says so. Evidence for gig workers is thin (VPS:83, VPS:338), so Selvi's rows lean on the official rules in OR.

Coverage rule, used once for every row:
- **Covered:** a Built feature (B-number, or B22 and answer cards as planned) handles it end to end.
- **Partly:** a Built feature handles it with a named remainder, or the rest sits in the cut order (spec:1207-1216).
- **Gap:** only a Finale or Roadmap item (F or R number) addresses it, or nothing does.

## 1. Pain points

| # | Pain point | Who | Source | What Daymark does | Coverage |
|---|---|---|---|---|---|
| 1 | The board form is a Hindi-only scan with 12 fields and six mandatory uploads, filled under the worker's own login | Construction | OR:32, OR:97-106 | B11 tracker, B12 copy sheet and pages to sign, fields tagged by source | Covered |
| 2 | The 90 days are spread over several contractors, but the portal form holds only the last employer | Construction | OR:108, DR:253 | B12 Self Declaration lists every employer with phone, sites, dates and late-logged days | Covered |
| 3 | Contractors decline to sign for a short job or from compliance fears | Construction | PA:47, PA:245 | B12 "who will sign" and the Self Declaration; F4 and F12 would add a second voice | Partly |
| 4 | Boards are moving to checks by someone else (phone calls, video), so a log the worker kept alone may not change a decision | Construction | PA:219, PA:263-267, spec:71 | Co-worker references on the employer screen and in the Self Declaration; B4 server time, receipt code, late label | Covered |
| 5 | Labour-chowk workers need a union the board accepts, and no list of such unions was found | Construction | OR:278, spec:163 | Pack names no union and tells the worker to ask; F1 helper mode later | Partly |
| 6 | Forgets days, logs from memory at night (closest evidence: field reps filling reports at 7 pm; vendor source) | Both | VPS:75, spec:77 | B2 ranges and "kal jaisa", B4 late label after 7 days, catch-up procedure (spec:882) | Covered |
| 7 | Cannot tell what a contractor owes after advances and rate changes | Construction | DR:93, PA:73 | B7 balance with "how this was worked out", B8 settlement check, answer cards | Covered |
| 8 | The worker's account and the contractor's register differ when a dispute starts | Construction | PA:73 | B4 sealed record, B13 case summary with receipt codes | Covered |
| 9 | A wage claim needs contractor phone, site, rate, register photos and co-worker names | Construction | DR:93 | B13 case summary holds employer, sites, dates, rate, payments and co-worker references; photos are still not kept | Partly |
| 10 | Does not know whom to call, and the route differs for central and state work | Both | DR:90, DR:261-263 | Help asks central or state first, then lists every number, with tap to call (B13) | Covered |
| 11 | Reads little: about 20.1% of Bihar's migrant workers are illiterate (tender, opened) | Both | PA:131, spec:131 | Mic in the dock, icon plus word plus sound, speaker button on every agent message (spec:486, spec:735) | Covered |
| 12 | Speaks Hindi mixed with English; dictation tools rewrite words and drop "not" | Both | VPS:17, VPS:50-58 | B3 read-back written by code, numbers checked by code, save only on the worker's own yes | Covered |
| 13 | Speaks one of the eight languages the agent cannot hear | Both | spec:1062 | Talk opens chat; screens in Claude's translation, marked unchecked (B15) | Partly |
| 14 | Script forced on the reader: Hinglish readers get Devanagari (a user complaint) | Both | VPS:56 | A Roman letters option for Hindi in Settings | Covered |
| 15 | Has a feature phone, not a smartphone: 10.6% to 24.4% of phone owners, by group | Both | PA:111, PA:38 | F3 phone line, Finale only | Gap |
| 16 | Shares or borrows a phone: about 28% of rural women use a phone that counts as someone else's | Both | PA:115, spec:79 | Optional PIN lock and hide amounts in Settings; the restore code is the way back | Covered |
| 17 | Phone lost, replaced, or browser data cleared: the record is cut off | Both | spec:387, spec:303 | Restore code, the way back after a lost phone or cleared browser data; printable record export (B16) | Covered |
| 18 | Slow or no signal on site (thin evidence; planned in the stack notes) | Both | spec:412, spec:952, `research/stack-decision.md:162` | Offline banner and slow-network messages; the offline outbox queues entries and syncs them | Covered |
| 19 | Fear of officials and tracking (a board tender asks centres to capture biometrics and trace movement) and of the contractor seeing the record | Both | PA:248, PA:246, spec:82, spec:156 | Record goes nowhere unless shared; a "stays in your own account, goes nowhere unless you share it" line on the board screens; consent and Privacy screens | Covered |
| 20 | Middlemen and unions charge for registration or the 90-day page | Construction | PA:229-232, PA:266 | Pack fills the union's page to speed its part; F1 helper mode later | Partly |
| 21 | Must appear in person with originals and pay cash | Construction | OR:70-71, OR:112 | B12 prints what to bring and where to go; the visit itself cannot be removed | Partly |
| 22 | Forms and portal keep changing (form printed 2013, new portal with video planned) | Construction | OR:62, OR:119, spec:139 | "As of" line on every pack page and in the deck | Covered |
| 23 | Registration lapses: 7.3% of Delhi's registered workers had renewed (CAG, as of 14 Jul 2020) | Construction | PA:237 | B11 shows the renewal date; the renewal reminder button is built but shows only once a renewal date is recorded; payday reminders are F5, Finale only | Partly |
| 24 | Does not know which schemes to check (e-Shram, PM-SYM, board health cover) | Both | DR:125-139, DR:69 | `check_scheme` for the board, answer cards for schemes; e-Shram helper is F9, Finale only | Partly |
| 25 | Gig: needs a day count of their own, because the platform reports it (90 aggregator-days, or 120 across several, last financial year) | Gig | OR:187-206, spec:119 | B14 tracker per platform, current year plus last year as logged, with a note on the rule | Covered |
| 26 | Gig: payout and deduction disputes need per-trip earnings and the reason for each deduction | Gig | OR:218, OR:224 | B14 row records whether anything was earned; B2 has a deduction kind; no per-day amount per platform | Partly |
| 27 | Gig: platform terms are rarely in a language the worker understands (1 of 12 platforms; unverified) | Gig | VPS:83 | The chat explains pasted platform terms simply, in the worker's language, and says it is not advice | Covered |
| 28 | Wants their own voice kept with the entry | Both | DR:176-180, spec:299 | B22 as planned (play button on each entry); the voice is not kept, by design, for privacy | Partly |
| 29 | A record the worker made is not an official document, and if a case reaches court the electronic-record schedule asks for device details and a hash statement | Both | DR:153-178 | B4 hash chain, B21 documents; record details section at the end of the full record and the case summary (chain head, entry count, first and last times, app version, device) | Covered |
| 30 | Cannot check pay against the notified minimum (Delhi's current order could not be verified) | Construction | DR:97-119, DR:111 | Minimum wage check on the employer page, the stuck sheet and the case summary: the worker's day rate against the Delhi order of 15 Apr 2025 (in force from 1 Apr 2025) for their level of work, as a stated difference with the order linked and an out-of-date note; code in lib/engine/min-wage.ts, shown for Delhi only | Covered |
| 31 | Injury, threat or distress on site needs a help number, not a refusal | Both | spec:909-910 | Guardrails left open, `get_help` carries Tele-MANAS and helplines | Covered |
| 32 | Keeping up the habit for weeks (unproven abroad; the pilot measures it) | Both | spec:77, spec:87, PA:83 | B2 one sentence a week, late label, catch-up; weekly calendar reminder (.ics) from home | Covered |
| 33 | First-time smartphone user: basic digital skills are low among casual workers (secondary, unverified) | Both | PA:133 | B1 voice-led first run with a guided first entry; about ten steps before it | Partly |

Count: 21 covered, 11 partly, 1 gap (33 rows).

## 2. Ease of use for this worker

### 2a. The spec's rules against ten conditions

| Condition | What the spec already does | Gap | Spec line to change |
|---|---|---|---|
| Low literacy | Mic in the middle of the dock, icon plus word plus sound, speaker button on every agent message, consent read aloud (spec:486, 735, 337) | One word carries two meanings: बाकी means owed (spec:439) and also days left on Home (spec:344). A tick beside "90 / 90" reads as a pass mark to someone who can't read the label (spec:507, 561). Answer cards add citation text with no spoken form | spec:344 and 439: say "84 / 90 दिन" with no "left" count. spec:507, 561: drop the tick. spec:486: add "an answer card has a speaker button and shows its citations as tappable rows" |
| Hindi first, other languages | Hindi, English and Tamil checked; 20 languages marked as Claude's translation; consent shows checked Hindi and English text under unchecked ones (spec:420, 1058-1062) | No Roman-script switch for Hinglish readers though the design system plans one (`design/design-system.md:83`); yes and no words per language still need a native speaker (`research/languages-and-voice-providers.md:93`) | spec:385: add "script: Devanagari or Roman" to Settings |
| One hand | Dock in the bottom third, 96 px mic, 64 px tick, no holds (spec:319, 486, `design/design-system.md:91`) | Back (spec:321) and Everything (spec:344) sit in the top bar, out of thumb reach, and Everything is the only way to Log, Employers, Board and Documents without the agent | spec:321: on every screen but Home, repeat Back and Everything in a row above the dock |
| Noise | Typing offered for a noisy site (spec:694); captions and a code-written card on screen; the read-back can't pass as a yes if it leaks into the mic (spec:830) | Nothing notices a loud site. The research notes input volume rises with site noise (`research/elevenlabs-agent-states.md:181`) but no state uses it | spec:949-955 (agent states): add a "noisy" state after two failed answers, with a chip that opens chat |
| Bright sun | Light theme first, WCAG AA contrast (spec:492, `design/design-system.md:13`) | AA is an indoor floor. The DayStrip marks are 6 by 28 px and the hairline is `#dce0e5` on `#f7f9fc` (`design/design-system.md:322`), which nearly vanish in glare | spec:492: set text to 7:1 and borders and DayStrip marks to 3:1 in the light theme |
| Cheap Android phone | No WebGL, `LazyMotion`, smooth scroll only for a mouse (spec:655, 1082); one Android test phone (spec:495) | No size or speed budget. Fonts for 23 languages, many copied-in motion parts (spec:650-662) and a WebRTC call on one low-end phone are unmeasured. Reduced motion follows only the phone's own setting | spec:495 and 1082: load only the chosen language's font; add a bundle-size check to CI; cut animation when `deviceMemory` is 2 or less |
| Slow or no network | Skeletons, "एक पल…" at 4 s, "नेटवर्क धीमा है" at 15 s with Cancel, an offline banner (spec:410, 412) | Hand entry works with no keys, yet saving waits for the network and nothing queues, so an entry made in a basement is lost if the app closes | spec:412: keep unsaved cards and hand entries on the phone and send them when the network returns (F7 slice) |
| Shared phone | Prototype: anyone holding it can open the record (spec:79); F11 adds PIN, switcher and hidden amounts, and nothing plays aloud by default in shared mode (spec:297) | Read-backs aloud are on by default, so amounts and names are spoken in front of the household; B22's play button plays the worker's voice for whoever taps it | spec:385: ask "read-backs aloud?" in first run; spec:297: hide the B22 player behind the PIN |
| Fear of officials | Record goes nowhere unless shared (spec:82); consent itemised (spec:1124); the false-information warning is read aloud (spec:369) | The review also says the board may phone the listed numbers, and no screen says in plain words that Daymark reports nothing to anyone | spec:367 and 369: add "आपकी अनुमति के बिना यह किसी को नहीं दिखता" (no one sees this without your permission) |
| First-time smartphone use | Voice-led first run, mic primer before the browser asks, guided first entry, install offer last (spec:219, 337) | Ten steps before the first entry; iPhone install is spoken steps with the share icon (spec:402); clearing browser data loses the record (spec:387) | spec:337: ask name, state and city when the board pack first needs them (spec:256 already keeps answers in the profile) |

### 2b. Lines the new features and the wording rule change

Wording rule: no screen tells a worker they meet a condition or will be given something, and counts are stated against thresholds.

| Spec or research line | Issue | Change |
|---|---|---|
| spec:248 "an eligibility checklist"; `DR:284` "may be eligible" | Reads as a verdict on the worker | Name it "the board's conditions", list each as a count against its threshold (age 18 to 60, 84 of 90 days), end with "confirm at the CSC, the board or 14434" (DR:285) |
| spec:507, 561 `90 / 90 दिन ✓` | A tick at the threshold reads as a pass | Plain "90 / 90 दिन" |
| spec:366 gig note "यह गिनती अगले साल काम आएगी" | Promises a use the rules only make a floor for (OR:201) | "नियम पिछले वित्त वर्ष की गिनती देखता है" (the rule looks at the last financial year's count) |
| spec:378 imports the footer from `DR:280` | That footer uses three of the banned words in a negated sentence | Keep the first two sentences ("a record you kept yourself; you can show it to the labour office, a helpline or the board") and end with "यह सरकारी दस्तावेज़ नहीं है" (this is not a government document) |
| Answer cards (new) | Two kinds of card now exist: action cards that wait for a yes (spec:978) and answer cards that don't. The one-open-card rule and suggestion chips (spec:733) must not treat an answer card as open | spec:978: only action cards open for an answer; spec:733: chips on an answer card are plain taps. A scheme answer card states counts, names the official conditions, and never says whether the worker meets them |
| B22, spec:230, 299, 908 | Each says the worker's own recording waits for F13 | Move F13 into B22 and list the clip in B4's entry hash (DR:176) |
| B22, spec:1086, 1097 | "The record holds no audio" and "no storage token needed" | Store each clip (about 30 s, capped) as a database column. That keeps the no-key start and adds no blob provider |
| B22, spec:1124, 1129-1132, 386 | The consent notice and Privacy list services but not the voice clip; one switch only, while `DR:217` asks for a separate "save recordings" toggle | Add "your voice clip, kept with the entry, deleted with the account" to the notice; add a second switch on Privacy; note that the clip may catch a bystander's voice (DR:180) |
| B22, spec:387, 388 | Export is PDF and CSV; delete removes conversations only | Export a ZIP of clips with a hash manifest; delete removes clips |
| B22, spec:297 | Shared mode plays nothing aloud by default | The play button stays a tap and moves behind the PIN |
| B22, spec:299 | "Untested: whether a second recorder works next to the SDK" (`research/round2-provider-checks.md:163`) | A 20-minute spike on the phone before building the player |

## 3. The top 8 gaps, ranked by impact per hour

Hours are for one slice of a planned feature, not the whole feature. None needs a new provider. The first four fit in about 3 hours.

| Rank | Gap | Smallest change | Hours | Touches | Why it matters |
|---|---|---|---|---|---|
| 1 | Wording rule and low-literacy confusion on the board count | Plain "84 / 90 दिन" with no tick and no "left" count; rename the checklist; soften the gig note; replace the document footer; give scheme answer cards a counts-against-thresholds template (table 2b) | 1.0 | Home, Board, Documents, answer cards | Ramesh reads a tick at 90 as "approved" and Selvi reads "next year" as a promise, and both break the owner's hard rule |
| 2 | Fear of officials and of the contractor | One line on Board pack, the Self Declaration review and first run: no one sees this without your permission, and Daymark sends nothing to a board | 0.5 | Board pack, Self Declaration review, first run | Ramesh is asked to review a page that says the board may phone his employers, and nothing tells him the app tells no one |
| 3 | Bright sun | Raise light-theme text to 7:1 and DayStrip marks and borders to 3:1; widen the marks to 8 px | 0.75 | Design tokens, DayStrip, every screen | Ramesh checks his 90 days outdoors at noon, when thin pale marks vanish |
| 4 | Noisy site | After two failed answers, show a chip "आसपास शोर है, लिखकर बताएँ" that opens chat with the open card | 0.75 | AgentSheet states, `answer_card` | Ramesh's yes on a loud site is misheard, and today he keeps repeating it |
| 5 | B22 contradicts four spec places | Store clips in the database, itemise the clip in the consent notice, add the second switch, delete and export the clips, hash the clip into the entry (table 2b) | 1.5 on top of B22 | Privacy, consent notice, entry sheet, export | Ramesh and Selvi are told one thing about their voice while the app keeps another |
| 6 | Phone lost or browser data cleared | Show a restore code once after the first entry; first run accepts it; never print it | 1.5 | First run, Privacy, record | Ramesh's 90 days are gone when his phone breaks, and phones break |
| 7 | Contractor will not sign and the board wants someone else's check | Per employer, an optional "worked alongside" list of two co-workers' names and phones, listed on the Self Declaration for the board to phone if it chooses | 1.25 | Employer screen, Self Declaration, B12 | Ramesh's short jobs leave no signer, and a peer reference is the cheapest check the research found (PA:49) |
| 8 | No signal on site | Keep unsaved hand entries and cards in the phone's storage, label them "saved on phone", send when online | 2.0 | Hand entry, Home banner, F7 slice | Selvi and Ramesh lose an entry if the network drops and the app closes, and the research gives no site signal figure, so this is the least certain of the eight |

Next in line, not in the eight: hide amounts and read-backs-off at first run, from F11 (1.0); a Roman-script switch for Hindi, Claude-transliterated at build time (1.0; a transliteration service would need a new provider); Back and Everything above the dock (1.0); a per-language font and size check (1.25); an optional amount per platform per day for Selvi's payout disputes (1.0). The feature-phone line (F3) needs a new provider (telephony) and is too large for the freeze. A notified-minimum comparison should wait until an official order is opened (DR:111).

## 4. Lines for the deck's problem slides

1. The 90-day document is where registration breaks: Delhi's online form records only the last employer's days, and employers may decline to confirm a short job or from compliance fears. (OR:108; PA:47, Indus Action brief, opened.)
2. Delhi's board could supply complete records for 1.98 lakh of the 6.96 lakh workers it called registered, and 7.3% of its registered workers had renewed as of 14 July 2020, against 74% nationally. (CAG Report No. 2 of 2025, in PA:216 and PA:237, opened.)
3. About 20.1% of Bihar's migrant workers are illiterate (board tender, 23 July 2026), and 48.4% of rural women own a phone while 76.3% used one in the past three months (NSO telecom survey 2025). (PA:131, PA:107-115, both opened.)
