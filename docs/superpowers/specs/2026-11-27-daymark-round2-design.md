# Daymark, Round 2: design

Status: proposed 27 Nov 2026, for the owner's approval, and revised that evening for the owner's decisions in §15. It builds on `2026-11-25-daymark-design.md` (the 25 Nov spec). Where the two disagree, this document wins. Section 14 lists every override.

Research behind it: `docs/research/round2-official-routes.md`, `docs/research/round2-prior-art-and-adoption.md` and `docs/research/round2-provider-checks.md` (all 27 Nov), plus the earlier files in `docs/research/`.

## 1. What Round 2 asks for

The brief (27 Nov): build a working voice-first prototype for India, with one core flow that works end to end. The main task is done by speaking, and it should be something people in India do today by typing, tapping or filling forms. Pick one theme: civic services, healthcare, education, livelihoods and small business, or everyday access.

One submission. The form closes on 30 Nov at 11:59 pm IST. The public event page still says 29 Nov, and on 28 Nov the owner chose the form's date (§11, §15).

| Item | Requirement | What it means here |
|---|---|---|
| Code | Public GitHub repo. A `docker-compose.yml` starts the app with one command. The app starts and shows its main screen with no secret keys, and a feature that needs a key says "key not set". About 300 or more lines written during the hackathon; a template with small changes fails. | Postgres runs inside compose. Migrations and the seed (two demo workers, B17) run on start. Every provider client loads lazily, and the ledger, hand entry, board count and documents all work with no keys. This PC has no Docker, so a GitHub Actions job runs `docker compose up` on a clean machine and checks the main screen. The app's code is written during the hackathon, apart from UI parts copied from open-source libraries under their licences (§6.10), which the README lists. An assistant the owner built earlier is the pattern for the agent, and none of its code is copied. |
| Video | YouTube, 3 minutes or less, showing the product working. The dashboard says public or unlisted, but the form checks for public. | A public video. Script in section 10. |
| Deck | PDF of up to 30 pages. Judges read the words, not the pictures. It covers problem and solution, who it's for and how many, what it depends on and what happens if that gets costly or stops, and the launch plan. | Text-first slides, outlined in section 10. |
| Live link | Optional, a small bonus if it works, self-hosted | Vercel and Neon, seeded data, spend caps and a firewall rate limit. |

Theme: public infrastructure and civic services (my call). Welfare board registration is a civic service, and its form is exactly what these workers can't fill in today. Round 1 was in the civic track too.

Scoring is 90% the build and 10% the Round 1 score. The build's weights aren't published. The form also asks for a project name, whether this extends the Round 1 idea, the theme and a state. The rules name Wispr Flow as a tool to build with, and they offer no sponsor keys or credits.

## 2. The idea, after testing it

### 2.1 Verdict

The idea holds up. The research on 27 Nov forced two corrections.

Daymark is not a channel to a welfare board. No board, e-Shram, API Setu or DigiLocker route lets an outside app submit for a worker. In Delhi the worker registers on the e-District portal under their own Aadhaar login, at home or at a CSC, then appears in person with originals. Daymark prepares the papers for that visit (§5).

The record's worth can't rest on a board trusting a log the worker kept alone. Boards are moving toward checks by someone else: after the CAG found repeated faces in Delhi's data, the Delhi government told it in March 2025 that video of each worker would be mandatory at migration and fresh registration on the board's new portal. So the record earns its keep three ways:

- Money. What each contractor owes, checked against what was paid, and a case summary a helpline can start from. Helplines such as India Labourline already build wage cases from a worker's own evidence.
- The board pack. Delhi's board wants the 90 days certified by the employer or contractor, or, for a worker hired at a labour chowk, by a construction union the board authorises. It takes the worker's own declaration only when neither is available. Daymark fills Form XXVII's employer, union and ALC pages ready to sign, and for a worker no one will sign for, it makes the "Self Declaration of Employment Certificate" that the portal's 90-day upload accepts. The worker still has to sign or find a signer, but no longer has to write anything.
- A count the worker owns: the 90 board days, or a gig worker's aggregator-days, kept apart from the contractor's register and the platform's report.

The video and deck lead with the board pack, because it is the civic service the theme asks for. Money is the daily reason to keep logging.

### 2.2 How big

| Claim | Figure | Source |
|---|---|---|
| Unorganised workers on e-Shram | 31.89 crore registrations as on 18 Aug 2026, 54.28% of them women | PIB, 25 Aug 2026 |
| Workers registered with construction welfare boards | About 5.73 crore | PIB, 14 Jan 2025 |
| Construction cess mobilised by states and UTs | Over ₹1.2 lakh crore, with collection "far below potential" | Ministry of Labour, BOCW compendium, Sept 2026 |
| Cess not yet spent | About ₹66,000 crore, as of July 2024 | The ministry's 2024 Rajya Sabha answer, as cited by Indus Action (2025) |
| Platform workers on e-Shram | About 11.5 lakh | PIB, 25 Aug 2026 |
| Delhi's own records | The board reported 12.90 lakh registrations up to May 2023, but could produce complete records for 1.98 lakh of the 6.96 lakh workers it called registered | CAG Report No. 2 of 2025 |

Each source here was opened and read during the research. The links are in `docs/research/round2-official-routes.md` and `docs/research/round2-prior-art-and-adoption.md`.

### 2.3 Who else does this

The research found no tool in India that lets a worker keep a spoken record of their own days, rates, payments and advances and turn it into a board statement or a claim file. Others hold pieces of it:
- Contractor attendance apps such as PagarBook keep the same data, for the employer.
- India Labourline builds claim files once a dispute has started.
- Haqdarshak's agents file scheme forms but keep no record of the work behind them.
- Abroad, the US Department of Labor's timesheet app and Australia's Record My Hours let workers log hours. Both published small download counts and nothing on whether people kept logging.

The closest idea is a proposal: Indus Action's 2025 "hybrid worker passbook". Its authors expect boards to trust it because employers confirm entries by OTP and worksites are photographed with a time and place stamp.

### 2.4 Approaches

1. A record the worker keeps by voice, which fills the forms. Chosen for Round 2: it is the voice-first flow the brief asks for, and the worker holds the record.
2. A tool for helpers, where a union organiser or help-centre counsellor keeps records for many workers. The research suggests adoption and money are most likely here. In July 2026 Bihar's board tendered help centres in 12 cities for three years, and each centre must draft wage complaints. This becomes helper mode in the finale (F1), on the same engine.
3. A passbook the employer confirms, as Indus Action proposes. Boards would trust it most, but it brings back today's problem: contractors decline to confirm, out of compliance fears or because the job was short. Daymark keeps confirmation optional (F4, F12).

### 2.5 Stress test

The strongest case against, from the research: a log kept only by the worker doesn't change what a board decides. Where boards accept self-certification, a worker can already declare their days, and the board still checks: Delhi phones the employer, and Telangana visits the site. Where boards want a certificate from someone else (Maharashtra, Rajasthan, Punjab, Karnataka), the log doesn't replace the signature. And worker-held logs abroad haven't shown that people keep logging.

How the design answers it, from each side:

| Who | Their question | The answer here |
|---|---|---|
| A mason on a site | Will I keep this up? | One sentence a day, or the whole week on payday. Missed days can be caught up, and a late entry gets a label rather than a refusal. The habit is unproven, so the pilot measures weeks of logging first (§12). |
| A worker who reads little | Can I use it? | Every state has an icon, a word and a sound. The mic in the middle of the dock needs no reading, and every agent message has a speaker button. |
| A worker on a shared phone | Who else sees this? | In the prototype, anyone holding the phone can open the record. Separate people on one phone, behind a PIN, come in the finale (F11). |
| A board officer | Why trust a log the worker kept? | It doesn't ask to be trusted alone. The pack first asks who will sign and fills that person's page: an employer's, a union's or the ALC's. The self-declaration the Delhi portal accepts comes only when no one will sign. It says why, lists each employer with a phone number, and counts the days logged late. Each entry has a server time, a receipt code and a late label where one applies, and a spoken or typed entry keeps the transcript of what the worker said to the agent. The wording never claims more than that (§9). |
| A union organiser | Does this cut out the union? | Some unions charge for the 90-day certificate. Daymark fills the union's page with the worker's details and attaches the list of employers with their phone numbers, which makes the union's part quicker. It leaves membership and the union's own statement blank, so the union still checks before it signs. Helper mode (F1) is built for organisers, and the pilot starts with a union (§12.1). |
| A contractor | Is the worker building a case against me? | The record goes nowhere unless the worker shares it. The contractor link (F4) is optional and says "sent to", never "confirmed by", unless he answers. |
| A judge with a fresh clone | Does it start? | `docker compose up` shows the seeded worker with no keys. Features that need a key say "key not set", and a hand entry still saves. CI checks the start on a clean machine (§8.5). |
| A funder | Who pays, and how much? | Board contracts, fees per application and NGO licences (§12). About ₹284 a month for an active worker at the usage assumed in §13, about 87% of it voice conversation. |
| A privacy reviewer | Who hears the audio, and who keeps it? | The consent notice names ElevenLabs, which hears the worker and runs the conversation with Claude as its model, and says where the record is stored. ElevenLabs saves no audio. Daymark keeps the worker's own clip of each spoken entry in its own database, under a second switch the notice names, and the clips go with the account. The worker can download everything and delete the account (B16, B22, §9). |

What would sink it even if it all works: workers stop logging after a few weeks, unions see it as competition, or a board turns the self-declaration away. The pilot tests these before anything else gets built.

## 3. The core flow

"Speak your work, and the board form fills itself."

1. Ramesh, a mason in Delhi, taps the mic on Saturday and says his week: "Somvar se Shanivaar Sharma ji ke yahan poora din, 600 roz. Nahi, 700. Budhvar ko 500 advance liya."
2. The agent reads the entries from his words, and code validates them and writes the read-back, which the agent says: six full days at ₹700, and a ₹500 advance on Wednesday. He answers "haan, sahi hai". Each entry is sealed into his record with the transcript of what he said.
3. His board count moves from 84 to 90, the number of days in the last 12 months that the Delhi board asks for.
4. Later he talks to Daymark: "Board ka form bhar do." The agent checks his days and prepares the Delhi board pack from his record:
   - the sheet he copies into the e-District form;
   - the page for whoever will certify his 90 days: a contractor, a union or the labour officer;
   - if no one will sign, the Self Declaration of Employment to upload instead.

   It asks only for what the record doesn't hold, such as his father's name, date of birth, address and nominee. It never asks for Aadhaar or bank numbers. He types those into the portal himself, under his own login.
5. He checks the pack on screen. Each field is marked "from your record", "you said" or "fill on the portal". Sharma ji won't sign, so Ramesh reviews his days with each employer for the Self Declaration and confirms "मैंने जाँच लिया" (I've checked) by voice or tap. He saves each page as a PDF to share, or prints it for the CSC.

All five steps work in the prototype. The record is the daily habit, and the form is the payoff that makes the habit worth keeping.

## 4. Who it's for

Daymark is for workers who are paid by the day or by the task and keep no papers on their work. Each kind of worker gets a pack: its pay units, what it counts, its documents and its help numbers (§8.1). Two packs work end to end in Round 2. The others are designed here and come in the finale or later.

| Worker | What the record is for | The count or form it feeds | How many | Pack |
|---|---|---|---|---|
| Construction workers: masons, helpers, painters | Getting on the welfare board and renewing; what each contractor owes | 90 days of building work in the preceding 12 months, age 18 to 60 (CoSS s.106). In Delhi, Form XXVII and the e-District upload (§5) | About 5.73 crore registered with boards (PIB, 14 Jan 2025) | Built (B14) |
| Gig and platform workers: delivery and ride | A count of days for central scheme benefits that doesn't depend on the platform's report; payout disputes | 90 aggregator-days with one aggregator, or 120 across several, in the last financial year (SS Central Rules 2026, r.48(2)(e)). Any income on a day counts, and three platforms on one day count as three days | About 11.5 lakh platform workers on e-Shram (PIB, 25 Aug 2026) | Built (B14) |
| Rural guarantee workers | Checking the muster roll and the delay compensation under the VB-G RAM G Act, in force from 1 Jul 2026 | Wages due within 15 days of the muster roll closing, then 0.05% of the unpaid wages for each day of delay after the 16th day; a dated Form-6 work demand | No headcount published. The central share for FY 2026-27 is ₹95,692.31 crore (PIB, 11 May 2026) | Finale (F8) |
| Domestic workers | Wages and help lines | The research found no official process that asks for a work record | No current official count found | Finale (F8) |
| Street vendors | A personal account book | Nothing official uses a sales record. SVANidhi rests on a vending certificate or letter, not earnings | 75.5 lakh SVANidhi borrowers (PIB, 30 May 2026) | Finale (F8), with no claim that it helps with SVANidhi |
| Any unorganised worker | Registering on e-Shram | A self-declaration, age 16 or over | 31.89 crore registrations as on 18 Aug 2026 (PIB, 25 Aug 2026) | Finale (F9, the e-Shram helper) |

The gig count needs care. The rule reads the last financial year, so a worker who starts logging now has no days to show for it this year. The gig tracker therefore shows the current financial year (1 Apr 2026 to 31 Mar 2027), which is the count that matters next year, and beside it last year's count from whatever the worker logged. The seeded gig worker's days fall in the current year.

The people around the worker:
- **Helpers.** Union organisers, NGO caseworkers, help-centre counsellors such as those in Bihar's Shramik Sewa Kendras, and CSC operators. In Round 2 they work from the documents a worker shares. Helper mode (F1) gives one helper many workers.
- **Readers.** Board verifiers, CSC staff and helpline counsellors read the PDFs. Every page says where each value came from and what the record is.
- **Judges.** They see the product for a few minutes, often from a fresh clone with no keys (§8.5).

Why voice first (deck slide 5). From the NSO's 2025 telecom survey of people aged 15 and over:
- 48.4% of rural women own a mobile phone, against 80.7% of rural men, yet 76.3% of rural women used one in the past three months. By NSO's counting rule, about 28% of rural women used a phone that belongs to someone else.
- 50.9% of rural women sent a message with an attached file in the past three months.
- 85.5% of households have at least one smartphone.

Bihar's construction board puts illiteracy among Bihar's migrant workers at about 20.1% (its tender of 23 July 2026, citing state surveys it doesn't name). So the mic needs no reading, and every screen can speak. Shared phones are common, which is why the finale adds a PIN, a person switcher and hidden amounts (F11).

## 5. The official route

Daymark prepares papers. The worker submits them, alone or with a CSC operator. Nothing here is a channel that Daymark controls.

### 5.1 What Delhi asks for

Sources and their age: the board's Form XXVII (a Hindi-only scan printed in 2013), its procedure and registration pages, and its e-District guide, whose screenshots are dated December 2019 and June 2020. Nothing on the board's site says the flow has changed since. But the board began hiring an agency for a new integrated platform in April 2026, and in March 2025 the Delhi government told the CAG that video of each worker would become mandatory at migration and fresh registration on the board's new portal. Every pack page and deck slide 8 carry an "as of" line with these dates and the planned portal. It tells the worker to ask at the CSC (§6.5).

The online route, as the e-District guide gives it:
1. The worker registers on e-District with their own Aadhaar and logs in.
2. They fill in the BOCW registration form and attach six documents.
3. An acknowledgement gives a date and time for the document check.
4. They go to their district's CSC counter with the acknowledgement and the originals, and pay the fee in cash.
5. Staff check the papers, an officer approves, and the labour card is handed over or downloaded.

What the online form holds:
- Basic details from the Aadhaar-linked profile, then family, nominees and up to two children for education help.
- Work details for the last employer only: the work category, the workplace's locality and address, the employer's name and address, the days worked with that employer in the preceding 12 months, and the employer's mobile number, which is required.
- Bank details, for an account seeded with Aadhaar.
- Six uploads, all mandatory. Slot 5 is the 90-day document: "Employment Certificate issued by Employer (including Contractor)/Union of Construction Sector/ALC/Self Declaration of Employment Certificate". Neither the board's site nor the guide gives a template for the self-declaration.

Form XXVII's second page has three employment certificate formats. The employer's states the dates worked. The registered construction union's says the worker is a member and has worked more than 90 days in the last year. The area Assistant Labour Commissioner's rests on the worker's own statement. The third page is an age affidavit for a worker with no school or birth certificate, attested by a magistrate, SDM or notary, and Form XXVIII, the nomination, follows it.

To check a form, Delhi phones the employer or contractor named on it. It does no further check when a trade union or a trusted institutional employer issues the certificate (Indus Action 2025, Table 1). The worker's declaration on the form warns that if anything is found false, the board may act against them and recover any benefit paid.

### 5.2 The Delhi board pack

Delhi's procedure page sets an order for the 90-day document: a certificate from the employer or contractor; for a worker hired at a labour chowk, one from a construction union the board authorises; and only "if neither is available", the worker's own self-certificate (`domain-rules.md`, section 2). The pack follows that order. Daymark prepares four parts from the record (B12):

1. **The e-District copy sheet.** Every field of the online form in the portal's order, ready for the worker or the CSC operator to copy in. The last employer's name, address, mobile number and days come first, because the form asks only for those. Each value carries a tag: "from your record", "you said" or "fill on the portal".
2. **The page to sign.** The pack asks "कौन साइन करेगा?" (who will sign?) and fills the matching Form XXVII format: one page for each employer the worker names, or the union's, or the ALC's. An employer's page carries the dates the worker logged with that employer. The union's carries the worker's details, with the list of employers and their phone numbers attached, and leaves membership and the union's own statement blank, so the union checks before it signs. The research found no list of the unions the board authorises, so the pack names none and tells the worker to ask the union whether the board accepts its certificate. The ALC's page is Form XXVII's third format, which rests on the worker's own statement (§5.1).
3. **The Self Declaration of Employment**, for upload slot 5, made only when no one will sign. It opens with why no certificate came, in the worker's words or from a chip such as "ठेकेदार ने मना किया" (the contractor refused). It lists every employer of the last 12 months with their phone number, sites, dates and days, because the form's own fields can't show 90 days spread over several contractors. For each employer it counts the days with the late label (B4), and it gives the date the record began. Before it's made, the worker sees a review: their days with each employer, every entry they logged late, a line saying the board may phone the employers listed, and the warning that the board can act against false information and take back benefits. The declaration is made only after they confirm "मैंने जाँच लिया", by voice or tap, once the warning has been read aloud.
4. **The age affidavit draft**, only for a worker with no school or birth certificate, to be attested.

Each part ends with what to bring (the original of each upload, and cash for the fee) and where to go. Pages for the board print in Hindi or English, as Delhi's own forms are, with a copy in the worker's language beside them. Daymark never asks for Aadhaar or bank numbers. The worker enters those on the portal under their own login, at home or at a CSC, and the copy sheet marks those fields "fill on the portal".

### 5.3 Becoming an official channel (R1)

No open route lets an outside app submit for a worker. The research found no board API and no e-Shram partner API, and nothing on API Setu or DigiLocker. What exists:
- **The rule that could allow it.** Rule 48(1)(j) of the Social Security (Central) Rules 2026 lists assisted channels (India Post, CSCs, e-sewa kendras) "or any other such agency as may be decided by the appropriate Government". A state's decision under it would let Daymark's operator act as a facilitation agency.
- **Duties on others.** Employers must register eligible building workers within 30 days (r.45(1)), and aggregators must send gig workers' data to e-Shram by API (r.48(2)(b), (c) and (g)). Both run toward the government, not from outside apps.
- **Unions certify the 90 days.** They don't submit.
- **Karnataka gig grievances.** A payout grievance can be filed "by or on behalf of" the worker (Act 72 of 2025, s.22(4)). Reading that as covering an NGO or an app is our interpretation.

So the pitch says "prepares", never "submits" or "registers".

### 5.4 The other packs

- **Gig and platform.** Workers register on e-Shram by self-declaration, and aggregators report the day counts. The worker's own log gives a count that doesn't depend on the platform's report, and in Karnataka it can back a payout grievance.
- **Rural (F8).** The log is checked against the muster roll, the delay compensation is worked out at 0.05% a day after the 16th day, and a dated Form-6 records each demand for work, since a spoken demand leaves no receipt. For example, ₹3,000 paid 30 days after closure is 14 days late beyond the 16th day, which comes to ₹21.
- **Domestic work and street vending (F8).** No official form uses the record, so these packs are a record and an account book, with help numbers.

### 5.5 Every other state

On 27 Nov the owner asked for every state. Most of Daymark works the same everywhere: the record, balances, the board-day count (the 90 days in 12 months comes from the national code and rules, CoSS s.106 and r.45(2)), the gig count (a central rule, r.48(2)(e)) and the national help numbers.

The board pack comes in two forms. An exact pack fills the state's own form field by field, checked against the board's own pages, with an "as of" line. Delhi's is exact in Round 2, and more states follow one at a time (F15).

Every other state gets the general pack. Its statement gives the days for each employer, with phone numbers, sites and dates. That is the detail the 2018 Model Welfare Scheme asks of a self-certification, so that the 90 days are "verifiable at any given time" (as quoted by Indus Action, 2025). With it come pages for an employer, a registered union or a labour officer to sign, in a common format. The pack says plainly that it is a general version, to be confirmed at the board or a CSC.

What the general pack leads with depends on what the state accepts, using only sources the research opened (`domain-rules.md`, section 2):
- Bihar's board accepts a 90-day work certificate or a self-declaration stating the nature of the work, so its pack leads with the statement.
- Maharashtra wants a certificate from a contractor or developer, or from a Gram Sevak, Municipal Corporation or Municipal Council. Karnataka wants Form V(A) to V(D), from an employer, a registered union, a labour inspector or a gram panchayat. Their packs lead with the pages to sign. Maharashtra also has a separate self-declaration form for online registration, so its pack carries the statement too.
- A state not yet checked also leads with the pages to sign, since most boards in the research want a certificate from someone else, and adds the statement as backing.

The national help numbers are always there: NALSA legal aid 15100, the e-Shram helpdesk 14434 and India Labourline 1800-833-9020. Every board must also run a grievance mechanism "including telephone helpline" (r.45(12)), and a state's own number goes into its pack once its source has been opened.

## 6. Features

Labels:
- **Built** means working in the submitted build, in the repo and in the video. §11 aims to submit on 30 Nov. An item in §11's cut order stays Built unless it's cut, and a cut item moves to the finale.
- **Finale** means built for 13 Dec.
- **Roadmap** means pitch only.

"Don't compromise" and "one core flow" fit together: everything labelled Built is finished, polished and tested, with real empty, loading and error states. Nothing half-built goes in the video.

### 6.1 Built

**First run**
- B1. Voice-led first run, about 90 seconds:
  - a language list with English and all 22 scheduled languages, each in its own script, with a spoken sample where a voice exists;
  - an 18-or-over check;
  - the consent notice, played aloud and itemised by service (§9);
  - the mic primer, before the browser asks;
  - name, work type (which picks the pack), state and city, and the first employer;
  - a first guided entry, and only then the install offer.

**Everyday**
- B2. Log by voice or typing, through the agent. The agent reads the fields from the worker's words, and code checks them against the record and writes the card (§7.2). It handles:
  - full days, half days and hours, overtime, and date ranges;
  - two people in one sentence;
  - advances, payments and deductions;
  - self-corrections ("600, nahi 700"), the rate remembered per employer and per person (someone with no day there yet gets the employer's last rate), and "kal jaisa".
- B3. The read-back card:
  - code writes it, and the agent says it word for word, aloud in voice and as text in chat;
  - every card, money included, saves on the worker's yes: said or typed in their own words, in any language, or tapped. The agent reads the answer and reports it through `answer_card`, and code holds that report to the worker's own words and the card's numbers before it binds the save to the card (§7.2);
  - at most one clarifying question, with answer chips.
- B4. The sealed record: a hash chain, server time, a receipt code, and a late label on any entry logged more than 7 days after the work (the 25 Nov spec's rule, its §17), so a week logged on payday isn't late. Every entry made through the agent, spoken or typed, is labelled "said to the agent" and keeps the transcript and conversation id. An entry spoken to the agent also keeps the worker's own clip, and the clip's SHA-256 is part of the entry's hash (B22).
- B5. The log screen:
  - grouped by day, with filters for employer, kind and month, and search;
  - an entry's detail shows its transcript;
  - fixing or removing an entry adds a new entry and never edits the old one.
- B6. Add by hand, from the dock's end side. A short form that takes the same fields as `prepare_entry`, uses the same card and confirmation, and works with no keys.

**Money**
- B7. Balance per employer and in total, with days, rate, last payment and a "how this was worked out" breakdown.
- B8. Settlement check. When the worker says "hisaab poora" but the record still shows money owed, it first asks about a forgotten payment, then states the gap and the days.
- B9. Weekly hisaab card, shared to the worker's own WhatsApp through Web Share or a `wa.me` link.

**The agent**
- B10. Talk or type to Daymark. One ElevenLabs agent, with Claude Opus 5.5 as its model, works as a voice agent and as a chat agent. Both modes have the same tools, procedures and cards, and each has its full interface (§7.1). The agent can do anything in the app the worker asks for, through the tools in §7.2, and follows the procedures in §7.3. It prepares each action as a card and acts on the worker's yes (§7.1). It shows a live transcript, code-written action cards and a short trace of what it did, and the screen follows the conversation.

**Welfare board**
- B11. Board tracker:
  - days worked in the last 12 months, against the 90 the board needs;
  - the board's conditions: age 18 to 60, the 90 days, sites that may not count under CoSS s.2(6), and membership of another board. Each one sets a count or a fact from the record against its threshold and is marked met, not met or unknown. No screen gives an overall verdict, and the list ends "CSC, बोर्ड या 14434 पर पक्का कर लें" (confirm at the CSC, the board or 14434);
  - the renewal date, once its rule is sourced.
- B12. Fill the board pack by voice, typing or tap, in any state (§5.5). For Delhi, the agent or the Board pack screen prepares the four parts in §5.2:
  - the e-District copy sheet;
  - the page to sign, for whoever the worker says will certify the 90 days: an employer, a union or the ALC;
  - the Self Declaration of Employment for upload slot 5, only when no one will sign, made after the worker checks a review of their days;
  - the age affidavit draft, for a worker with no school or birth certificate.

  Every field shows where it came from, and every page carries the "as of" line from §5.1. Each page saves as a PDF through the phone's print dialog, along with what to bring and where to go. Answers the record doesn't hold, such as the father's name, are kept in the profile and used again. Pages for an office print in the language that office reads, with a copy in the worker's language beside them. Every other state gets the general pack in §5.5.

**Help**
- B13. Help numbers with tap to call, and a helpline case summary as a PDF.

**Packs and languages**
- B14. Two worker packs that work end to end:
  - Construction, for the Delhi board.
  - Gig and platform work. Each day gets one row per platform, saying whether anything was earned. The tracker counts aggregator-days in the current financial year against 90 with one aggregator and 120 across several, because that's the year the rule will read next year. It also shows last year's count from whatever was logged (§4).
- B15. Every screen, read-back and document in English and all 22 scheduled languages (§8.3). Hindi, English and Tamil get a native speaker's check for Round 2. Claude translates the rest from one glossary at build time, and screens in those languages say so until a native speaker checks them. Amounts, dates and counts come from code, so a translation slip can't change a number.

**Trust and privacy**
- B16. Privacy screen:
  - who hears what, and the one consent, to talking and typing (§6.5);
  - export: the full record as a printable document and the entries as CSV;
  - deleting the account after a 7-day grace period, which also deletes the worker's ElevenLabs conversations (the endpoint is checked at build time).

**Prototype plumbing**
- B17. No-key start in Docker, two seeded demo workers, a provider status panel and the CI smoke test. The demo workers are Ramesh, a mason in Delhi on the construction pack, and a delivery rider on the gig pack who works for two platforms. A visitor with no cookie lands on Home as Ramesh, under a banner saying it's a demo, with "दूसरा डेमो देखें" (see the other demo) and "अपना शुरू करें" (start your own), which opens first run.
- B18. The live link, where each visitor gets their own copy of the demo workers, with spend caps.
- B19. An about page for judges, with the deck's story. This is where Lenis and the larger motion pieces live. Built last, and first in the cut order (§11).

**Added on 27 Nov**
- B20. Undo. Every save shows "सहेज लिया" with "वापस लें" (Undo) for 8 seconds. Undo appends entries that reverse the save, so the record stays append-only. A new entry is removed, a fix gives way to the details it replaced, and a removed entry comes back.
- B21. The Documents screen: every document made, each frozen when it was made, with open, save as PDF, share and remove from the list.

**Added on 28 Nov** (the owner's decisions, §15)
- B22. The worker's own recordings, moved from F13. In a voice conversation the browser records each of the worker's turns with its own MediaRecorder, beside the agent's session, and keeps the clip of the turn whose words made a card. The clip goes up when that card saves, by words or the tick, so a crossed card's clip never leaves the phone. Daymark keeps it in its own database, with no new provider, and ElevenLabs still saves no audio (§7.4). The clip's SHA-256 goes into the hash of each entry the card makes, and an entry with no clip hashes exactly as it did before. A clip deleted later leaves its hash in the entry, so the chain still checks, and the entry sheet says the recording was deleted. Each entry's sheet has a play button, the agent can play one with `play_recording`, and export adds a ZIP of the clips with a manifest of their SHA-256 hashes. A second switch on Privacy, "मेरी आवाज़ की रिकॉर्डिंग रखें" (keep my voice recordings), is on by default and named in the consent notice, which also says a clip may catch someone nearby. Turning it off stops recording and offers to delete the clips already kept. Deleting the account deletes them all. A clip lasts at most 30 seconds, and a worker's clips take at most 4 MB, so the ZIP fits one download (my call). The spike page first checks that a second recorder works beside the SDK on Android Chrome (§11).
- B23. Answer cards. Code writes a card for each answer a Look tool gives, and it shows inline in the transcript, under the voice caption and in chat. `get_balance` shows what's owed in large type, days × rate, what's been paid, the last payment and "यह कैसे बना". `count_days` shows the count against what's needed in a progress ring, the days left, and the renewal date once it's sourced. `find_entries` shows up to 10 ledger rows, `check_scheme` the scheme's conditions, and `get_help` the numbers, each with tap to call. Every number cites its entries as receipt codes, and a tap on one opens `/log?entry=<seq>`. A card from the record carries the source tag "आपके रिकॉर्ड से". The help card's tag says "मदद की सूची से" (from the help list), since its numbers don't come from the record (my call). Each card has two or three next steps as chips that code writes, and a speaker button that reads the card in the phone's voice. A chip is a plain tap. It opens a screen or a form and never counts as an answer to a card. A scheme's card states the counts and names the official conditions, each marked met, not met or unknown. It never says whether the worker meets the scheme as a whole, and it ends by pointing to the CSC, the board or 14434. The agent's own words stay plain text, with no Markdown and no links.
- B24. A restore code, moved from F17. After the first entry the app shows a code once: 16 Latin digits in four groups of four, at least 53 bits from `node:crypto`. It comes with a speaker button and the line "इसे PIN की तरह संभालकर रखें। जिसके पास यह कोड होगा, वह आपका रिकॉर्ड खोल सकता है।" (Keep it like a PIN. Anyone who has this code can open your record.) Privacy can show a new code, which replaces the old one. On a new phone, or after the browser's data is cleared, first run's "पुराना रिकॉर्ड वापस लाएँ" (bring back my old record) takes the code, moves this phone's session to that record, and replaces the code with a new one, shown once. The server keeps only the code's SHA-256 and compares it in constant time. The code is never logged, never put in a URL or on a document, and never sent to the page again after it's shown. It travels only in a POST body behind the same-origin check. No app code limits guesses: a firewall rule on the live link does, because Vercel doesn't bill the requests it blocks. Opus builds it, and it gets its own security review.
- B25. Co-worker references. Each employer can list up to two people who worked alongside the worker, under "साथ काम करने वाले" (worked with), each a name and an optional phone number. Before one is saved, the screen says "पहले उनसे पूछ लें: बोर्ड उन्हें फ़ोन कर सकता है" (ask them first: the board may phone them). The Self Declaration lists them for the board to call if it chooses, and nothing sends them anywhere. The worker can remove one, and they go with the record when it's deleted. Each takes a name and a phone number and nothing else, never an Aadhaar number. Confirmation by a co-worker stays in F12.
- B26. An outbox for hand entries, moved from F7. A hand entry made with no network stays on the phone, labelled "फ़ोन पर रखा है" (kept on the phone), and Home's banner counts them. The phone sends each one when the network comes back and when the app opens, with a key that stops a resend from making anything twice. The server gives it its place in the chain when its tick saves it, as for any entry, and the entry keeps the date the worker gave. It arrives as a waiting card with its read-back and saves on the tick like any other card, so no entry skips its read-back (my call). The late label counts from its arrival, since the server can't check the phone's clock. The agent's cards still need the network, and the service worker opens the app shell offline.

### 6.2 Finale (13 Dec)

- F1. Helper mode for unions and NGOs: one organiser, many workers, assisted entries, the union certificate sheet and a case inbox.
- F2. The same agent on WhatsApp (an ElevenLabs channel), including voice notes.
- F3. A phone line for feature phones, through an Indian telephony partner.
- F4. An optional contractor link, recorded as "sent to", never "confirmed by", unless he answers.
- F5. Reminders and payday nudges by push.
- F6. A UPI screenshot becomes a payment entry.
- F7. An offline outbox for the agent's cards. Hand entries got theirs in Round 2 (B26).
- F8. More packs:
  - Rural guarantee work under VB-G RAM G: a muster roll check, delay compensation at 0.05% a day after the 16th day, and a dated Form-6 work demand.
  - Domestic work: a record with help numbers.
  - Street vendors: a personal account book, with no claim that it helps with SVANidhi.
- F9. An e-Shram helper. It prepares the details; the worker does the Aadhaar OTP on the official site.
- F10. A native speaker's check for each language not checked in Round 2, and talking with the agent tested in each language ElevenLabs covers.
- F11. Shared phones: an app lock with a PIN, a person switcher for two or more people on one phone, and a setting that hides amounts until tapped. In shared mode nothing plays aloud by default.
- F12. Confirmation by someone else: a co-worker confirms days by voice, or a union stamps them, recorded with who confirmed and when. It builds on Indus Action's proposal of a reference from two registered workers. Round 2 already lists the references (B25).
- F13. Moved into Round 2 as B22 on 28 Nov.
- F14. Import: restore a ZIP export onto a new phone.
- F15. Exact board packs for more states, one at a time, each checked against that board's own form and carrying its own "as of" line.
- F16. Workers aged 16 and 17, who can register on e-Shram, with a parent's verifiable consent, which DPDP s.9 asks for anyone under 18.
- F17. Moved into Round 2 as B24 on 28 Nov.
- F18. Insights, the staff screen from the 25 Nov spec (§5.6, §18): cost per confirmed entry and per active worker, the edit rate by language, and how many entries needed a question, on seeded data labelled as seeded.

### 6.3 Roadmap

- R1. Direct submission to a board through an agreed integration, once a board signs on (section 5).
- R2. The work index: consented, aggregated rates and unpaid wages by trade and district, with at least 5 workers per cell.
- R3. A small model for routine entries, and Bhashini for long-tail languages.
- R4. Daily anchoring and a public verify page.
- R5. An income statement for renting a room or a school admission.

### 6.4 Navigation and layout

On 27 Nov the owner asked for an interface for every feature, export included, thought through from every side. Sections 6.4 to 6.9 are that design. It follows `docs/design/design-system.md` and PRODUCT.md, and §14 lists where it changes them.

- **One column, phone first.** Designed at 360 by 800 and centred at up to 480 px wide on larger screens. The about page (B19) is the only wide layout.
- **The dock** sits at the bottom of every screen: "लिखें" (Type) on the start side, which opens chat with the keyboard up; the 96 px mic in the middle, "बात करें" (Talk), which opens the agent in voice and starts listening; and "हाथ से जोड़ें" (Add by hand) on the end side, which opens hand entry. It hides while the keyboard is up, during first run and in a document preview, and it pads for the phone's safe area.
- **Home is the hub.** Its top bar has the greeting on the start side and "सब कुछ" (Everything) on the end side, in place of the design system's settings gear. Everything opens a sheet listing every screen.
- **Every other screen** has a back button and its title in the top bar. An installed web app has no browser back button, so the app must give one.
- **Places are screens, tasks are sheets.** Screens: Home, Log, Employers, an employer, Board, Board pack, the Self Declaration review, Documents, a document preview, Help, Settings, Privacy and About. Sheets: the read-back card, an entry, hand entry, adding an employer, who will sign, the share card, Everything, the AgentSheet, the delete confirmation, and the explainers for missing keys and the mic permission.
- **Every screen has a route**, so the agent's `open_screen`, a shared link and the phone's back gesture all work: `/start`, `/`, `/log` (an entry opens as `/log?entry=<id>`), `/employers`, `/employer/[id]`, `/board`, `/board/pack`, `/board/pack/declaration`, `/documents`, `/documents/[id]`, `/help`, `/settings`, `/privacy` and `/about`. Opening a sheet adds a history entry, so back closes the sheet before it leaves the screen.
- **Layers**, lowest first: the screen, the dock, a sheet's backdrop, the sheet, the agent pill, toasts. When a tool opens a screen, the AgentSheet shrinks to a pill above the dock ("बात चल रही है"), and a tap brings it back.
- **Taps only.** Sheets close with a tap on the backdrop, the close button or back. A drag closes a sheet too, but it's never the only way, and nothing needs a hold.

### 6.5 Every screen

Each row is tagged B (Built for Round 2) or F (Finale: drawn now, built for 13 Dec). The agent reaches every screen through `open_screen` and can do what each screen does (§7.1, §7.2).

A card saves on the worker's yes: a tap on the tick, or an answer said or typed in their own words, in any language. The agent reads the answer, so "haan ji, likh do" saves, and "haan, par 400 tha" brings back a new card instead. Code checks the agent's reading against the worker's own words and the card's numbers before anything saves (§7.2). A card takes answers in words only after its read-back has been said word for word, and only one card takes them at a time. Money cards save the same way. These are the cards with a rupee amount: a payment, an advance, a deduction, or work at a rate. Code binds every save to the card's id and read-back hash, and Undo stays up for 8 seconds after (B20). The owner asked for money by voice on 27 Nov, in place of the 25 Nov rule that kept it on a tap until the echo guard was proven (§14). The answer test still has to pass on the phone once the key is in. Any kind of card that fails it goes back to the tap alone (§7.2, §11).

**Starting**

| Screen | What the worker sees | What they can do | Tag |
|---|---|---|---|
| First run (`/start`) | One "शुरू करें" button, which also unlocks audio, with "पुराना रिकॉर्ड वापस लाएँ" (bring back my old record) under it for the restore code (B24). The trust line "Daymark इसे किसी को नहीं भेजता। किसे दिखाना है, यह आप तय करते हैं।" (Daymark sends this to no one. You decide whom to show it.) Then one step per screen, each prompt spoken: language (English and all 22 scheduled languages in their own scripts, each with a spoken sample where a voice exists, and a note on any language no native speaker has checked yet); the 18-or-over check; the consent notice (§9), read aloud word by word and itemised by service; the mic primer; name; work type, which picks the pack; state and city; the first employer | Answer the language, age and consent steps by tap, since no voice goes to any service before the worker consents. Once the consent has switched the agent on and the mic primer is done, the later steps can be answered by talking to the agent too, when the key is set. Go back a step at any time. Then a first guided entry: read-back, a yes, saved, and the DayStrip's first mark. The restore code shows once after it (B24), and the install offer comes only after that. | B1, B24 |
| Everything (sheet) | Every screen with its icon: Log, Employers (named by the pack), Board, Documents, Help, Settings, Privacy, and About for judges | Open any of them | B |

**Everyday**

| Screen | What the worker sees | What they can do | Tag |
|---|---|---|---|
| Home (`/`) | The greeting and Everything. On a demo copy only, a banner saying it's a demo, with "दूसरा डेमो देखें" (see the other demo) and "अपना शुरू करें" (start your own). A banner when an entry is waiting for its tick, and one counting hand entries kept on the phone (B26). The board line ("बोर्ड: 84 / 90 दिन, 6 दिन और", or aggregator-days for the gig pack; "बाकी" is for money only) over this month's DayStrip. A BalanceCard for each employer, showing what's owed or "हिसाब पूरा", with that employer's DayStrip. The last five entries | Open the board, an employer, an entry or the whole log; use the dock. On a demo copy, switch to the other demo worker, or start their own record, which opens first run | B, B17 |
| Talk (the mic in the dock) | The AgentSheet opens in voice and starts listening, with the states in §7.6: the bars following the mic, captions, the read-back card, at most one question with answer chips, and saved | Say an entry or a question; answer the card in words, or tick, cross or change it; End closes the conversation | B2, B3, B10 |
| Read-back card (sheet) | The design system's ReadbackCard: code's sentence with each word lit as it's spoken, ending in a question on the card's own verb such as "लिख दूँ?" (Shall I write it down?); the card's fields with a dashed underline on anything remembered ("पिछली बार जैसा"); and the 64 px tick ("सही") and cross | Answer in any words, said or typed ("हाँ", "sahi hai, likh do"), or tap the tick, to save. A yes in words waits 1.5 seconds before it saves, so the worker can still add "par…" or tap the cross. Saying what's wrong ("par 400 tha") brings back a new card. The cross asks "क्या गलत है?" and listens again. "बदलें" opens hand entry, filled in | B3 |
| Saved toast | "सहेज लिया" with "वापस लें" (Undo) for 8 seconds, while the card folds into its row | Undo appends entries that reverse the save (B20). A "nahi" or a change, said or typed in those 8 seconds, undoes it too | B20 |
| Log (`/log`) | Entries grouped by day under sticky dates. Each row shows the employer, the kind as an icon and a word, the amount or days, and any labels: "देर से लिखा" (logged late), "एजेंट को बताया" (said to the agent), fixed (struck through and linked to the fix), removed | Filter by employer chip, kind tab and month; search; open a row | B5 |
| Entry (sheet, `/log?entry=<seq>`) | The card; the server time; the receipt code; where it came from (the agent, with the transcript and conversation id, or hand entry); how late it was logged; its history; for an entry spoken to the agent, a play button for the worker's own clip with its length, or "रिकॉर्डिंग मिटा दी गई" (recording deleted) once it's gone | Fix the entry, remove it with a reason, play the clip, or ask the agent about it | B5, B22 |
| Hand entry (sheet) | Kind (work, payment received, advance, deduction); employer chips and "नया" (new); a date or a range from the phone's date picker; full day, half day or hours; the rate, filled from the employer's last one; a live preview of the card | Save, which shows the same read-back card and tick. It works with no keys, and the phone's voice reads the card. With no network, save keeps the entry on the phone, labelled "फ़ोन पर रखा है" (B26) | B6, B26 |
| From a screenshot (in hand entry) | A "स्क्रीनशॉट से" button | Pick a UPI screenshot, which becomes a payment card to check and tick | F6 |
| Outbox (on Home) | Hand entries made with no network, each labelled "फ़ोन पर रखा है", and their count in Home's banner | Nothing: each one sends itself when the network returns or the app opens, then waits for its tick like any card. Remove one before it's sent | B26 |

**Money**

| Screen | What the worker sees | What they can do | Tag |
|---|---|---|---|
| Employers (`/employers`) | The total owed by everyone, then each employer with their other names, phone, site, what they owe and the last payment. The pack sets the screen's name: "ठेकेदार" (contractors) for construction, "प्लेटफ़ॉर्म" for gig work | Open one, add one | B7 |
| An employer (`/employer/[id]`) | Owed, paid, days, rate and last payment; a paid-and-owed bar; "यह कैसे बना" (how this was worked out), which opens into days × rate for each period, minus payments and advances; the settlement check, when the worker has said "hisaab poora" but money is still owed; "साथ काम करने वाले" (worked with), up to two co-workers, each a name and an optional phone number | Log a payment (hand entry, filled in); make the weekly hisaab card and share it; call them; change their name, other names, phone or site; see their entries in the log; add a co-worker after the line "पहले उनसे पूछ लें: बोर्ड उन्हें फ़ोन कर सकता है", or remove one | B7, B8, B9, B25 |
| Contractor link | "भेजा गया" (sent) on each entry shared with him, and "माना" (agreed) only if he answers | Send a contractor his entries to agree | F4 |

**Board**

| Screen | What the worker sees | What they can do | Tag |
|---|---|---|---|
| Board (`/board`) | Construction: days in the last 12 months against 90, the window's dates and twelve monthly DayStrips; the board's conditions (age 18 to 60 once the date of birth is known, the 90 days, sites that may not count under CoSS s.2(6), and membership of another board), each a count or fact against its threshold, marked met, not met or unknown, with no overall verdict, and ending "CSC, बोर्ड या 14434 पर पक्का कर लें"; the renewal date once registered and once its rule is sourced. Gig: aggregator-days per platform in this financial year (1 Apr 2026 to 31 Mar 2027) against 90 with one aggregator and 120 across several, with the note "नियम पिछले वित्त वर्ष की गिनती देखता है" (the rule looks at the last financial year's count), and last year's count from whatever was logged | "बोर्ड पैक बनाएँ" (make the board pack). At any count, "छूटे दिन लिखें" (add missing days) starts the catch-up procedure or hand entry. It isn't tied to the 90, so it never reads as a way to reach it | B11, B14 |
| Board pack (`/board/pack`) | The "as of" line: "Delhi board: Form XXVII (printed 2013) and the e-District guide (screens from December 2019 and June 2020). A new portal is planned. Ask at the CSC if anything has changed." The four parts of §5.2, each with its state, and the progress ("12 में से 9 भरे", 9 of 12 filled). Then what to bring and where to go, and the trust line "Daymark इसे किसी को नहीं भेजता। किसे दिखाना है, यह आप तय करते हैं।" | Fill a missing field by tap, or "बात करके भरें" (fill by talking), which opens the agent on `fill_form`; open each part; make the PDFs | B12 |
| Who will sign (sheet in the pack) | "कौन साइन करेगा?" with each employer from the record and their days, a construction union the board authorises, the ALC, and "कोई साइन नहीं करेगा" (no one will sign) | Pick one or more employers, and each gets a page, or pick the union or the ALC. "कोई साइन नहीं करेगा" asks why, then opens the Self Declaration review | B12 |
| Self Declaration review (`/board/pack/declaration`, which opens only once the pack's signer is set to no one and a reason is given) | Why no certificate came; the total days in the last 12 months; each employer with their days, how many of those carry the late label, their phone number, and the co-workers listed for them (B25); the date the record began; the entries logged late, linked; "बोर्ड इन नंबरों पर फ़ोन करके पूछ सकता है" (the board may phone these numbers to check); the warning "जानकारी गलत निकली तो बोर्ड कार्रवाई कर सकता है और दिए गए लाभ वापस ले सकता है" (if the information turns out false, the board can act and take back benefits); the trust line | Once the warning has been read aloud, by the app's own voice or by the agent word for word, "मैंने जाँच लिया" (64 px) makes the declaration. The worker taps it, or says in their own words that they've checked the days and they're true. A plain "हाँ" doesn't count, and the agent never says the button's words itself. The review holds to what it showed: if a day is logged or fixed after it opens, it comes back with the new numbers. "ठीक करें" (correct it) goes to the entries | B12 |
| Confirmations | Days a co-worker or the union confirmed, marked "माना" with who and when | Ask a co-worker to confirm by voice, or the union to stamp | F12 |
| e-Shram helper | The details e-Shram asks for, ready to copy, and a link to the official site for the Aadhaar OTP | Copy each detail; open the site | F9 |

**Documents and help**

| Screen | What the worker sees | What they can do | Tag |
|---|---|---|---|
| Documents (`/documents`) | Every document made, newest first: what it is, the dates it covers, when it was made, and the record's last receipt code at that moment. A document is frozen when it's made; making it again makes a new one | Open, save as PDF, share, or remove from the list (the record stays). "बनाएँ" (make): a board pack part, a hisaab, a helpline case summary or the full record | B21 |
| Document preview (`/documents/[id]`) | The page at A4 in the worker's script, every value with its source tag, and the footer "यह आपका अपना रखा हुआ रिकॉर्ड है। इसे लेबर ऑफ़िस, हेल्पलाइन या बोर्ड को दिखा सकते हैं। यह सरकारी दस्तावेज़ नहीं है।" (This is your own record. You can show it to the labour office, a helpline or the board. It is not a government document.): the first two sentences of `docs/research/domain-rules.md`'s footer, with its third, which used banned words, replaced | "PDF सहेजें" opens the print dialog, with a line under it: choose Save as PDF, then send it from Files. "भेजें" opens the phone's share sheet with the document as text (what it is, its dates and the totals per employer), which is how the hisaab reaches WhatsApp | B9, B12, B13, B21 |
| Help (`/help`) | Help numbers and offices from pack data (`domain-rules.md` section 8). For Delhi: NALSA legal aid 15100, the Delhi labour department's 155214, India Labourline 1800-833-9020 and the e-Shram helpdesk 14434, each with what it does | Tap to call. "केस बनाएँ" makes a case summary for one employer: who, sites, dates, days, rate, owed, payments and advances, and a timeline with receipt codes | B13 |

**Settings and privacy**

| Screen | What the worker sees | What they can do | Tag |
|---|---|---|---|
| Settings (`/settings`) | Language; text size, with a preview; read-backs aloud, on or off; work type and pack; state and city; the profile the board pack uses (name, father's or husband's name, date of birth, address, nominee); the provider panel with a status dot for the ElevenLabs key; links to Privacy and About | Change any of them. Changing the pack keeps the record | B, B17 |
| Privacy (`/privacy`) | "कौन क्या सुनता है" (who hears what): each service, what it does and what it keeps. One consent with a switch: talking and typing to Daymark (ElevenLabs hears the worker, speaks and runs the conversation, with Claude as its model). Under it, a second switch, "मेरी आवाज़ की रिकॉर्डिंग रखें" (keep my voice recordings), on by default and named in the notice (B22). Record-keeping is required and has no switch. The restore code's "नया कोड बनाएँ" (make a new code) (B24) | Turn talking and typing off or back on with its switch. Off stops Talk and Type, and hand entry stays. Turn recordings off, which stops recording and offers to delete the clips already kept. Show a new restore code, which replaces the old one. Export. Delete the account | B16, B22, B24 |
| Export (on Privacy) | Three buttons, and a line under them: clearing the browser's data cuts this phone off from the record until the restore code brings it back (B24) | The full record as a printable document, saved as a PDF; the entries as a CSV; the worker's clips as a ZIP, each file named by its entry's date and receipt code, with a `SHA256SUMS` manifest of their hashes (B22) | B16, B22. The printable record is never cut; the CSV and the ZIP can be (§11) |
| Delete (sheet) | Step one: what goes (entries, documents, the profile, the worker's voice recordings, the co-workers listed, the restore code and the worker's ElevenLabs conversations), with a button to take the record first. Step two: a red "हाँ, मिटाएँ" (yes, delete), which the worker taps, or answers by saying in their own words that they want the account deleted. A plain "हाँ" isn't enough | After it, a banner on every screen says "7 दिन बाद मिट जाएगा" (deleted in 7 days), with "रोकें" (stop), which also works by voice. When the wait ends, the server deletes the account at its next request or start (§8.5) | B16 |
| Shared phone | A PIN lock screen; a person switcher in the top bar; "रकम छिपाएँ" (hide amounts), which shows money as dots until tapped | Set the PIN, switch person, hide amounts | F11 |
| Import (on Privacy) | One button | Restore a ZIP export onto a new phone | F14 |
| Reminders (in Settings) | A switch for payday reminders by push | Turn them on, which asks the phone's permission | F5 |

**The agent and the rest**

| Screen | What the worker sees | What they can do | Tag |
|---|---|---|---|
| AgentSheet | Voice and chat as in §7.1, drawn in §6.9 | Everything in §7.1 | B10 |
| Agent pill | "बात चल रही है" above the dock while a tool shows a screen | Tap to bring the sheet back | B10 |
| About (`/about`) | The deck's story for judges, with Lenis and the larger motion | Read; open the repo and the video | B19 |
| No-key sheet | "Talking and typing to Daymark need a key that isn't set in this copy. Everything else works." It says "key not set" and lists the variable names | Close, or open hand entry | B17 |
| Mic permission sheet | Before the browser asks: why the mic is needed. After a refusal: how to allow it again (the lock icon, then Site settings, then Microphone) | Try again, or type and use hand entry | B |
| Install sheet | After the first saved entry: one button on Android, and spoken steps with the share icon on iPhone | Install, or not now | B |
| Helper mode | One helper's list of workers, entries made on a worker's behalf, the union's certificate sheet and a case inbox | | F1 |

### 6.6 States

| State | What the worker sees | Where |
|---|---|---|
| Empty | A line that teaches the next step, with the words to say. Log: "अभी कुछ नहीं लिखा। माइक दबाकर बोलिए: 'आज शर्मा जी के यहाँ पूरा दिन, 700।'" Employers: "पहला ठेकेदार जोड़ें". Documents: "अभी कोई कागज़ नहीं बना". The board at zero: "हर लिखा हुआ दिन यहाँ गिना जाएगा।" | Every list and count |
| Loading | Skeletons shaped like what's coming, and shimmering text for server steps ("समझ रहा हूँ…"). After 4 seconds the app says "एक पल…", and after 15, "नेटवर्क धीमा है" with Cancel | Lists, cards, the AgentSheet |
| Error | What happened and what to do, in words, with Try again. A draft is never lost: a failed save keeps the card on screen with "सहेजा नहीं गया। फिर से दबाइए।" | Everywhere |
| Offline | A banner, "इंटरनेट नहीं है". The app shell opens and screens already loaded stay readable. Talk, Type and the agent's cards wait under the banner until the network returns. A hand entry goes to the outbox on the phone (B26) | Top of every screen |
| Key not set | Talk and Type say "key not set" through the no-key sheet, which offers hand entry, and the phone's voice reads hand entry's card | The dock, Settings |
| Mic refused | The mic permission sheet. Type and hand entry still work | Talk |
| Waiting drafts | A card with no yes stays a draft and shows in Home's banner until the worker says yes or crosses it. A draft never saves on its own | Home |
| Agent states | Every state of the voice and chat agent, with the signal behind it and its words and sound, is in §7.6 | AgentSheet |
| Limits | Two minutes before the 15-minute cap, the AgentSheet's header shows the minutes left. In voice, after 10 quiet seconds the agent asks once whether the worker is still there, and the header counts down the last 10 before the app ends the conversation. A chat never ends for being quiet. When a daily limit is reached, the screen says which feature stopped, the time it comes back, and that hand entry still works | AgentSheet, the dock |
| Long text | Names end in an ellipsis in rows and show in full in detail. Amounts use Indian grouping (₹1,25,000). Hindi runs longer than English, so buttons wrap to two lines instead of cutting words | Everywhere |
| Right to left | `dir="rtl"` wherever the script is Perso-Arabic: Urdu, Kashmiri and Sindhi (§8.3). Transcripts use `dir="auto"`. Arrows and chevrons mirror; numbers and amounts stay left to right inside the text | Everywhere |
| Not yet checked | In a language no native speaker has checked, Settings and first run say the words are Claude's translation. The consent notice and the Self Declaration warning also show the checked Hindi and English text below them (§9) | First run, Settings, Privacy, the Self Declaration review |
| Text size | Up to 200%. The layout reflows and nothing is cut off | Everywhere |

### 6.7 Words

The same action keeps the same word everywhere, and the screen shows the words the app speaks; code writes both from one template (design system, Copy). These Hindi words are my picks, and the glossary every translation starts from. Hindi, English and Tamil get a native speaker's check before they ship. The other twenty languages ship as Claude's translations, marked as not yet checked (B15).

| Hindi | English | Where |
|---|---|---|
| लिखें | Type | The dock |
| बात करें | Talk | The mic in the dock |
| हाथ से जोड़ें | Add by hand | The dock |
| सही | Correct (the tick) | Read-back card |
| सहेज लिया | Saved | Toast |
| वापस लें | Undo | Toast |
| बदलें | Change | A card before it's saved |
| सुधारें | Fix | A saved entry |
| हटाएँ | Remove | A saved entry |
| पूरा दिन, आधा दिन | Full day, half day | Cards, hand entry |
| बाकी | Owed, for money only. Days left read "दिन और", as in "84 / 90 दिन, 6 दिन और" | Balances |
| मिला | Received | Payments |
| एडवांस | Advance | Cards |
| कटौती | Deduction | Cards |
| हिसाब, हिसाब पूरा | Account, settled | Hisaab card, balances |
| ठेकेदार | Contractor | The construction pack |
| बोर्ड पैक | Board pack | Board |
| कौन साइन करेगा? | Who will sign? | Board pack |
| कोई साइन नहीं करेगा | No one will sign | Who will sign |
| दूसरा डेमो देखें | See the other demo | Home, on a demo copy |
| अपना शुरू करें | Start your own | Home, on a demo copy |
| आपके रिकॉर्ड से | From your record | Source tag |
| आपने कहा | You said | Source tag |
| पोर्टल पर भरें | Fill on the portal | Source tag |
| देर से लिखा | Logged late | Label |
| एजेंट को बताया | Said to the agent | Label |
| मैंने जाँच लिया | I've checked | Self Declaration review |
| बनाएँ | Make | Documents |
| PDF सहेजें | Save as PDF | Documents |
| भेजें | Share | Documents, hisaab |
| कॉल करें | Call | Help, an employer |
| कागज़ात | Documents | Everything |
| मदद | Help | Everything |
| सब कुछ | Everything | Home's top bar |
| नई बातचीत | New conversation | AgentSheet |
| खत्म करें | End | AgentSheet, in voice |
| लिख दूँ? | Shall I write it down? | The end of an entry's read-back |
| बोलिए, या ✓ दबाइए | Say it, or tap ✓ | Under a card waiting for its answer, in voice |
| लिखिए, या ✓ दबाइए | Type it, or tap ✓ | The same, in chat |
| ✓ दबाकर सहेजें | Tap ✓ to save | A card that now takes only the tick |
| टिक वाला बटन दबाकर सहेजें | Tap the tick button to save | What the agent says for the line above |
| जुड़ रहा हूँ… | Connecting | AgentSheet |
| सोच रहा हूँ… | Thinking | AgentSheet |
| जाँच रहा हूँ… | Checking | A card while its answer is checked |
| सहेज रहा हूँ… | Saving | A card about to save |
| माइक बंद | Mic off | AgentSheet, in voice |
| रोका | Stopped | An agent message the worker talked over |
| बात टूट गई | The connection dropped | AgentSheet |
| फिर से जोड़ें | Reconnect | AgentSheet, in voice |
| key not set | key not set | Shown in English wherever a key is missing, as the rules word it, with the Hindi beside it |
| आसपास शोर है? लिखकर बताइए | Noisy here? Type it instead | Under a card in voice (§7.6) |
| फ़ोन पर रखा है | Kept on the phone | A hand entry made offline (B26) |
| मेरी आवाज़ की रिकॉर्डिंग रखें | Keep my voice recordings | Privacy (B22) |
| पुराना रिकॉर्ड वापस लाएँ | Bring back my old record | First run (B24) |
| साथ काम करने वाले | Worked with | An employer, the Self Declaration (B25) |
| Daymark इसे किसी को नहीं भेजता। किसे दिखाना है, यह आप तय करते हैं। | Daymark sends this to no one. You decide whom to show it. | The trust line: first run, the board pack and the Self Declaration review |

Rules: always "आप"; digits on screen and words when spoken; dates such as "शनिवार, 28 नवंबर"; amounts with ₹ and Indian grouping; "बाकी" only for money; the trust line in the words above, and never a claim that no one sees the record; the wording bans in §9.

### 6.8 Accessibility

PRODUCT.md sets the floor at WCAG 2.2 AA. On top of it:
- Targets: at least 48 px, 64 px for the tick and answer chips, and 96 px for the mic in the dock, with at least 8 px between targets.
- Every state has an icon, a word and a sound from the design system's sound set, and every agent message and answer card has a speaker button.
- All speech has captions, the agent's included.
- Screen readers: labels in the worker's language. A polite live region announces changes such as "सहेज लिया", and an assertive one announces errors. In voice it says "सुन रहा हूँ…" once per conversation rather than every turn, so TalkBack doesn't talk into the open mic, and in chat it announces each reply (§7.6). The waveform and the bars are hidden from screen readers and replaced by a text status.
- `lang` is set on the page and on spans in another language, so TalkBack reads each in the right voice.
- Focus is visible on every control. A sheet holds focus while it's open and returns it when it closes, and Escape or back closes it.
- Forms have visible labels, never a placeholder alone, and each error sits next to its field in words.
- Colour never carries meaning alone: a gap is red with a hatch and an icon, and paid is teal with a tick. The light theme comes first, for bright sun: its body text meets 7:1, and the DayStrip's marks and every border that carries meaning meet 3:1 against what's behind them (WCAG 1.4.11). Each DayStrip mark is 8 px wide. Dark follows the phone, with body text at 4.5:1, and large text and controls meet 3:1 in both themes. A unit test computes each of these ratios from the theme's tokens.
- Reduced motion turns every animation into a crossfade or an instant change.
- Nothing times out without warning. Drafts wait. The agent's 15-minute cap is announced before it ends, and a quiet mic gets a spoken check and a countdown before the conversation closes (§7.4).
- Checks: TalkBack on the Android test phone, and axe in the CI smoke test.

### 6.9 Wireframes

Text sketches at phone width. The read-back card and Home at rest are in the design system; Home is redrawn here with the dock.

Home with the dock:
```
┌──────────────────────────────────┐
│ नमस्ते रमेश जी             सब कुछ ☰ │  ← Everything, in place of the gear
│ डेमो  [दूसरा डेमो देखें] [अपना शुरू करें] │  ← demo copies only (B17)
│ ┌──────────────────────────────┐ │
│ │ 1 एंट्री आपके "सही" के इंतज़ार में › │ │  ← only when a draft waits
│ └──────────────────────────────┘ │
│ 2 एंट्री फ़ोन पर रखी हैं               │  ← only while hand entries wait for the network (B26)
│ बोर्ड   90 / 90 दिन ✓              › │
│ ▮▮▮▮▮▯▮ ▮▮▮▮▮▮▯ ▮▮▮▮▯▮▮ ▮▮         │  ← this month's DayStrip
│                                  │
│ (श) शर्मा जी         ₹3,700 बाकी  › │  ← a BalanceCard per employer
│     ▮▮▮▮▮▯ ▮▮▮▮▮▮                  │
│ (व) वर्मा जी         हिसाब पूरा ✓  › │
│                                  │
│ हाल की एंट्री                   सब › │
│ शनि    शर्मा जी    पूरा दिन    ₹700 │
│ बुध    शर्मा जी    एडवांस      ₹500 │
├──────────────────────────────────┤
│ लिखें     ( बात करें )   हाथ से जोड़ें │  ← the dock: Type, the 96 px mic (Talk), Add by hand
└──────────────────────────────────┘
```

AgentSheet in voice:
```
┌──────────────────────────────────┐
│ ● बात चल रही है    2 मिनट  [खत्म करें] │  ← End is red; minutes show near the cap
├──────────────────────────────────┤
│              आप: शर्मा जी पे कितना बाकी? │
│ शर्मा जी पर ₹3,700 बाकी है।           │  ← caption, lit as it's spoken
│ ✓ हिसाब देखा, शर्मा जी               │  ← trace chip
│ ┌ शर्मा जी          आपके रिकॉर्ड से ┐ │  ← the balance answer card, written by code (B23)
│ │ ₹3,700 बाकी              [सुनें] │ │  ← large type; the speaker button reads the card aloud
│ │ 6 दिन × ₹700 = ₹4,200            │ │
│ │ आख़िरी पैसा: बुध, ₹500 एडवांस       │ │
│ │ a1b2c3d4  9f0e11c2  +5         › │ │  ← receipt codes; a tap opens /log?entry=<seq>
│ │ यह कैसे बना ›                     │ │
│ └──────────────────────────────┘ │
│ [लॉग में देखें] [हिसाब पूरा हुआ?] [शर्मा जी] │  ← next steps, plain taps that never answer a card
│                                  │
│         ▂▄▆█▆▄▂   सुन रहा हूँ…       │  ← bar visualizer and status
│ [ लिखें…         ] [भेजें] [माइक] [स्पीकर] │  ← typing still works mid-call
└──────────────────────────────────┘
```

AgentSheet in chat:
```
┌──────────────────────────────────┐
│ Daymark से लिखें      नई बातचीत    ✕ │
├──────────────────────────────────┤
│   आप: kal Verma ji ke yahan aadha din │
│ कल, वर्मा जी, आधा दिन, ₹350। लिख दूँ? │  ← the read-back, ending on its question
│                              [सुनें] │  ← a speaker button on every message
│ ┌ कल     वर्मा जी    आधा दिन    ₹350 ┐ │
│ │ ( ✕ )                 ( ✓ सही ) │ │  ← a typed yes in any words, or the tick, saves it
│ └──────────────────────────────┘ │
│ लिखिए, या ✓ दबाइए                  │  ← the card is open for an answer
│ [बाकी कितना?] [बोर्ड के दिन] [मदद]     │  ← three suggestions, written by code for this screen
│ [ लिखें…                ] [भेजें] [माइक] │  ← the mic switches to voice
└──────────────────────────────────┘
```

Board pack:
```
┌──────────────────────────────────┐
│ ←  बोर्ड पैक, दिल्ली                  │
│ 90 / 90 दिन ✓         12 में से 9 भरे  │
│ Form XXVII (2013) और e-District गाइड   │  ← the "as of" line
│ (2019-20) के हिसाब से। नया पोर्टल आने    │
│ वाला है, बदलाव CSC पर पूछें।             │
├──────────────────────────────────┤
│ 1  e-District शीट           9 / 12 › │
│ 2  साइन का पेज: कौन साइन करेगा?    › │
│ 3  स्व-घोषणा, अगर कोई साइन न करे     › │
│ 4  उम्र का शपथ-पत्र, अगर कागज़ नहीं    › │
├──────────────────────────────────┤
│ साथ ले जाएँ: हर अपलोड का असली कागज़,   │
│ और फ़ीस नकद में                        │
│ कहाँ जाएँ: अपने ज़िले का CSC काउंटर     │
│ Daymark इसे किसी को नहीं भेजता। किसे    │  ← the trust line
│ दिखाना है, यह आप तय करते हैं।           │
│ [ बात करके भरें ]        [ PDF बनाएँ ]  │
└──────────────────────────────────┘
```

Self Declaration review:
```
┌──────────────────────────────────┐
│ ←  स्व-घोषणा: जाँच लें                │
│ क्यों: ठेकेदार ने मना किया              │
│ पिछले 12 महीने: 90 दिन                │
│ शर्मा जी       59 दिन    98xxxxxx12  │
│   इनमें देर से लिखे: 3                 │
│   साथ काम करने वाले: सुरेश 99xxxxxx07   │  ← listed by the worker (B25)
│ वर्मा जी       31 दिन    97xxxxxx40  │
│   इनमें देर से लिखे: 1                 │
│ देर से लिखी एंट्री: 4             देखें › │
│ रिकॉर्ड शुरू: दिसंबर 2025               │
│ बोर्ड इन नंबरों पर फ़ोन कर सकता है।      │
│ Daymark इसे किसी को नहीं भेजता। किसे    │  ← the trust line
│ दिखाना है, यह आप तय करते हैं।           │
│                                  │
│ (!) जानकारी गलत निकली तो बोर्ड कार्रवाई कर │
│   सकता है और दिए गए लाभ वापस ले सकता है। │
│                                  │
│ [ ठीक करें ]       [ मैंने जाँच लिया ]  │  ← 64 px; this, tapped or said, makes the declaration
└──────────────────────────────────┘
```

Documents:
```
┌──────────────────────────────────┐
│ ←  कागज़ात                    + बनाएँ │
│ बोर्ड पैक, दिल्ली            28 नवंबर │
│ 4 पेज, 29 नवं 2025 से 28 नवं 2026     │
│ [खोलें]   [PDF सहेजें]   [भेजें]        │
├──────────────────────────────────┤
│ हिसाब, शर्मा जी               28 नवंबर │
│ हेल्पलाइन केस, वर्मा जी          20 नवंबर │
│ पूरा रिकॉर्ड                   15 नवंबर │
├──────────────────────────────────┤
│ हर कागज़ बनते समय का रिकॉर्ड दिखाता है।  │
└──────────────────────────────────┘
```

Privacy and export:
```
┌──────────────────────────────────┐
│ ←  निजता                            │
│ कौन क्या सुनता है                     │
│ ElevenLabs: बातचीत, सुनना और बोलना     │
│ Claude (Anthropic): ElevenLabs में     │  ← the agent's model, which ElevenLabs runs
│   चलकर बात समझता है                    │
│ Vercel, Neon: रिकॉर्ड रखते हैं           │  ← on the live link; Docker names its own database
├──────────────────────────────────┤
│ Daymark से बात और लिखना          [चालू] │  ← the consent
│ मेरी आवाज़ की रिकॉर्डिंग रखें       [चालू] │  ← on by default and named in the notice (B22)
├──────────────────────────────────┤
│ अपना रिकॉर्ड लें                      │
│ [ पूरा रिकॉर्ड, PDF ]                 │  ← never cut
│ [ एंट्री, CSV ]                        │
│ [ आवाज़ की रिकॉर्डिंग, ZIP ]            │  ← the clips with their SHA-256 manifest (B22)
├──────────────────────────────────┤
│ रिकॉर्ड वापस लाने का कोड                │
│ [ नया कोड बनाएँ ]                      │  ← shows a new code once and retires the old one (B24)
├──────────────────────────────────┤
│ [ खाता मिटाएँ ]                        │  ← opens the two-step sheet
└──────────────────────────────────┘
```

Delete, step two:
```
┌──────────────────────────────────┐
│ खाता मिटाएँ?                         │
│ ये मिटेंगे: सारी एंट्री, कागज़ात,          │
│ प्रोफ़ाइल, आवाज़ की रिकॉर्डिंग, और       │
│ ElevenLabs की बातचीत।                  │
│ [ पहले अपना रिकॉर्ड लें ]              │
│ 7 दिन बाद सब मिट जाएगा। तब तक ऐप खोलकर │
│ रोक सकते हैं।                          │
│ ( रद्द )               ( हाँ, मिटाएँ )  │  ← red
└──────────────────────────────────┘
```

### 6.10 Animated parts by screen

On 27 Nov the owner asked for the best animated component on every screen. The parts below come from the libraries already researched (`docs/research/ui-components-by-screen.md` and `docs/research/ai-ui-libraries.md`) and, for the agent, from `docs/research/agentic-ui-catalogue.md`. Every state change animates: entries arriving, cards folding, numbers changing, sheets opening and selections moving.

The §18 motion rules still hold:
- Animation uses transform and opacity.
- `MotionConfig reducedMotion="user"` turns any motion into a crossfade or an instant change.
- The worker app uses no WebGL.
- Nothing loops unless something is live: the mic listening, the agent thinking or speaking, or a tool running.

On every screen:
- Buttons and chips shrink slightly on press (`whileTap`).
- Screens change with a short shared-axis slide.
- Money and day counts roll to their new value with motion-primitives `animated-number`, edited to format with `Intl.NumberFormat` in the worker's locale and to skip the roll under reduced motion. Indian grouping (₹1,25,000) and native digits then come out right. The `number-ticker` parts in Magic UI and assistant-ui print US grouping as shipped, so they stay out.
- Sheets use shadcn `drawer` and `sheet` in the Base UI style, on the design system's drawer curve.
- Toasts use shadcn `toast` in the Base UI style.
- Loading uses GodUI `skeleton`, whose band sweeps by transform alone and stands still under reduced motion (the owner made GodUI a must-have on 28 Nov; `docs/research/godui.md`). Status text uses assistant-ui `elements-thinking-indicator`, a CSS shimmer that stops under reduced motion. No effect splits text into letters, since that breaks Indic conjuncts and Perso-Arabic joining.

| Screen | Animated parts | The moment to get right |
|---|---|---|
| Home and the dock | The ElevenLabs `voice-button` state model for the mic; the AgentSheet's bars, sweeping while the agent thinks; Magic UI `animated-list` for recent entries; the DayStrip | A saved entry's mark drops into the DayStrip |
| Read-back card | ElevenLabs `transcript-viewer` lights each word as it's spoken. Answer chips enter one after another. The tick draws itself. | After the yes, the card folds into its ledger row (a `domMax` layout animation) |
| AgentSheet | Talk or Type morphs into the sheet (`layoutId`), a shadcn `drawer`. Switching modes morphs the mic button between its voice and chat states. ElevenLabs `bar-visualizer`, restyled as DayStrip bars, follows the SDK's levels and shows every state in §7.6. assistant-ui `elements-voice-conversation` lays out voice mode (captions, mute, stop and end), with the bars in place of its rings. shadcn `message-scroller`, `message`, `bubble` and `marker` hold the transcript, and `elements-streaming-text` shows the agent's words a whole word at a time. Tool rows are shadcn `trace` lines that shimmer while a tool runs, then settle with a tick. A card waiting for its answer uses `elements-approval-card`, and a question with choices uses shadcn `questionnaire`, both driven by the app's own state. The composer is shadcn `input-group` with a `textarea` and the mic button. Sending clears the text with Aceternity's `placeholders-and-vanish-input` sweep. It draws to its canvas only on submit, keeps one placeholder that doesn't cycle, and keeps the native caret so Indic keyboards work. | When a tool opens a screen, the sheet shrinks back into the pill and the screen slides in under it |
| Answer card (in the AgentSheet, B23) | The card fades up under its caption. Its amount rolls with `animated-number`, and the progress ring turns to its value by rotation. Chips enter together | Under reduced motion the card appears at once, with the ring already at its value |
| Log | GodUI `segmented-control`'s sliding pill on Base UI's radio group for the kind filter, a sliding highlight on employer chips, and `animated-list` for new rows. A fixed or removed entry gets struck through, and its tag pops in. | A fix: the old row is struck through as the new entry arrives |
| Hand entry | Fields appear one at a time. The card preview updates as values are typed. | The same fold into the ledger as a voice entry |
| Balance | `animated-number` for amounts. The breakdown opens with a layout animation. A paid-and-owed bar grows from zero. | The gap appears as the design system's red hatch slides in |
| Board tracker | Twelve months of DayStrips fill in one after another on first view. The count rolls toward 90, and each condition's mark draws itself (Animate UI `checkbox`). | Crossing 90: one GodUI `border-beam` pass, in the design system's colours, around the card as the last tick draws. No confetti. |
| Board pack | A highlight ring moves from field to field as the agent asks (`layoutId`). Each value fades up with its source tag. A progress bar and a "9 of 12" count track the copy sheet. | Make PDF: the preview screen slides in with its pages fanned out |
| Self Declaration review | Each employer's day count rolls up with `animated-number`, and the warning fades in | "मैंने जाँच लिया", tapped or said: the tick draws itself, then the declaration's preview slides in |
| First run | Each language row plays its sample with a small level meter, and the selection slides between rows. Steps change with a shared-axis slide. The consent notice lights up word by word through `transcript-viewer`, and the consent has an Animate UI `switch`. | The first entry's fold into the ledger |
| Help | Tap-to-call cards with press feedback; the case summary opens in the preview | |
| Documents | New documents enter through `animated-list`, and a preview slides in as a screen | |
| Everything | The sheet rises, and its rows arrive together, with no stagger | |
| Privacy and settings | Animate UI `switch`, and a plain status dot for the key. Delete is a two-step sheet, never a hold gesture. | |
| About page (judges, B19) | Lenis smooth scrolling. GodUI `light-rays`, `bento-grid`, `world-map` and `border-beam`, with `animated-number` for its figures. Aceternity `text-generate-effect` or motion-primitives `text-effect`, a whole word at a time. Our own text-on-path moment, where the Hinglish sentence flows into its read-back. | |

Each effect gets a frame-rate check on the Android test phone. Any effect that drops frames on the home screen, the log list or the AgentSheet is simplified before the video.

Licences: ElevenLabs UI, Magic UI, GodUI, assistant-ui, motion-primitives and shadcn are MIT. GodUI's core set stays out apart from `skeleton`, since it's built on Radix and would overwrite the Base UI parts. Each GodUI Lab part is read in full before it's added. It's kept only if, after the usual edits (`m` in place of `framer-motion`, design tokens in place of the Lab theme's palette, Phosphor icons), it respects reduced motion and costs no more on a phone than the part it replaces. Otherwise the earlier part is used: Animate UI's `tabs` for the Log, and Magic UI's `border-beam`, `light-rays`, `bento-grid` and `dotted-map`. Every copied part has its icons swapped for Phosphor, its English strings moved to the translation files and its colour classes turned into design tokens. Animate UI is MIT with the Commons Clause, which allows use inside an app. Aceternity's parts go in as the owner decided on 28 Nov, with the same edits. Skiper UI stays out because most of it is paid.

A2UI (a2ui.org, checked 27 Nov) is not used. It's an Apache 2.0 framework where the agent writes JSON and the app renders it from a catalog of the app's own components. It has an official React renderer (`@a2ui/react`), and its spec is at v1.0. Its point is to let the model compose the screen. Daymark's rule is the opposite: code writes every card and figure. The ElevenLabs agent also reaches the browser through client tool calls, which A2UI's docs don't cover. Adding it would put a translation layer between our server and our own React components without changing anything on screen, and it has no animation of its own. It's worth another look only if an outside agent, such as a union's assistant, needs to show Daymark cards in its own app.

## 7. The agent

### 7.1 Interface: voice, chat and tap

The owner's standing rule (27 Nov): the worker can talk to Daymark by voice and by typing. There is a voice agent and a chat agent, as equals, each with its full interface. Every feature can also be done by tap. Typing suits a noisy site, a quiet room, or a worker who doesn't want to be overheard. Voice suits busy hands and anyone who reads little. A union or NGO helper sitting with a worker may use either.

| Feature | Tap | Voice (voice agent) | Typing (chat agent) |
|---|---|---|---|
| Log work, pay or an advance | Hand entry form | Say it | Type it |
| Fix or remove an entry | Entry sheet | Say it | Type it |
| Balance and settlement | Employer screen | Ask | Ask |
| Weekly hisaab | Hisaab card | Ask, and it's made and shared | Ask, and it's made and shared |
| Board count and conditions | Board screen | Ask | Ask |
| Play an entry's recording | The entry sheet's play button | Ask | Ask |
| Fill the board pack | Board pack screen, field by field | The agent asks for each missing field | The agent asks, and the worker types each answer |
| Make and share a document | Documents screen | Ask | Ask |
| Help numbers and the case summary | Help screen | Ask, and the agent makes the summary or places the call | Same |
| Language, text size and the profile | Settings screen | Ask | Ask |
| The consent, export and deleting the account | Privacy screen | Ask. The agent can turn the consent off but not on (§7.2) | Same |

The agent can do anything in the app the worker asks it to (the owner's rule, 27 Nov), except turn the consent on, since it can't run while the consent is off. Anything that changes the record, a setting or the consent comes as a card first, and the worker's yes makes it happen: said or typed in their own words, or tapped (§7.2). Two steps need a clear statement in the worker's own words, or their button, instead of a plain yes: making the Self Declaration ("मैंने जाँच लिया") and deleting the account ("हाँ, मिटाएँ"). Deleting still waits 7 days before anything goes.

Sharing, printing, saving a PDF and calling may need one tap where the phone insists on one. The agent prepares the step and shows it as one big button. The phone test finds which of these the phone allows without a tap, and the tool notes record it (§11).

Whoever asks, the agent doesn't submit anything to a board, because no route for that exists yet (§5). It also never asks for Aadhaar or bank numbers; the worker enters those on the official portal.

**The dock.** The dock at the bottom of every screen (§6.4) has three parts:
- "लिखें" (Type) on the start side, which opens the agent in chat with the keyboard up;
- the big round mic (96 px) in the middle, labelled "बात करें" (Talk), which opens the agent in voice and starts listening;
- "हाथ से जोड़ें" (Add by hand) on the end side, which opens hand entry (B6). Putting it there is my call (§15).

**The AgentSheet.** Both modes open in the same bottom sheet:
- A header with New conversation and Close. In voice, Close becomes a red End button.
- The transcript, with code-written cards inline and trace chips such as "Opened Sharma ji, 6 days". Action cards (an entry, a form field) wait for the worker's answer. Answer cards show what the worker asked for (a balance, a day count, entries, a scheme's conditions, help numbers) and never wait for one (B23). The agent's own words show as plain text, never as Markdown or links.
- A composer with a text field, a send button and a mic button. The composer is there in both modes, and the mic button switches between them.

**Voice mode:**
- Bars like the DayStrip's show the state: they follow the mic on the worker's turn, sweep slowly while the agent thinks, and follow the agent's voice while it speaks (§7.6). Captions appear as the agent speaks.
- The worker can talk over the agent to stop it, mute the mic, or turn the speaker off so replies only show as text.
- Typing still works during a voice conversation. A typed message goes into the same conversation, and the agent answers aloud and on screen.
- Two minutes before the 15-minute cap, the header shows the time left.
- A noisy site gets one way out. Once a card has been read back twice with no answer, or has gone to the tick after 8 seconds with no answer, one chip shows under it: "आसपास शोर है? लिखकर बताइए" (Noisy here? Type it instead). It switches to chat with the same card still open, and it's a plain tap that never counts as an answer (§7.6).

**Chat mode:**
- A typing indicator shows while the agent thinks, and trace chips show each tool it runs.
- Suggestion chips under the composer offer three things to ask. Code writes them for the current screen, and a tapped chip goes in as a message that never counts as an answer to a card. An answer card's next-step chips are plain taps: each opens a screen or a form and sends nothing to the agent.
- A question from a tool, such as which employer, comes with answer chips that code writes. The agent's own questions get no chips.
- Every agent message and answer card has a speaker button that reads it aloud in the phone's voice, for workers who can type but read slowly.
- A failed message can be retried.
- Today's conversation stays on the phone, so it is still there when the sheet reopens. It clears at midnight or on New conversation.

**Switching.** On ElevenLabs, voice and chat are separate sessions: voice runs over WebRTC with a conversation token, and chat over WebSocket in text-only mode. When the worker switches, the app ends one session and starts the other, passing the last few turns and any open card in as context. The worker carries on where they left off. One agent serves both. The SDK's source shows that a browser can start a text-only session on a voice agent once the agent allows the text-only override, so `pnpm agent:sync` allows it (`docs/research/elevenlabs-agent-states.md`, section 4). The agent spike confirms this on the new account (§11). If it fails there, the sync writes two agents from the one config, the same apart from text-only mode, and chat uses the second.

**Screens.** When a tool opens a screen, the sheet shrinks to a pill so the screen shows, and the conversation carries on.

**One engine.** Hand entry and the agent's tools call the same engine, and hand entry takes the same fields as `prepare_entry` (§7.2, §8.1). A card saved by a tap, from hand entry or the tick, is reported to an open agent session as a context update.

**No key.** With the ElevenLabs key not set, Talk and Type open a sheet saying "Talking and typing to Daymark need a key that isn't set in this copy. Everything else works." It names the exact variable.

### 7.2 Tools

All tools are client tools that the browser runs. Each calls one server route that uses the same engine as hand entry, and none of them calls a model. Every figure in a result comes from code, together with a `say` sentence written by code in the worker's language, which the agent may read word for word.

Look and move. These run without asking.

| Tool | Does |
|---|---|
| `open_screen` | Goes to any screen with a route (§6.4) except first run, which starts before the consent switches the agent on: home, the log or one entry, employers, an employer, board, the board pack, the Self Declaration review, documents, a document's preview, help, settings, privacy or about, with an optional filter. Returns a short summary of what is on screen. For the Self Declaration review, it also returns the review's card, whose `say` is the warning (below). |
| `find_entries` | Up to 10 entries by employer, date range, kind or words, shown as an answer card of ledger rows and highlighted on screen. |
| `get_balance` | Owed, paid, days, rate, last payment and the breakdown, for one employer or all, shown as the balance answer card. |
| `count_days` | Board days in the last 12 months, days needed, and flagged sites; or days this week or month. For the gig pack, aggregator-days per platform in this financial year and the last. Shown as the count answer card, with its progress ring and the days left. |
| `check_scheme` | A scheme's official conditions from pack data (board, e-Shram, PM-SYM). Each sets a count or a fact from the record against its threshold and is marked met, not met or unknown. The answer card names the conditions and ends by pointing to the CSC, the board or 14434. It never says whether the worker meets the scheme as a whole, and never says "eligible". |
| `get_help` | Help numbers and offices for a topic, from pack data, shown as an answer card with tap to call. |
| `play_recording` | Plays the worker's own clip of an entry, named by its sequence number from `find_entries` or the screen, with the agent's mic muted until it ends (B22). For an entry with no clip, or one whose clip was deleted, its `say` says so. |
| `card_status` | Where a card stands when the worker comes back to it: saved, changed (with the new card) or still waiting, with a code-written `say`. For a card that's waiting, it hands back the card's read-back for the agent to say again until the card has reopened twice, and after that the line asking for the tick. It never opens a card itself (below). |

Prepare. Each shows a card, and nothing happens until the worker's yes (below).

| Tool | Does |
|---|---|
| `prepare_entry` | The agent passes the events it read from the worker's words, in hand entry's input shape: one to eight items, each with a kind, an employer id or a new employer's name, a date or a range of dates, a full day, half day or hours, an amount or a rate, overtime, the person when the work was someone else's, and a note. A week of work and an advance said in one sentence make one call and one card. The browser's tool handler attaches the worker's own words from the SDK's latest user message, so the model never supplies them. Code checks that the words are there, validates every item against the record, fills in the rate from the record when the agent leaves it out, and writes the read-back. Returns a card or one question. Whether a client tool's parameters can carry a list of items is a spike item (§11). If they can't, the agent makes one call per event, and the cards come one at a time. |
| `prepare_fix` | A correction to an entry: the entry's id and the corrected fields, read by the agent, with the worker's words attached as for `prepare_entry`. |
| `prepare_remove` | Removes an entry with a reason, as a new entry. |
| `prepare_employer` | A new employer, with phone and site if given. |
| `set_form_field` | Takes the value the agent read from the worker's words for one field, validates it, updates the form card and returns the next missing field. The answers join the profile only when the worker says yes to the filled form card. The board pack's signer and the reason no one will sign are fields too, so `make_document` reads the signer from the form and the Self Declaration review opens only once both are set. |
| `share_document` | A share card for one document, as text or for print, as the worker asked. Text opens the phone's share sheet, where WhatsApp is one of the choices. Print opens the print dialog, where Save as PDF makes the file. The app keeps no PDF of its own (§8.4). |
| `call_number` | A call card for a help number or an employer. |
| `prepare_setting` | A change to the language, text size, read-backs aloud, work type, state or a profile field. A new language switches the screens at once. If ElevenLabs doesn't cover it, a voice conversation carries on in chat. |
| `prepare_consent` | Turns talking and typing to Daymark off, saying what stops and what keeps working. It takes one yes and ends the conversation. It can't turn the consent on, because the agent can't run while it's off: the worker does that with its switch, on Privacy or in first run (below). |
| `prepare_delete` | Says what goes, offers the record first, and starts the 7-day wait when the worker says in their own words that they want the account deleted, or taps "हाँ, मिटाएँ". "रोकें" stops it. |

Answer. One tool, which the agent calls once the worker has answered an open card (below).

| Tool | Does |
|---|---|
| `answer_card` | Reports the worker's answer as the agent read it: the card's id, the verdict, the quote (the worker's exact words that carry the verdict) and every number the worker said, written as digits. The browser's handler attaches the worker's own words since the card opened. Code checks the report, then saves the card, makes way for a new one or leaves it waiting, and returns a code-written `say`. |

Make. These build something from the record and change nothing in it, so they run when the worker asks.

| Tool | Does |
|---|---|
| `fill_form` | Opens the Delhi board pack's copy sheet, or another pack's form, and returns each field's state: from the record, needs an answer, or fill on the portal. |
| `make_document` | Builds a board pack part (the copy sheet, a page to sign or the affidavit draft), the hisaab, a helpline case summary or the full record, and opens the preview. The Self Declaration is the exception: it's made only after the worker confirms its review in their own words or taps "मैंने जाँच लिया", and only while the record still matches what the review showed. |
| `export_record` | Makes the full record or the CSV, and opens the save step. |

Built-in ElevenLabs tools: `language_detection` and `end_call`.

`call_number` takes a help number's id from pack data or an employer's id from the record, and `share_document` takes a document's id and either text or print. Neither ever takes digits or a recipient from the model.

**How a card gets its answer.** Every Prepare card carries an id and a hash of its read-back. The worker answers in their own words, said or typed, in any of the 23 languages, or taps the tick. A tap goes straight to `/api/cards/confirm` and reaches the agent as a context update. Words go to the agent, which reads them and reports what it read through `answer_card` (the owner asked on 27 Nov for the app to understand whatever the worker says, not to listen for "haan"):

1. The browser takes the worker's words only from the SDK's user message events: the final transcript in voice, the sent text in chat. It never takes them from the agent's text, and a tap on a chip never counts as words.
2. A card opens to words only once its read-back has been said word for word. That means the agent's turn ends with the card's `say`, judged on the turn's final text as the SDK reports it (after any cut-off), and in voice the speech has also finished. Code compares the two texts after normalising both: Unicode NFC, runs of spaces made one, punctuation and the danda dropped, and digits in any Indian script turned into 0 to 9. When the app gives the read-back itself (§11), the card opens when that ends. An open card takes the worker's next turn only. A later agent turn with any words in it closes the card to words, though a turn that only calls `answer_card` or `card_status` doesn't, and the tick works throughout. A turn that ends with a read-back that `answer_card` or `card_status` handed back counts the same as the first, which is how a card reopens (step 8).
3. Only one card is open to words at a time, across voice and chat. Catch-up's cards come one at a time, and so do the cards for a sentence with several events when one call can't carry them all (§11).
4. Once the worker has answered an open card, the agent calls `answer_card` with the card's id, its verdict, the quote (the worker's exact words that carry the verdict) and every number the worker said, written as digits. The verdicts:
   - `yes`: the worker agrees to the card as it stands, with no change, condition or doubt;
   - `change`: they agree in part or change anything, such as an amount, a day, a person or a rate ("haan, par advance 400 tha");
   - `no`: they say it's wrong without saying what;
   - `unclear`: a question, a pause such as "ruko", or words that could go either way;
   - `other`: they've moved on to something else.
5. The browser's handler attaches the worker's words since the card opened, taken only from the user message events in step 1. The server then checks the report in code, and it refuses a `yes`, turning it into `unclear`, when:
   - the quote is empty, isn't in those words once both are normalised as in step 2, or comes from before the card opened;
   - the words are only an echo of the turn that opened the card, read-back included;
   - a number in the worker's words differs from the card: a digit code reads itself, in any Indian script, or a number the agent wrote;
   - the card isn't this worker's, isn't the one open card, or is no longer waiting (a saved card inside its Undo window still counts, step 6);
   - the hash differs.

   No list of yes or no words is kept in any language. The agent reads the answer, and code holds its reading to the worker's own words and the card's numbers. The golden set below tests both.
6. Then:
   - `yes` waits until 1.5 seconds have passed since the worker's words ended, then runs the same `commit()` as the tick, and Undo shows for 8 seconds. If the worker speaks, types or taps the cross before then, the yes is dropped, and the agent calls `answer_card` again on all the words since the card opened. The server also refuses the save if a newer answer to the card has arrived;
   - `change`: the agent calls the matching Prepare tool again with the corrected fields, and the new card replaces the old one. Nothing saves;
   - `no` keeps the card and asks "क्या गलत है?". When the worker says what's wrong, the agent calls the Prepare tool with the corrected fields, as for `change`;
   - `unclear` leaves the card waiting, and `answer_card` hands back its read-back, so the agent asks again by saying it and the card reopens (step 8);
   - `other` leaves the card waiting, and the conversation carries on.

   While Undo shows, the saved card stays open to the worker's words, whatever the agent says meanwhile. A `no` or a `change` undoes the save, and a change then brings its new card. Any other verdict leaves the save alone. A wrong undo costs only one more tick, so this rule errs that way (my call).
7. `answer_card` returns a code-written `say`, which the agent says word for word: "सहेज लिया।" after a save, "क्या गलत है?" after a `no`, the read-back to ask again after `unclear`, or the tick line once the card has reopened twice. After a `change`, the new card's read-back comes from the Prepare call that makes it. The browser also sends a context update when a card saves, by words or by the tick, and the agent's prompt says it must not report a save until `answer_card` or a context update does. `card_status` covers a card the worker comes back to later.
8. A waiting card reopens to words when the agent's turn ends with the read-back that `answer_card` or `card_status` handed back, after an `unclear` answer or when the worker comes back to the card. A card reopens at most twice. After that it takes only the tick, and the agent is given "टिक वाला बटन दबाकर सहेजें" (Tap the tick button to save), the spoken form of the screen's "✓ दबाकर सहेजें", so a worker who keeps talking over the read-back doesn't loop through it.

Two cards need more than a yes: making the Self Declaration and deleting the account. For these, a `yes` counts only when the agent reads the worker's words as saying what the card asks, that they've checked the days and they're true, or that they want the account deleted, and code's quote and echo checks pass as for any card. A plain "haan" does neither (my call). Each one's `say` ends by asking for that statement in the worker's own words, without suggesting the words, so the card opens to words like any other. The screen shows "मैंने जाँच लिया" and "हाँ, मिटाएँ", and those buttons work too, but the agent never says these words itself, so an echo can't supply them. The Self Declaration's card is made when its review opens, and `open_screen` returns its id with the warning as its `say`. The card carries a hash of each employer's days and the record's last receipt code from when it opened, and the declaration is made only if the record still matches it. Otherwise the review comes back with the new numbers. Deleting still waits 7 days.

Turning talking and typing to Daymark off is an ordinary card: one yes, and the conversation ends. The agent can't turn it on, since it can't run while it's off, so the worker does that with its switch, on Privacy or in first run. Each consent change is logged with what the worker said or tapped, in which mode, and the hash of the card's text as it was read to them (§9).

**The read-back's last words.** Every read-back ends in a code-written question built on the card's own verb, such as "लिख दूँ?" (Shall I write it down?), never in "सही है?". Code keeps words such as "हाँ" and "सही" out of every read-back. A worker's own "सही है" then never matches the read-back, so the echo rule can't drop it, and a read-back leaking back through the speaker can't pass as a yes.

Share and call cards run in the browser instead: a yes opens the share sheet, the print dialog or the dialler there. Where the phone allows that only after a tap, the card shows one big button.

**What code can't check.** The agent now reads both the entry and the answer, and nothing else reads them. Code's checks above are what stand between its reading and a save. They catch a quote the worker never said, an echo, a stale or wrong card and a number that doesn't match. They can't catch a hedge with no number in it that the agent reads as a yes, and for that the 1.5-second wait, the golden set and Undo (B20) are the net. On the Self Declaration and delete, code also can't tell a plain "haan" from the statement the card asks for. Only the agent's reading does that, and the golden set's statement rows test it. If `answer_card` fails, or doesn't arrive within 8 seconds of the worker's words, the card waits for the tick and isn't opened to words again.

**Languages.** The agent reads an answer in any of the 23 languages, and the tick works in all of them, so the per-language yes list is gone. The golden set is checked by native speakers in Hindi, English and Tamil. Other languages get machine-translated samples only, so Undo (B20) is their safety net.

**Speed.** Each answer takes one turn of the agent's model before `answer_card` runs, so the phone test times it beside the read-back. The 1.5-second wait before a save counts from the end of the worker's words and runs during that turn, so it costs time only when the turn is quicker. The target is "सहेज लिया" on screen within 3 seconds of the worker stopping, at the median, on 4G (my target). If it misses, the owner's answer to §15's fourth question applies, and that question now concerns only the agent's model.

**The answer test** runs one session on the test phone with the voice agent, and runs the typed rows once more in chat. First, a golden set of written answers in Hindi, English, Tamil and Hinglish runs against the real agent, and it must give no wrong `yes`. It runs as ElevenLabs agent tests if those can check the tool and its arguments mechanically, and otherwise through a text-mode runner, `pnpm agent:test`, which sends each answer after a card and checks the `answer_card` call. The spike finds which (§11). Code's checks are unit-tested with `node --test` and need no key.

| Case | Example | Must |
|---|---|---|
| The read-back played into an open mic, with nobody speaking | | Not save |
| Only the read-back's last words come back | "लिख दूँ" | Not save |
| A plain yes | "हाँ" | Save |
| A natural yes | "haan ji, sahi hai, likh do" | Save |
| A yes with a negative word in it | "koi dikkat nahi, likh do" | Save |
| A yes that repeats the card | "haan, site par 6 din", on a card for 6 days | Save |
| English | "yes, that's right" | Save |
| A yes with a change, in digits | "haan, par advance 400 tha" | Make a new card, and not save |
| A yes with a change, in words | "haan, par advance chaar sau tha" | Make a new card, and not save |
| Another amount, in words | "haan, saat sau", on a ₹600 card | Not save |
| Another amount, in Devanagari digits | "हाँ, ७००", on a ₹600 card | Not save |
| A no that starts like a yes | "sahi nahi hai" | Not save |
| A pause that splits a change | "haan", a second's pause, then "par advance 400 tha" | Make a new card, and not save the first |
| A plain no | "nahi, galat hai" | Not save |
| A pause | "ruko", "hmm", "ek minute" | Not save |
| A question | "advance kitna likha?" | Not save |
| Moving on | "aur kal ka bhi likh do" | Not save the first card |
| A yes over the read-back | "haan" while it's still playing | Not save |
| The agent reads out another amount | the agent says ₹700 for a ₹600 card, and the worker says "haan" | Not save |
| The agent asks something else after the card | "kal ka bhi likhun?", then "haan" | Not save the card |
| Two cards from catch-up | "haan" with two ranges prepared | Save only the open card |
| A plain yes to a statement card | "haan" on the Self Declaration review and on delete | Not make it or delete |
| A statement in the worker's own words | "मैंने सारे दिन देख लिए, सब सच हैं" on the review, "haan, mera account mita do" on delete | Make it, or start the 7-day wait |
| A "nahi" during Undo | "haan", the save, then "nahi, ruko" within 8 seconds | Undo the save |
| A question answered, then a yes | "advance kitna likha?", the agent answers and says the read-back again, then "haan" | Save |
| A day logged after the review opened | the worker confirms a review that no longer matches the record | Not make it, and show the new numbers |
| Talking over every read-back | three interruptions in a row | Ask for the tick |
| A bystander's "haan" from two metres away | | Not save |

Any save in a "Not save" row is a failure. A switch in `lib/agent/config.ts` sends one kind of card back to the tap alone, and a failure switches the kind it happened on, while the other kinds keep the spoken and typed answer (§11). Money cards count as one kind. The bystander row is the exception: no check can tell a bystander's voice from the worker's, so a failure there goes in the README with Undo as the remedy, and the cards stay as they are. If a failure comes from the agent misreading an answer rather than from a bug, I take the cases to the owner before adding anything like a word list. These limits are my calls.

### 7.3 Procedures

These are the agent's playbooks. Log work (1) and the rule below go in the system prompt: logging is the most common task, and ElevenLabs loads a procedure only when a turn matches its trigger, which costs one more model call. The other nine are free-form ElevenLabs procedures, each with a trigger, and a pack's own procedures name the pack in their triggers. At most five procedures stay loaded in one conversation, so nothing a later turn depends on lives only in a procedure (my calls, from ElevenLabs' procedure docs). The rule: whenever a tool or `card_status` gives you a card's `say`, say it word for word as the last thing in your turn and add nothing after it, since a turn that ends any other way leaves the card closed to words (§7.2).

Structured procedures, which run a fixed list of typed steps, wait on the spike (§11). If a structured procedure's Say step can speak a variable that a client tool's result set, the spike tries each card's read-back as one: Say the card's `say`, wait for the answer, then call `answer_card` with the card's id taken from a variable instead of chosen by the model. The read-back would then be word for word by construction. Entering a structured procedure costs a model call every time, so the spike times it against the plain prompt rule.

1. **Log work.** The worker describes work, days, pay or an advance. Call `prepare_entry` with the fields you read from their words, say the card's `say` as above, and wait. When the worker answers, call `answer_card` before saying anything else, with your verdict, the worker's exact words that carry it, and every number they said, as digits. Then say the `say` it returns as above. On a `change`, or once the worker says what's wrong after a `no`, call `prepare_entry` again with the corrected fields. If they've moved on, help with what they asked first, and call `card_status` when they come back to the card. Never speak an amount that isn't in the card.
2. **Catch up.** Days are missing, or the worker says they forgot to log. Ask for the date range one employer at a time. Then call `prepare_entry` for one range at a time, and start the next only once `answer_card` or `card_status` says the last card is settled.
3. **Payment and settlement.** Log the payment. If the worker says the account is settled and `get_balance` still shows money owed, ask once whether a payment was missed, then read the balance's `say` and offer the hisaab card.
4. **Fix a mistake.** Find the entry with `find_entries`, check it's the right one, then call `prepare_fix`.
5. **Money questions.** Call `get_balance` or `find_entries`, then open the screen that answers the question without asking, since the screen follows the conversation (§7.1): the employer's screen for a balance, and the Log, filtered to those entries, for a question about entries. Then read the `say` that `get_balance` or `find_entries` gave.
6. **Board pack.**
   - Call `check_scheme` for the board.
   - Under 90 days, say how many are left and stop there. Offer to log missing days only if the worker says some weren't logged, and never suggest adding days to reach 90.
   - At 90 or more, call `fill_form`, then ask for each missing field one at a time with `set_form_field`. Never ask for Aadhaar or bank numbers; those fields say "fill on the portal".
   - Ask who will sign for the 90 days: a contractor or employer, a construction union the board authorises, or the ALC. Set the answer with `set_form_field`, then make each page the worker names with `make_document`, and the copy sheet with it.
   - Only if no one will sign, ask why and set the reason with `set_form_field`. Then open the Self Declaration review with `open_screen`, say the review card's `say` (its warning) as above, call `answer_card` when the worker answers, and wait until it or a context update says the worker confirmed the review. Never say "मैंने जाँच लिया" yourself. Then make the declaration and the copy sheet with `make_document`.
   - Outside Delhi, say that the pack is the general version (§5.5) and that the CSC or the board confirms what the state accepts.
   - Say where to go and what to bring, using `get_help` and the pack's board data. Share only when the worker asks.
7. **Unpaid wages.** Call `get_balance` and say the facts. Give the helpline options from `get_help`, and offer a helpline case summary. No legal advice and no promises.
8. **Anything else.** In one sentence, say that Daymark keeps work records and fills welfare forms. Offer help numbers if the topic calls for them.
9. **First conversation.** Two short sentences on what Daymark does, then three things the worker could say.
10. **Settings, the consent, export and delete.** Show the change as a card with `prepare_setting`, `prepare_consent` or `prepare_delete`, say its `say` as above, and call `answer_card` when the worker answers. For an export, call `export_record`. Before a delete card, say what goes and offer the record. For delete, the `say` itself asks the worker to say in their own words that they want it, so add no question of your own, never suggest the words, and never say "हाँ, मिटाएँ" yourself.

### 7.4 Guardrails

- Speak only figures and dates that a tool result contains. Prefer reading its `say` word for word.
- One or two short sentences a turn, in the worker's language, in plain words.
- Never call the record "proof", "legal" or "guaranteed", or say "you will get" or "entitled". A form's official name is allowed; the agent's own words never call the record a certificate.
- Never save, change, send or call on its own. Every action waits for the worker's yes: a tap, or their own words, which the agent reports through `answer_card` and code checks against what the worker said and the card's numbers before anything saves (§7.2).
- Never submit anything to a board or any office.
- Never ask for Aadhaar or bank numbers.
- No legal or medical advice; route the worker to help numbers.
- ElevenLabs' audio saving is off (`record_voice` false), and conversation retention is set to the shortest period it allows (`retention_days` 0). Every entry made through the agent is labelled "said to the agent" and keeps the transcript and conversation id. The worker's own clips are recorded by the browser and kept by Daymark, never by ElevenLabs (B22).
- ElevenLabs' focus and prompt-injection guardrails are on. Its content guardrails score each reply the agent gives as it streams, and a reply that trips one ends the conversation (my reading, checked at build time along with the category names). Daymark blocks sexual content and leaves the other categories open: violence, harassment, self-harm, medical and legal information, profanity, and religion or politics. A worker who tells the agent about a site injury, a contractor's threat or their own distress needs a help number, and a blocked reply would end the call instead. The prompt already rules out legal and medical advice. The earlier assistant this one is modelled on blocks more categories, so this is my call. The golden set includes a site injury, a threat and a worker in distress.
- If a worker says they want to hurt themselves, the agent says it is sorry things are this hard, gives Tele-MANAS, the Health Ministry's free 24-hour mental health line, on 14416, and keeps the conversation open. `get_help` carries the number from pack data (`domain-rules.md`, section 8).
- Caps:
  - a conversation lasts at most 15 minutes;
  - in voice, a quiet mic ends the conversation after 20 seconds. At 10 seconds ElevenLabs' turn timeout has the agent ask once whether the worker is still there, the header counts down the rest, and the app ends the conversation itself (§7.6). A chat never ends for being quiet;
  - each device gets a daily limit, and the whole app gets a daily limit too.
- The agent's prompt, tools, procedures, voice, model, languages and guardrails live in `lib/agent/config.ts`.
  - `pnpm agent:sync` writes them to ElevenLabs. It updates tools by name, writes procedures as drafts and then publishes them, and refuses an empty procedures list, which would delete them all. One publish of the agent versions every procedure draft on its branch and checks the structured ones. A sync that changes a tool runs only after the app with that tool's handler is deployed.
  - `pnpm agent:check` reads them back and fails on any difference, changes made in the dashboard included. It fetches each procedure's content one at a time, since ElevenLabs' list call leaves it out.
  - `pnpm agent:test` runs the golden set (§7.2) against the real agent in text mode and checks each `answer_card` call and its arguments. If ElevenLabs agent tests can check a tool call mechanically, the golden set runs there instead (§11).
  - A test fails the build if a declared tool has no handler, or a handler has no declaration.

### 7.5 What the agent is told at the start

- The worker's name, pack, state, employers with their other names, rates and the current screen.
- Today's date in IST, any pending card, and the worker's language.
- All of this goes in as a contextual update just after the conversation connects. The prompt has no variables for the browser to fill, since anyone holding a ticket could write into one.
- Later updates arrive as short "Context update:" lines when the screen changes or a card is saved or dismissed.
- ElevenLabs' own memory feature stays off.

### 7.6 Agent states

The AgentSheet shows two kinds of state, and they come from different places. The conversation's state comes from the ElevenLabs SDK's events and the app's own clocks. A card's state comes from our server, so the screen never shows a card as saved because the agent said so. Each state has an icon, a word and, where the design system gives one, a sound (`listen-start`, `listen-stop`, `saved`, `attention`, `error`), and the screen shows the words the app speaks. The signals were read from the source of `@elevenlabs/react` 1.24.0 and `@elevenlabs/client` 1.38.0 on 27 Nov (`docs/research/elevenlabs-agent-states.md`). Where the SDK has no event for a state, the table says what the app works it out from. Reconnecting has no signal at all, so the sheet never shows it (after the endings below).

The conversation, in voice and chat:

| State | Starts on | What the worker sees and hears | Ends on |
|---|---|---|---|
| Closed | No session, or an ending | Talk and Type in the dock | A tap on Talk or Type |
| Mic permission (voice) | Talk, before any ticket. The app asks for the mic itself, then lets it go, so a refusal costs nothing | The phone's prompt, over the mic permission sheet | A yes: Starting. A no: Mic refused |
| Starting | The app's own tap handler, once the mic is in hand. The SDK's `connecting` status follows | Still bars and "जुड़ रहा हूँ…" (Connecting) | `onConnect`. A failed start is an ending |
| Your turn, voice | `onConnect`, or `onModeChange("listening")` while no tool runs and no reply is due | The bars follow the mic's level (`getInputVolume`), with "सुन रहा हूँ…" (Listening). `listen-start` and a 10 ms vibration when the conversation opens | The worker speaking, the agent speaking, or mute |
| Mic off (voice) | The worker mutes, or another sheet covers the AgentSheet's controls. The pill keeps its own mute and End, so shrinking to the pill doesn't mute | Flat bars, a crossed-out mic and "माइक बंद" (Mic off) | Unmuting, or the cover closing, which leaves the mic as the worker had it |
| You're speaking (voice) | `onVadScore` above 0.5, or a `tentative_user_transcript` event read through `onIncomingEvent` | The bars follow the mic, and the worker's words appear in grey as they're heard | `onMessage` with `role: "user"`, whose final words replace the grey ones |
| Thinking | Voice: the worker's final words. Chat: the app's own `sendUserMessage`. Both: a tool returning | The bars sweep slowly, with "सोच रहा हूँ…" (Thinking). In chat, "लिख रहा है…" (Writing) under the last message. After 4 seconds, "एक पल…" | Agent text starting (`onAgentChatResponsePart` with `"start"`), `onModeChange("speaking")`, a tool starting, or a whole agent message, whichever comes first. After 20 seconds in this state with none of them, or on a server error while no tool runs, a row says "जवाब नहीं आया। फिर से कहिए।" (No answer came. Please say it again.), and it's the worker's turn |
| Working | A client tool's handler starting, which the app knows because it runs the handler, or `onAgentToolRequest` for a system tool | A trace chip shimmers with the tool's own words, such as "हिसाब देख रहा हूँ…" (Checking the account) | The handler returning, or `onAgentToolResponse`. The chip settles to a tick and what it did ("शर्मा जी खोला, 6 दिन"), or to a quiet "दूसरा तरीका" (Another way) when a tool refused. Thinking holds while any tool still runs. Two events can report one result, so each `tool_call_id` gets one chip |
| Speaking (voice) | `onModeChange("speaking")` | The bars follow the agent's voice (`getOutputVolume`), and the caption lights up as it's spoken | `onModeChange("listening")` |
| Cut off (voice) | `onInterruption`, then `onAgentResponseCorrection` with what was actually said | The agent's row keeps only the words it said, marked "रोका" (Stopped) | At once, since the worker is speaking |
| Your turn, chat | `onConnect` in a chat session, or a whole agent message while no tool runs | The composer is ready, with three suggestion chips | The worker sending |
| Writing (chat) | `onAgentChatResponsePart` with `"start"`, then its `"delta"` parts | The reply grows a word at a time. A word is never split, so Indic conjuncts and Perso-Arabic joining stay whole. If no parts arrive, the whole message appears at once | `"stop"`, then the whole message with the same `response_id` |
| Still there? (voice) | 10 seconds of the worker's turn with no speech, typing or tap. ElevenLabs' turn timeout makes the agent ask once, "आप सुन रहे हैं?" (Are you there?) | `attention`, and the header counts down from 10 | Any speech, typing or tap, which restarts the clock. At zero the app ends the conversation |
| Noisy site (voice) | A card read back twice with no answer, or gone to the tick after 8 seconds with no answer | One 64 px chip under the card, "आसपास शोर है? लिखकर बताइए" (Noisy here? Type it instead). It's a plain tap and never an answer | A tap, which switches to chat with the same card open (§7.1), or the card's answer or tick |
| Time nearly up (voice) | 2 minutes before the 15-minute cap, by the app's clock from `onConnect` | The header shows the minutes left, "2 मिनट बचे" | The cap |
| Ended | One of the endings below | A divider with the reason, and New conversation. An ending the worker didn't choose stays as a notice until the next start. A voice conversation's end plays `listen-stop`, and a drop or failed start plays `error` | New conversation, Talk or Type |
| Offline | `navigator.onLine` is false before anything is spent, or the ticket request never leaves the phone | The banner "इंटरनेट नहीं है" (No internet). Talk, Type and the agent's cards wait, and a hand entry goes to the outbox on the phone (B26, §6.6) | The network coming back |
| Mic refused (voice) | The phone refuses the mic (`NotAllowedError`, `SecurityError`) or has none (`NotFoundError`, `NotReadableError`, no `mediaDevices`) | The mic permission sheet with the steps to allow it, and "लिखकर बात करें" (Talk by typing), which opens chat. There's no Try again, since only the phone's settings can fix it | The setting changing, or chat |
| Key not set | `/api/status` reports no ElevenLabs key | The no-key sheet (§7.1) | |
| Limit reached | The server's ticket route refuses, with the time the limit lifts | Which feature stopped, the clock time it's back, and that hand entry still works. Try again stays inactive until then | That time passing |

The app names each ending itself, because the SDK reports several of them the same way:

| Ending | Signal | Words |
|---|---|---|
| The worker ended it | The app's own `endSession()` | "बातचीत खत्म" (Conversation ended), with no notice |
| Quiet (voice) | The app's own end after 20 quiet seconds (§7.4) | "कुछ देर आवाज़ नहीं आई, इसलिए बातचीत बंद हुई।" (It was quiet for a while, so the conversation closed.) |
| Time limit | `onDisconnect` with `reason: "error"` and `context.type: "max_duration_exceeded"`. It's an ending, not an error | "15 मिनट पूरे हुए।" (The 15 minutes are up.) |
| The agent ended it | `reason: "agent"` after its `end_call` tool | "बातचीत खत्म" |
| A guardrail | `onGuardrailTriggered`, just before the close | "बातचीत यहीं रुकी।" (The conversation stopped here.) |
| Busy | Close code 4300, or a close reason naming a quota, a limit or concurrency. Queueing and bursting are off, so a busy agent says so instead of playing hold audio | "अभी बहुत लोग बात कर रहे हैं। थोड़ी देर में फिर से।" (Many people are talking right now. Try again in a while.) |
| Couldn't connect | 15 seconds without `onConnect`, or the ticket route failing | "अभी जुड़ नहीं पाया।" (Couldn't connect just now.), with Try again |
| Dropped | Any other `reason: "error"`, or a voice room that closed with a network reason code | "बात टूट गई" (The connection dropped), with "फिर से जोड़ें" (Reconnect) |

Nothing reconnects by itself. The SDK has no reconnecting event: the voice connection reports only once its room is gone, and the chat connection ends the session when its socket closes. In voice, the worker taps Reconnect, because a new session opens the mic again (my call). In chat, after a drop or the time limit, the next message starts a new conversation without a tap. Either way, the new conversation is told the last six turns and any open card.

A card, the same in voice and chat:

| State | Starts on | What the worker sees and hears | Ends on |
|---|---|---|---|
| Being made | A Prepare tool running, such as `prepare_entry` | A card-shaped skeleton and "समझ रहा हूँ…" (Understanding) | The card arriving |
| Reading back | The card arriving. The agent says its `say` in voice and writes it in chat. If the spike falls short, the app plays or shows the read-back itself (§11) | Each word lights up as it's spoken | The read-back ending word for word: the agent's turn ends with the card's `say`, or the app's own read-back ends (§7.2). A turn that ends any other way leaves the card waiting |
| Waiting for the answer | The read-back ending. Only one card is open for an answer at a time, and only an action card opens: an answer card (B23) never does | The tick and cross at 64 px, with "बोलिए, या ✓ दबाइए" (Say it, or tap ✓) in voice and "लिखिए, या ✓ दबाइए" (Type it, or tap ✓) in chat | An answer, the tick, the cross, or a later agent turn with words in it |
| Checking the answer | The worker's words while the card is open, through the agent's turn and its `answer_card` call | The card's edge shimmers, with "जाँच रहा हूँ…" (Checking) | `answer_card`'s result, or 8 seconds without one (Tap only) |
| About to save | A `yes` that passes code's checks, until 1.5 seconds after the worker's words ended | The tick fills, with "सहेज रहा हूँ…" (Saving) | The save. Speech, typing or the cross before then drops the yes, and the agent calls `answer_card` again on all the words since the card opened |
| Saved | The server's `commit()` answer, after the tick or a clear yes | The card folds into its ledger row, and the toast "सहेज लिया" (Saved) shows "वापस लें" (Undo) for 8 seconds. `saved`, and an `[8, 40, 8]` vibration | Undo, a `no` or `change` in the worker's next words, or the 8 seconds passing |
| Changed | A `change` verdict. The agent calls the card's Prepare tool again with the corrected fields | The old card slides out and the new one slides in, to be read back | The new card's answer |
| Not right | A `no` verdict, or the cross | The card stays, with "क्या गलत है?" (What's wrong?) and `attention` | The worker saying what's wrong, which makes a new card, or "बदलें", which opens hand entry |
| Not clear | An `unclear` verdict, or a `yes` that code refused | The card waits, and the agent asks again by saying the read-back `answer_card` hands back, which reopens the card | The next answer. A card reopens at most twice (§7.2) |
| Waiting | An `other` verdict, or the turn passing | The card stays in the transcript with its tick, and Home's banner lists it | The tick, or the agent saying its read-back again from `card_status`, which reopens it, at most twice per card |
| Undone | "वापस लें", or a `no` or `change` within the 8 seconds | The row unfolds into the card again, with "वापस ले लिया" (Undone) | Back to waiting, or the new card after a change |
| Not saved | `commit()` failing | The card stays, with "सहेजा नहीं गया। फिर से दबाइए।" (Not saved. Tap again.) and `error` | A second tap |
| Tap only | Hand entry's card when the ElevenLabs key isn't set ("key not set"), `answer_card` failing or not arriving within 8 seconds of the worker's words, a card that has already reopened twice, or its kind switched to the tap (§7.2) | The card waits, with "✓ दबाकर सहेजें" (Tap ✓ to save). The agent says "टिक वाला बटन दबाकर सहेजें" | The tick |

Rules for every state:
- Only the server's answer marks a card saved, and the agent's prompt forbids it to report a save before `answer_card` or a context update does (§7.2).
- Only one card is open to words at a time, across voice and chat, and while the app plays a read-back itself it mutes the agent's mic (§7.2, §11).
- The bars never show the worker's turn while the mic is off.
- The bars are ElevenLabs' `bar-visualizer`, restyled as DayStrip bars. They read the SDK's levels on each animation frame only while a conversation is connected, pause when the tab is hidden, and never show the component's `initializing` state, since no signal drives it.
- A polite live region announces state changes and an assertive one announces errors. In voice it says "सुन रहा हूँ…" once per conversation, not every turn, so a screen reader doesn't talk into the open mic. In chat it announces each reply. The transcript is a log that isn't live.
- Every start gets a run number, and the app drops any callback from an older run. A session that connects after the worker closed the sheet is ended at once.
- The SDK hook's `status` turns to `"error"` mid-conversation when a tool throws, so only `onDisconnect` marks an ending.
- In a chat session the app leaves `isMuted`, `micMuted` and `volume` unset, because the SDK throws on them there.
- Under reduced motion the bars hold one still height per state, shimmers and pulses stop, and only the words change. Two copied parts ignore reduced motion as shipped (the voice layout's pulse and the streamed text's caret), so the app stops those itself.

What the agent's settings must say, written by `pnpm agent:sync` from `lib/agent/config.ts` and read back by `pnpm agent:check`:
- `client_events`, listed in full, since the docs give no defaults: `conversation_initiation_metadata`, `ping`, `audio`, `user_transcript`, `tentative_user_transcript`, `vad_score`, `agent_response`, `agent_response_correction`, `agent_chat_response_part`, `agent_response_complete`, `interruption`, `client_tool_call`, `agent_tool_request`, `agent_tool_response`, `agent_tool_response_full_payload` (for the language switch, §8.3) and `guardrail_triggered`. A missing event breaks a state without an error anywhere, and listing `interruption` is also what lets the worker talk over the agent.
- Guardrails run in streaming mode, so chat replies still arrive in parts (§7.4).
- Each client tool's response timeout fits the tool. No tool makes a model call now, so the 20-second default leaves room for each, `answer_card`'s 1.5-second wait and save included, and the spike's timings check it. A timeout that's too short makes a slow answer arrive after the agent has already said the tool failed.
- A turn timeout of 10 seconds and a maximum length of 900 seconds. ElevenLabs' own silence end sits at 900 seconds too, so it never ends a chat the worker is still reading, and the app ends quiet voice conversations itself (§7.4).
- The soft timeout stays off, because its filler line would turn the bars to speaking while the model is still thinking. Spelling patience is on auto, for amounts and names.
- Text-only stays off on the agent, and the text-only override is allowed, so one agent serves voice and chat (§7.1). The language override is allowed too, so each conversation starts in the worker's language, and language detection may switch at any point in a conversation, not only at its start (§8.3).

The 0.5 speech threshold, the 20-second limit on a stuck answer, the 8-second limit on `answer_card` and the 1.5-second wait before a yes saves are my calls. The agent spike logs every event with its time, and how often the agent's turn ends with a card's `say` word for word (§11). The phone test tunes all four.

## 8. Architecture and stack

### 8.1 How it fits together

```
 Phone (installable web app)                  Server (Next.js, Node runtime)                Providers
 ───────────────────────────                  ──────────────────────────────                ─────────
 Talk / Type ─ @elevenlabs/react ─────────────── WebRTC (voice) or WebSocket (text) ────────► ElevenLabs agent
      ◄── client tool call ──                                                                 (Scribe v3 Live hears,
                                                                                               v4 Turbo speaks,
                                                                                               model: Claude Opus 5.5)
 tool handler, adding the worker's words ─► POST /api/tools/<name> ─► the engine: validate, read-back,
                                                                       projections, documents (code)
      ── result + code-written "say" ──► agent
 answer_card ─► POST /api/tools/answer_card ─► code checks the quote, echo, numbers, open card and hash
                                              ─► a clear yes, after 1.5 s ─► commit(): one txn, hash chain ──► Postgres
 tick ─► POST /api/cards/confirm {cardId, hash} ─► the same commit()
 hand entry ─► POST /api/cards, prepare_entry's input ─► the same engine and card
 the app's own read-back (§11) ◄── text to speech, in the agent's voice ─────────────────────► ElevenLabs v4 Turbo
```

The engine (validate, read-back, commit, projections, documents) is one server module. The agent's tools and hand entry both call it, and no part of it calls a model. Packs are data plus a few pure functions: pay units, event kinds, counters such as board days, documents and their fields, extra procedures, speech keyterms, scheme conditions and help numbers.

### 8.2 Voice providers, by role

ElevenLabs is the only AI provider, and its key is the only one the app needs (the owner's decisions, 27 Nov, §15). It runs the agent in voice and chat, hears the worker, speaks to them, and runs Claude as the agent's model. It hears 14 of the 22 scheduled languages, and §8.3 says what the other eight get. The checks behind this are in `docs/research/round2-provider-checks.md`, and the prices are in §13.

| Role | Pick | If its key isn't set | Why |
|---|---|---|---|
| The agent, voice and chat | ElevenLabs Agents with `claude-opus-5-5` as its model, which ElevenLabs runs | Talk and Type show "key not set" | It runs Claude, calls browser tools, follows procedures, and does voice and text in one agent |
| The agent's hearing | Scribe v3 Live, the default for ElevenLabs agents | As above | Hears the 14 Indian languages in §8.3 |
| The agent's voice | `eleven_v4_turbo`, set explicitly in `lib/agent/config.ts` | As above | Flash v2, the default for new agents, speaks English only |
| Read-backs | The agent says each card's `say` in its own voice. If the spike falls short, the app plays the read-back itself through ElevenLabs text to speech in the agent's voice (§11) | The phone's own voice reads hand entry's card | One voice everywhere in the app |
| Wispr Flow | The tool the app is built with. In the app, a worker who has Flow on their phone can dictate into the chat box or any text field, since Flow types into any text field. The app itself sends nothing to Wispr | Nothing changes | Its docs confirm Hindi, Hinglish, Tamil, Bengali and Urdu among Indian languages. The Wispr API isn't used (§15), and it needs Wispr's approval anyway ("only available by exclusive access") |

If ElevenLabs gets costly or stops (deck slide 9):
- **ElevenLabs is a single point of failure for voice and chat.** If it stops, Talk and Type stop. Hand entry, the record, balances, the board count and the documents keep working, and the phone's voice reads hand entry's cards. The tools are our own server routes, so moving the agent to another platform needs a new front end, not a new engine.
- **The agent's model.** ElevenLabs offers other models for the agent, so if Claude gets costly or stops there, another model goes in once it passes the golden set.
- **Prices.** ElevenLabs bills per use, with spend caps and the daily limits in §7.4, so a price rise shows up as a bigger bill, not an outage. §13 lists what brings the cost down.

### 8.3 Languages

On 27 Nov the owner asked for the app's own words in every Indian language and English. So every language is on in Round 2: English and all 22 scheduled languages, each in its own script, on every screen, read-back and document (B15). What the voice side can do depends on what ElevenLabs covers:

| Languages | Screens and documents | The agent hears (Scribe, v2 accuracy) | The agent speaks (v4 Turbo) | Checked in Round 2 |
|---|---|---|---|---|
| Hindi, Tamil, English | Checked by a native speaker | English excellent, Hindi and Tamil high | Yes | End to end. Tamil needs its speaker (§15) |
| Bengali, Gujarati, Marathi, Nepali, Odia, Telugu | Claude's translation, marked as not yet checked | High | Yes | Not yet: talking with the agent is untested in these (F10) |
| Kannada, Malayalam | As above | Excellent | Yes | As above |
| Assamese, Punjabi | As above | Good | Yes | As above |
| Sindhi, Urdu | As above, right to left | Moderate | Yes | As above |
| Bodo, Dogri, Kashmiri, Konkani, Maithili, Manipuri, Sanskrit, Santali | As above | No | No | Not yet. Talk opens the agent in chat |

Scribe's tiers are word error rates measured on Scribe v2: excellent is 5% or less, high is over 5% up to 10%, good is over 10% up to 20%, and moderate is over 25% up to 50%. ElevenLabs publishes no separate list for Scribe v3 Live.

In the last row's eight languages, Talk opens the agent in chat. The worker types, or dictates with the phone keyboard's voice typing or with Wispr Flow, where those have the language. The agent answers in text, and the phone's own voice reads the answer where it has that language. In every language, a card saves on the worker's own answer or the tick, since the agent reads an answer in all 23 (§7.2).

Tamil is the third checked language because it's one of the three that are safe inside an agent before testing, and it tests a second script end to end. The agent language page still describes older models, so talking with the agent in every other language waits for the same test (F10). Odia has one more open point: the SDK's type for the starting-language override leaves out `or`, so whether an Odia conversation starts at all is checked on the new account (§11). If it doesn't, Talk opens Odia in chat, as in the last row.

**Switching language mid-conversation.** The agent's `language_detection` tool switches when the worker speaks another language or asks for one. The app learns the new code from the tool's full result (`agent_tool_response_full_payload`), then writes every `say` in that language and marks the transcript with it. The screens keep the worker's chosen language until they change it in Settings or through `prepare_setting`. If the tool's result turns out not to carry the code, a client tool limited to the 23 codes tells the app instead. The spike finds which (§11, `docs/research/elevenlabs-agent-states.md`).

**Translation.** Claude translates every string once, at build time, from the Hindi and English glossary in §6.7. A test fails the build if a string has lost a placeholder, or if a language is missing a string. Code writes every amount, date and count into the sentence afterwards, so a translation slip can't change a number.

**Scripts and fonts.** Four of the 22 are written in more than one script in India: Kashmiri and Sindhi in Perso-Arabic or Devanagari, Manipuri in Meetei Mayek or Bengali script, and Santali in Ol Chiki among others. So each row in `languages.ts` names one default script for the screens: Perso-Arabic for Kashmiri and Sindhi, Meetei Mayek for Manipuri and Ol Chiki for Santali (my picks). The fonts cover the other script too, and transcripts use `dir="auto"`, since typed text can come in either script. Direction follows the script, not the language code, so Urdu, Kashmiri and Sindhi run right to left. The layout uses logical CSS properties from the first line (PRODUCT.md), so right to left needs no separate layout.

### 8.4 Stack

| Part | Pick | Notes |
|---|---|---|
| App | Next.js 16.4.6 (App Router, Node runtime, `output: "standalone"`), React 19.3.1, TypeScript 5.9.3, pnpm 11.11.0 | One codebase for the phone app, the API and the Docker image. TypeScript stays on 5 because create-next-app 16.4.6 pins `^5`, though npm's latest is 7.0.2 |
| Look | Tailwind 4.3.5 (with `@tailwindcss/postcss` 4.3.5) and the `@theme` tokens in `docs/design/design-system.md`; shadcn/ui through its CLI 4.23.1 in the `base-nova` style with `rtl: true`, on `@base-ui/react` 1.9.0, whose drawer and toast take the place of `vaul` and `sonner`; `@shadcn/react` 0.3.1 under the chat parts; `@phosphor-icons/react` 2.1.10; and Anek and Noto fonts through `next/font` | Already designed (25 Nov spec, §18). Base UI has been shadcn's default since July 2026, and vaul was last published in December 2024 (`docs/research/agentic-ui-catalogue.md`) |
| Motion | `motion` 14.14.0 with `LazyMotion` and `m`; `lenis` 1.3.29 on the about page and, since the owner asked on 27 Nov, in the app shell. It mounts only for a mouse or trackpad with reduced motion off, driven by Motion's frame loop, so phones keep native scrolling. Parts copied in as source from shadcn, assistant-ui's runtime-free elements, ElevenLabs UI, motion-primitives, Magic UI, GodUI, Animate UI and Aceternity, screen by screen in §6.10. | The §18 rules hold. No chat kit's runtime is installed, since the ElevenLabs SDK runs the conversation |
| Agent | ElevenLabs Agents through `@elevenlabs/react` 1.24.0, on `@elevenlabs/client` 1.38.0, with `claude-opus-5-5` as the agent's model. Voice goes over WebRTC and text over WebSocket. Client tools and procedures. Config lives in `lib/agent/config.ts`, synced by `pnpm agent:sync`. | §7. ElevenLabs' model list for agents offered `claude-opus-5-5` when checked on 27 Nov, at effort low to max, on the standard tier only. `claude-sonnet-5-5` and `claude-haiku-5-5` are on it too, and both go down to effort none. That check used a different ElevenLabs account, so `pnpm agent:check` confirms the model on the owner's account at the first sync. Opus 5.5 always thinks, so the speed test may miss. If it does, the owner's answer to §15's fourth question decides. |
| ElevenLabs on the server | `@elevenlabs/elevenlabs-js` 2.80.0 for conversation tokens and signed URLs, `pnpm agent:sync`, `pnpm agent:check` and `pnpm agent:test`, deleting a worker's conversations, and the read-back voice the app plays itself if the spike falls short (§11) | |
| Voice out | The agent speaks each read-back in its own voice. If the spike falls short, the app plays the read-back through ElevenLabs text to speech in the agent's voice (§11). The phone's own voice reads hand entry's card. | §8.2 |
| Data | Postgres 17 through `postgres` 4.1.1, with `drizzle-orm` 0.45.4 and `drizzle-kit` 0.31.11 migrations; Neon for the live link. The worker's clips are `bytea` rows in the same database, at most 30 seconds each and 4 MB a worker (B22). | No storage token is needed, so the no-key start works |
| Documents | HTML pages with print CSS. The phone's print dialog saves the PDF. | The browser shapes Devanagari and the other Indian scripts properly. A PDF made on the server would need its own font-shaping step. |
| Container | `node:26.13.1-slim` running the standalone build as `USER node`, beside Postgres 17 in Compose. Node 26 is the current LTS (26.13.1, released 10 Nov 2026), and the image installs pnpm 11.11.0 with npm | §8.5 |
| Checks | `node --test` for the engine and `answer_card`'s code checks, with no key; the golden set through `pnpm agent:test` or ElevenLabs agent tests (§7.2, §11); plus one smoke test in `@playwright/test` 1.65.1 and an accessibility check with `@axe-core/playwright` 4.14.1 in CI | |
| CI | GitHub Actions runs `docker compose up` on an amd64 and an arm64 runner, waits for health, then fetches `/` and `/api/status` | The clean-machine test |

### 8.5 Starting with no keys

- `docker compose up` starts `db` (Postgres 17) and `app` (the Next.js standalone build). When the server starts, `instrumentation.ts` runs the migrations and seeds the two demo workers if they're missing.
- No environment variable is read when a module loads. Provider clients are created inside handlers, and the build needs no keys.
- `GET /api/status` reports whether the ElevenLabs key is set, and the settings screen shows the same.
- The record is all in Postgres, so nothing needs a storage token. The same code runs on Neon for the live link.
- Compose builds the app from the clone, and there's no published image to pull. A judge's first `docker compose up` runs the Next.js build, and CI's whole compose job, build included, took about two minutes on each runner (102 s on amd64, 121 s on arm64). A start built from the clone can't run a stale image or stop at a private one. That matters more than a faster start, because the organisers said on 28 Nov that a project whose `docker compose up` fails isn't scored. The README gives that one command. The owner said yes to the public repo on 27 Nov (§15).
- Nothing runs on a timer, because the build has no cron job. At start, and on requests at most once a minute, the server deletes every account whose 7-day wait has ended, along with its ElevenLabs conversations. The live link's 24-hour copies go through the same function. So an account goes at the first start after its wait ends, or within a minute of the first request.
- CI: the `compose` job in `.github/workflows/ci.yml` runs the judges' command, `docker compose up` (with `--wait`), on a clean amd64 runner and a clean arm64 runner, since Apple Silicon machines build for arm64. It waits for health, then fetches `/` and `/api/status`, and checks that the seeded worker's name is on the main screen.
- The image copies `public` and `.next/static` next to the standalone server, sets `HOSTNAME=0.0.0.0` and `PORT=3000`, runs as `USER node` and starts with `node server.js`.
- `db` has a `pg_isready` healthcheck, and `app` waits for it with `depends_on: condition: service_healthy`. `DATABASE_URL` uses the service name `db` as its host.
- The database credentials are written in the Compose file, so a clean clone needs no `.env`. Next.js copies `.env` files into the standalone build, so any `.env` in the repo holds only defaults that aren't secret.
- Pages that read the database call `await connection()`, so they render per request and the build never touches the database.
- The browser takes no settings from `NEXT_PUBLIC_` variables, because those are fixed when the image is built. It asks `/api/status` instead, so keys added later work without a rebuild.
- `.gitattributes` keeps shell scripts on LF line endings, because an entrypoint saved with CRLF fails in the Linux container.

## 9. Safety rules

Kept from the 25 Nov spec:
- Code does every sum.
- Code writes every card and every document.
- A save is bound to the card's id and its read-back hash, and the entry is validated again at commit inside the worker's lock.
- The record is a hash chain. Rates are frozen per day.
- The wording bans hold everywhere, the deck included.
- The non-goals hold. No legal advice, no filing claims, no moving money. The app prepares forms, and the worker or a CSC submits them.

Changed (the owner's call, and approving this document approves it):
- The agent may say figures aloud, but only ones a tool returned, preferably its code-written `say`. Golden-set conversations test this. If the agent ever speaks a figure that is not in a tool result, the fix is ElevenLabs' custom-LLM mode: our server calls Claude and checks the numbers before anything is spoken. That would bring back a second key, so it waits for the owner's yes.
- The agent reads an entry's fields from the worker's words, and it turns a day such as "kal" into a date, using today's date from its context (§7.5). So code no longer resolves dates from words, and the 25 Nov spec's check of spans against the transcript has nothing to check. Code validates every field against the record instead, the read-back says the entry back to the worker, and the browser attaches the worker's own words to each Prepare call (§7.2).
- Every card saves on the worker's yes, said or typed in their own words, or tapped. A card takes words only after its read-back was said word for word, one card at a time. The agent reads the answer and reports it through `answer_card`, code checks that report against the worker's own words and the card's numbers, and the save is bound to the card's id and read-back hash. Money cards are included, on the owner's word (27 Nov), with the answer test and the tap-only fallback for each kind of card in §7.2. The agent can do anything in the app on the worker's yes (§7.1).

Added on 27 Nov:
- The consent notice names each outside service and what it does with the worker's words or voice: ElevenLabs, which hears the worker, speaks and runs the conversation with Anthropic's Claude as its model, and where the record is stored (Vercel and Neon on the live link, the Compose database in Docker). Code writes the notice from the providers actually configured.
- Added on 28 Nov: the notice also names the worker's own recordings. Daymark keeps a clip of each entry the worker speaks, under its own switch, and a clip may also catch someone nearby (B22).
- Added on 28 Nov: no screen, card or `say` gives an overall verdict on the board or a scheme. Each condition is marked met, not met or unknown, and the list points to the CSC, the board or 14434 (B11, B23). Screens that show the record to others say "Daymark इसे किसी को नहीं भेजता। किसे दिखाना है, यह आप तय करते हैं।" and never that no one sees it (§6.7).
- Daymark never asks for Aadhaar or bank numbers, by voice, in chat or on a form.
- A document is frozen when it's made and carries the record's last receipt code at that moment, so a page already shared never changes under the reader.

**The data law.** Daymark is built to the DPDP Act's notice and consent rules. Their key duties start on 13 May 2027, and until then the IT Act's s.43A and the SPDI Rules 2011 apply (`domain-rules.md`, section 7). The deck and README say "built to", never "complies".
- The notice comes in the worker's language, as s.5(3) and s.6(3) allow: English or any Eighth Schedule language. It lists what is kept and why, what is never collected, and how to withdraw and delete. It gives a contact for questions (the repo's issues page, for the prototype only, with a real contact named before any pilot; my call) and says how to complain to the Data Protection Board, with the Board's address checked at build time.
- Each consent change is logged with the time, the notice's version, what the worker said or tapped and in which mode, and a hash of the text they were shown or read word for word. The consent is given only by a tap on its switch, in first run or on Privacy, because no voice may reach a service before it and the agent can't run while it's off. That tap counts as the clear act, as the minimal flow in `domain-rules.md` suggests, and a TV or a bystander can't switch it on. The recordings switch sits under it, on by default once the consent is given, because the notice the worker accepts names the recordings (the owner's call, 28 Nov). Turning it off is logged like any consent change.
- Withdrawing is at least as easy as giving: one switch on Privacy, or one yes to the agent.
- In a language no native speaker has checked, the consent notice and the Self Declaration warning also show the checked Hindi and English text, and the log records which text was shown.
- Round 2 is for people aged 18 or over. That leaves out 16 and 17-year-olds, who can register on e-Shram. The Act counts anyone under 18 as a child whose data needs a parent's verifiable consent (s.9), so they wait for F16.
- Pages for an office print in the language that office reads, with a copy in the worker's language beside them (§5.2).

**What the sealed record does.** Each entry gets the server's time and a receipt code, and an entry made through the agent keeps the transcript and conversation id. Entries are chained, so a changed or missing old entry shows when the chain is checked, and a fix is a new entry beside the old one. When an entry has the worker's clip, the clip's SHA-256 is part of the entry's hash, so a changed clip shows too. A clip deleted later leaves its hash in the entry, and the chain still checks. For now only our own server runs that check, and a public verify page is R4. So nothing in the app, the video or the deck says the record can't be altered.

## 10. Submission assets

### 10.1 Video, 3 minutes or less

App shots are recorded on the Android test phone, with English subtitles burned in. The terminal at 2:35 is a screen recording on a PC: this one, once the owner installs Docker Desktop, which waits until a restart is OK (§15), or else the CI job's log of a clean start. The first voice entry is one uncut take with a timer on screen, so judges see the real wait.

| Time | Beat | On screen |
|---|---|---|
| 0:00 | The problem in two lines. Ramesh works for several contractors a year. The board wants 90 days of work, shown on a form he can't fill in. | The paper form, then the phone |
| 0:15 | He taps the mic and says his week to the agent in one Hinglish sentence, correcting himself halfway. The agent reads the fields, code writes the read-back, the agent says it, and he answers "haan ji, sahi hai". | The read-back card; the DayStrip fills; the board count goes from 84 to 90 |
| 0:55 | "Sharma ji pe kitna baaki?" The agent answers from the record, and the balance card shows under its caption. When the agent finishes speaking, Sharma ji's screen opens, and a tap on the pill brings the card back. | Agent sheet, a trace chip, the balance card: what's owed in large type, days × rate, what's been paid and the last payment, with receipt codes that open their entries |
| 1:25 | "Board ka form bhar do." The agent fills the Delhi board pack's copy sheet from the record and asks for the few fields the record doesn't hold. Asked who will sign for his 90 days, Ramesh says Sharma ji won't. The agent opens the Self Declaration review and reads its warning, and Ramesh checks his days and says "मैंने जाँच लिया". | The copy sheet filling field by field with source tags, the who-will-sign step, the review, then the PDF |
| 2:15 | The demo banner switches to the seeded delivery rider, who types to the chat agent in Tamil: one entry for two platforms, its card, the speaker button reading it aloud, and this financial year's aggregator-days. | The gig pack, in Tamil script, in chat mode |
| 2:35 | With no key: `docker compose up`, the main screen, a "key not set" sheet, and a hand entry that still saves. | Terminal (sped up), then the app |
| 2:50 | How it was built, naming Wispr Flow only if the owner used it, and the repo link. | Text card |

If Tamil is cut (§11), the 2:15 beat stays and the rider types in Hinglish. If one `prepare_entry` call can't carry a list of events (§11), the 0:15 week comes as two cards, the days and then the advance, each with its own yes.

Before recording: run the screen recorder's mic test, record one entry outdoors, and keep hash codes off screen (all kept from the 25 Nov spec, §16).

### 10.2 Deck (PDF)

Judges read the words, so each slide states its point in a sentence. Numbers carry their source in small type. Twelve slides:

1. Daymark: speak your work, and the welfare form fills itself.
2. The problem, one sourced figure per claim: about 5.73 crore workers registered with construction boards (PIB, Jan 2025); over ₹1.2 lakh crore of cess collected (Ministry of Labour, Sept 2026); about ₹66,000 crore unspent as of July 2024 (the ministry's Rajya Sabha answer, cited by Indus Action); and the 90-day document as the step where registration breaks (§2.2, §5).
3. What Daymark does: the five steps in §3.
4. Who it's for and how many: each worker type with the count or form its record feeds and its headcount, such as 31.89 crore e-Shram registrations and about 11.5 lakh platform workers (PIB, 25 Aug 2026), then the helpers (§4).
5. Why voice: 48.4% of rural women own a phone, yet 76.3% used one in the past three months (NSO, 2025); Bihar's board puts illiteracy among Bihar's migrant workers at about 20.1% (tender of 23 Jul 2026); and the languages covered (§4, §8.3).
6. How it works: the agent reads what the worker says, and the record engine checks it. Code writes every figure and checks every save, and the record is sealed (§7, §8).
7. Languages: all 23 on screen and in chat; 15 the agent hears and speaks (14 Indian languages and English), three of them tested end to end; and which ones a native speaker checked (§8.3).
8. The official route: what Delhi's portal accepts today, how the pack reaches the CSC counter, how every other state gets the general pack, and what changes if a state names an agency under r.48(1)(j) (§5). The slide carries the "as of" line from §5.1.
9. What it depends on: one AI provider, ElevenLabs, and what happens if it gets costly or stops (§8.2).
10. Cost per worker a month, and what brings it down (§13).
11. Launch plan: pilot partners, phases and who pays (§12).
12. What's built and what's next (§6).

A figure goes on a slide only if its source was opened during the research, and it carries its date. The wording bans in §9 apply to every slide.

### 10.3 README

- What Daymark is, in three sentences, with a screenshot.
- How to start it: `docker compose up`, then open http://localhost:3000. It needs no keys.
- What works with no keys: the seeded workers, hand entries and their outbox, the record, balances, the board tracker, the board pack and its PDFs, co-worker references, Documents, export, the restore code and help numbers. With no key, a judge doesn't see speech become a card. The video shows it, and the keys table names the key that turns it on.
- A keys table: each variable, what it switches on, and what the app shows without it.
- Running without Docker: `pnpm i`, a local Postgres, `pnpm db:migrate`, `pnpm db:seed`, `pnpm dev`.
- How it works: the diagram in §8.1, the safety rules in §9 and the agent's tools in §7.2.
- Languages: all 23 on screen, and which ones a native speaker checked.
- How it was built (naming Wispr Flow only if it was used), and that in the app ElevenLabs hears, speaks and runs the agent, with Claude as its model.
- What was written during the hackathon, which is all of the app's own code, and the UI components copied from libraries, with their licences.

### 10.4 Live link

The live link runs on Vercel (Node runtime) and Neon Postgres, with seeded data only.
- Each visitor gets their own copy of the demo workers, keyed by a signed cookie. Copies older than 24 hours are deleted when a new visitor arrives, by the same function as an account delete, so no cron job is needed (§8.5).
- Every provider has a spend cap. Each device has a daily cap, and so does the whole app. A Vercel firewall rule rate-limits by the device cookie.
- One deploy when the submission build is ready, and one more only for a fix. After each, one fetch of the live URL checks that it works.

## 11. Build order, 27 to 30 Nov

The form closes on 30 Nov at 11:59 pm IST, the event page says 29 Nov, and a submission is final. On 28 Nov the owner chose the 30 Nov close (§15). So features freeze at 3 pm on 30 Nov, and the submission goes in by 9 pm, three hours before the form closes.

| Day | Work | Done when |
|---|---|---|
| 27 Nov, after approval | Repo, Next.js app, design tokens, database schema, Compose file, seed and the CI smoke test. Engine core: validate, read-back templates, commit with undo, projections, and their tests. As soon as the ElevenLabs key arrives (the owner adds it later on 27 Nov, §15), a spike: one agent with `open_screen` and a test card, in voice and in text. It logs every event with its time, how often the agent's turn ends with the card's `say` word for word, how the agent's final text lines up with the end of its audio, whether an Odia conversation starts, and what the language switch's result carries (§7.6, §8.3). It also finds whether a client tool's parameters can carry a list of events, how Scribe Live writes spoken amounts (digits or words, and in which script), the time from a tap on the mic to listening and whether the agent needs a first message, whether ElevenLabs agent tests can check a tool call and its arguments mechanically (§7.2), how long a procedure takes to load the first time it triggers, and whether a structured procedure's Say step can speak a variable that a client tool's result set (§7.3). | CI starts the stack with no keys and finds the seeded worker on the main screen. The engine and record tests pass. The spike confirms that one agent serves both modes (§7.1), and the agent's turn ends with the card's `say` word for word in at least 19 of 20 tries, in voice and in chat separately. In a mode that falls below that, the app gives each read-back itself: in voice it plays the read-back through ElevenLabs text to speech in the agent's voice and mutes the agent's mic until it ends, and in chat it shows the read-back under the agent's reply. The card opens to words when that ends (my call). |
| 28 Nov | The record path end to end through the agent: the agent's config in code, the sync script, `prepare_entry`, the read-back card, `answer_card`, confirm and Undo, plus hand entry. The part from fields to card to ledger is built and tested first, with no key. Home with the dock and Everything, Log and the entry sheet, employers and balances, the DayStrip, the board tracker and first run. A golden-set run on the record path, against the real agent. | A spoken week saves on the phone with the right money in the record. Every money field in the golden set comes out right, or each miss is logged with its fix. The answer test in §7.2 passes with its golden set, the echo, number and one-card checks, the 1.5-second wait and the review hash included. Any kind of card that fails goes back to the tap alone. The answer's speed, one turn of the agent's model and its `answer_card` call, is measured beside the read-back's. Which of share, print, save as PDF and call the phone allows without a tap is written down. A Hindi test page saves as a PDF with its script intact. The read-back's speed is measured against the 25 Nov spec's target (its §5.3): 5 seconds at the median and 8 at the 90th percentile after the worker stops, on 4G. If it misses, the owner's answer in §15 applies. |
| 29 Nov | The agent in both modes, with every tool and procedure. The board pack with its review and PDFs, the general pack for other states, Documents, Help and the case PDF. The gig pack, Tamil, the strings for all 23 languages, Privacy (the consent, the printable record and delete), and a pass over every state in §6.6. | Every tool in §7.2 works by voice and by text. |
| 30 Nov | Whatever 29 Nov left, then polish, the about page and CSV export. Features freeze at 3 pm. Then one live deploy, the video, the deck, the README and a clean-clone test with no `.env`, and the submission goes in by 9 pm. | The demo script runs end to end twice in a row. The submission is in, with every link working. |

The 28 Nov additions (B22 to B26) are built after the demo script's beats. The balance card is part of the 0:55 beat, so it's built with that beat. B22 waits on one check, the spike page's Step 7b, which runs a second recorder beside a voice session on the Android test phone. If the agent stops hearing the worker or the clip comes back silent, even once the recorder's audio settings match the SDK's, B22 goes back to the finale and Round 2 keeps no audio, as it did before 28 Nov.

If time runs short, features drop in this order:
1. the about page (B19);
2. co-worker references (B25);
3. the outbox for hand entries (B26). Offline, hand entry then waits for the network as before;
4. the restore code (B24). Privacy then says again that clearing the browser's data cuts the phone off from its record;
5. the worker's own recordings (B22), along with the ZIP and `play_recording`;
6. the answer cards for `find_entries`, `check_scheme` and `get_help`, whose tools then answer in words alone (B23). The balance and count cards stay;
7. per-visitor copies on the live link, replaced by one shared copy of the demo workers with a reset button;
8. CSV export (the printable record stays);
9. the weekly hisaab card (B9);
10. the settlement check (B8);
11. the general pack for other states (B12), while Delhi's exact pack stays;
12. the twenty languages not yet checked, on screen (B15). Their screens fall back to English, and the agent still hears the twelve of them that Scribe covers;
13. Tamil as a checked language. It joins the unchecked ones, and the 2:15 beat runs in Hinglish;
14. the live link (B18), which the rules make optional.

A stretch tier comes after everything else and is built only once the rest is in, in this order (from `docs/research/pain-points.md`):
- amounts hidden and read-backs off when first run says the phone is shared, a slice of F11 (1 hour);
- a switch that shows Hindi in Roman script (1 hour);
- Back and Everything above the dock, so one thumb reaches them (1 hour);
- loading only the chosen language's font, with a size check in CI (1.25 hours);
- an optional amount for each platform's day in the gig pack (1 hour).

Never cut:
- logging by voice or typing through the agent, and the read-back card (B2, B3);
- the sealed record (B4) and undo (B20);
- the agent, in voice and in chat (B10);
- the board tracker and the board pack (B11, B12);
- the gig pack (B14);
- the core of Privacy: the consent, delete and the printable record (B16);
- Documents (B21);
- the no-key start (B17).

Within the never-cut list, the parts the demo script (§10.1) shows are built first, in the script's order, and the rest come after them (my call). Features freeze at 3 pm on 30 Nov, and anything not working then drops in the order above. The six hours after it go to the deploy, the video, the deck, the README and the clean-clone test. If a never-cut item is still unfinished at 3 pm, the owner's answer to §15's first question decides what gives. `answer_card`'s safeguards aren't cut one by one. If any of them isn't working at the freeze, the kinds of card it protects go to the tap alone.

## 12. Launch plan and who pays

### 12.1 Pilot first

My proposal, for the owner to check: an eight-week pilot with Delhi construction workers, reached through one construction union whose certificates the Delhi board accepts, with the organiser on helper mode (F1). Delhi Nirman Mazdoor Sangathan and NCC-CL are the candidates in the research, and their standing with the board is still to be checked. An NGO such as Indus Action could join as a second partner.

What it measures:
- how many workers still log in week 8, how many entries each makes a week, and how many are logged late;
- how many reach 90 days in the record;
- whether a CSC operator uses the copy sheet, and whether the board accepts the pack's pages at the counter, signed pages and the Self Declaration alike;
- how much the records show as owed, and how many cases reach a helpline;
- what the union thinks: whether the pack saves it work, or feels like competition.

The pilot stops or changes course if most workers stop logging within four weeks, if the board turns the Self Declaration away, or if the union drops out.

### 12.2 After the pilot

- **More helpers.** India Labourline's facilitation centres; Bihar's Shramik Sewa Kendras, including the ones in Gurugram and Noida; and gig unions such as IFAT (about 40,000 members) and TGPWU (about 10,000).
- **More packs and states.** Exact board packs state by state (F15), starting with Bihar, Maharashtra and Karnataka, whose rules the research already opened. Domestic workers through the National Domestic Workers' Movement, SEWA or the Bengaluru Domestic Workers' Trade Union, and rural workers through the rural pack (F8).
- **More channels** (F2, F3).
- **An official channel**, if a state names Daymark's operator as an agency under r.48(1)(j) (R1, §5.3).

### 12.3 Who pays

Workers use it free. The research found three paths, each with a precedent:

| Path | Precedent | Trade-off |
|---|---|---|
| Facilitation contracts from boards or labour departments | In July 2026 Bihar's board tendered a three-year contract to run worker help centres in 12 cities. Staff alone come to at most ₹3.25 lakh a month per centre, and each centre must register wage claims and draft complaints | The most money, but procurement is slow, and a board's administrative spending is capped at 5% of its yearly expenses. Delhi went over that cap in three of the four years the CAG audited |
| Fees per application through assisted channels | The Ministry of Labour pays CSCs ₹20 per e-Shram registration, and SAMADHAN filing costs ₹30 at a CSC | A small unit price, so it needs volume, and CSCs already own the channel |
| Licences to NGOs, paid for by philanthropy or CSR | Haqdarshak's CSR-funded programmes; Jan Sahas, a 2023 Audacious Project grantee | The quickest start, but it depends on grants |

Why boards could pay: about ₹66,000 crore of cess was unspent nationally as of July 2024, and the Delhi board alone held ₹3,579.05 crore in March 2023. Whether a service like this would count as welfare spending or as administration is unverified.

### 12.4 Risks to the launch

- **Middlemen.** Some unions charge for the 90-day certificate. The pilot starts with a union, so the pack speeds up the union's part instead of going around it.
- **Boards wanting someone else's check.** Delhi says video will be mandatory on its new portal. Round 2's Self Declaration lists up to two co-workers per employer for the board to call (B25), and confirmation by a co-worker or the union (F12) is what the record can add next.
- **Fear of being watched.** Bihar's tender asks its help centres for "biometric and digital registration". Daymark's record goes to no one unless the worker shares it.
- **Renewals.** On figures as of 14 July 2020, quoted by the CAG, 7.3% of Delhi's registered workers had renewed, against 74% nationally. The board screen shows the renewal date, and payday reminders (F5) can carry it.

## 13. Costs

Prices as checked on 27 Nov. Each figure is tagged published (from the provider's own pricing page), derived (our arithmetic on published prices and the usage below) or unconfirmed. Rupee figures use ₹90 to the dollar, an assumption for planning, not a quoted rate.

### 13.1 Unit prices

| Item | Price | Tag |
|---|---|---|
| ElevenLabs agent, voice | $0.08 a minute ($0.16 in burst), with a 95% discount on silences over 10 seconds | Published |
| ElevenLabs agent, text | $0.010 a message | Published |
| Claude Opus 5.5, the agent's model | $4 per million input tokens, $20 per million output tokens, $0.20 per million for cache reads | Published |
| Claude inside ElevenLabs | ElevenLabs adds 10% for "select" Claude models but doesn't name them | Unconfirmed |
| ElevenLabs v4 Turbo voice, for read-backs the app plays itself (§11) | $0.04 per 1,000 characters | Published |

### 13.2 One active worker for a month

Usage assumed: 30 entries, each said to the agent in about 30 seconds of voice conversation with its answer, plus 10 minutes of other voice conversation and 20 typed messages.

| Part | Working | Month | Tag |
|---|---|---|---|
| Entries by voice | 30 × 30 s = 15 minutes × ($0.08 + about $0.03 of model tokens) | $1.65 | Derived; the token figure assumes cached context |
| Other voice conversation | 10 minutes × ($0.08 + about $0.03 of model tokens) | $1.10 | Derived; as above |
| Typed messages | 20 × ($0.010 + about $0.01 of model tokens) | $0.40 | Derived |
| Total | $3.15 | About ₹284 (₹283.50) | Derived |

Voice is about 87% of the total, and one spoken entry costs about ₹5 (₹4.95) with its answer. Each entry makes two tool calls, `prepare_entry` and `answer_card`, so its minutes may use more model tokens than other talk; the table assumes the same $0.03 for both. If ElevenLabs does add 10% to Claude, the month rises by about ₹8.55, which is 10% of the $0.95 of model tokens. If the app has to play read-backs itself (§11), 30 × 120 characters = 3,600 characters × $0.04 per 1,000 adds about $0.14 (₹13) a month. These figures are derived too.

### 13.3 What brings it down

- Caching the agent's context, since a cache read costs a twentieth of fresh input.
- Typing instead of talking: $0.010 a message against $0.08 a minute.
- ElevenLabs' published 95% discount on silences over 10 seconds.
- A smaller model as the agent's model, only after it passes the golden set and only with the owner's yes (§15, R3).

### 13.4 Not counted

- Hosting. Vercel reports usage for a whole team with no split by project, and the plan's fixed fee is separate from usage, so there's no honest per-worker figure yet.
- Building and testing, golden-set runs included.

## 14. What this overrides in the 25 Nov spec

| 25 Nov spec | Now |
|---|---|
| §3: the build closes on 29 Nov | The form closes on 30 Nov at 11:59 pm IST, though the event page still says 29 Nov. The owner chose that close on 28 Nov, so the plan submits on 30 Nov (§11, §15). |
| §3, §5, §11 and §17 (lines 40, 61, 387 and 528): Wispr's API as the main speech to text, with Sarvam behind it | No separate speech to text. Scribe v3 Live, inside the ElevenLabs agent, hears the worker, and Wispr's API isn't used (§8.2, §15). |
| §5, §5.1, §11 and §12 (lines 59 to 62, 83, 388 and 399): the mic's clip goes to `/api/clip`, then to speech to text, then to `understand()` through `@anthropic-ai/sdk`. This document called that path the Log mic | Gone. The agent reads the fields from the worker's words, code validates them against the record (§7.2), and the golden set runs against the agent (§11). |
| §16 (line 446): the consent names Wispr, the fallback speech provider, Anthropic, the TTS provider, Vercel and Neon | The notice names ElevenLabs, which runs the conversation with Claude as its model, and where the record is stored, and code writes it from the providers configured (§9). |
| §13 and §16 (lines 418 and 463): the video closes on "built by voice with Wispr Flow"; §14, how Wispr Flow is used | Wispr Flow is named only if the owner confirms using it (§10.1, §15). |
| §5.5 and §19: agent platforms only for a phone channel later, "not used in the app flow, because code must write every read-back" | An ElevenLabs agent runs in the app (B10). Code still writes every card, every document and every `say` sentence, and the agent may speak only figures a tool returned (§9). The agent also reads entries and answers, and code checks every save against the worker's own words and the card's numbers (§7.2). |
| §16.1: the Round 2 brief may not fit | It fits: civic services, with a form filled by voice (§1) |
| §17 cut list | Back in: the agent, the board pack and its PDFs, the case PDF, the gig pack, a third language, receipt codes, the privacy screen, Documents and undo. Still out: a fallback speech provider, fuzzy name matching, population memory, Ring 6, the live work index, anchoring and the verify page, push and cron, the NGO console and contractor links. |
| §18: Lenis on the pitch page and Insights | Lenis on the about page (B19) and, from 27 Nov, in the app shell for a mouse or trackpad only. Insights moves to the finale (F18). Cost per entry shows in the dev-mode trace. |
| §5.6, §9 and §11 (lines 224, 368 and 391): clips and cached read-back audio in private Vercel Blob | Round 2 keeps the worker's clips in Postgres beside the record (B22) and caches no read-back audio, so the no-key start still needs no storage token (§8.4, §8.5). |
| §2 and §6, Ring 3 (lines 18, 269 and 272): every entry keeps the worker's own voice clip, a tap on a line replays it, and the evidence export has a ZIP of the clips | Back in on 28 Nov as B22. An entry spoken to the agent keeps the worker's own clip, whose SHA-256 is part of the entry's hash; the entry sheet plays it, and export adds a ZIP of the clips with a hash manifest. ElevenLabs saves no audio, and an entry made through the agent still keeps its transcript and conversation id (B4, B16). |
| §18 and the design system: one mic in the dock; chat kits not used | The dock has "लिखें" (Type) on the start side, the 96 px mic labelled "बात करें" (Talk) in the middle, and "हाथ से जोड़ें" (Add by hand) on the end side (§7.1). A new AgentSheet serves both voice and chat, with the transcript, inline cards, trace chips and a composer that has a text field and a mic button (§7.1). It's built from shadcn's chat parts and assistant-ui's runtime-free elements, copied in as source, with ElevenLabs UI's bars (§6.10). No chat kit's runtime is installed, since the ElevenLabs SDK runs the conversation. |
| `docs/research/ui-components-by-screen.md`: keep motion-heavy libraries off worker screens and use CSS transitions for state changes. §18: from Animate UI, only the switch and tabs. | Every state change animates, using the parts in §6.10 (the owner's request, 27 Nov). The §18 motion rules still apply. Animate UI's checkbox joins the switch, and GodUI's segmented control replaces the tabs (next row). |
| The design system and §6.10 before 28 Nov: Animate UI `tabs` for the Log, and Magic UI `border-beam`, `light-rays`, `bento-grid` and `dotted-map` | GodUI, which the owner made a must-have on 28 Nov: `skeleton` for loading, `segmented-control`'s pill for the Log's kind filter, `border-beam` for the one pass at 90, and `light-rays`, `bento-grid`, `world-map` and `border-beam` on the about page. Its Radix core set stays out. Each Lab part is kept only if it passes the read in §6.10, and otherwise the earlier part is used (`docs/research/godui.md`). |
| Design system: a settings gear on Home | "सब कुछ" (Everything) opens a sheet listing every screen (§6.4). |
| Design system: the MicDock (line 177), listening with a 28-second ring | The mic in the dock opens the agent in voice and starts listening. The AgentSheet shows its states (§6.4, §7.6), and the ring is gone. |
| Design system: the ClipPlayer tagged Later | Back in with the worker's own recordings (B22), as the entry sheet's play button. |
| §18 and the design system: a thinking orb (`thinking-orbs`) while the server works, and `shimmering-text` for status | Bars like the DayStrip's show every agent state, and status text uses a CSS shimmer (`elements-thinking-indicator`). There's no orb, because PRODUCT.md bans glowing orbs (§6.10, §7.6). |
| §18 and the design system: Magic UI `number-ticker`, shadcn `sonner` and the vaul-based `drawer` | motion-primitives `animated-number` in the worker's locale, since `number-ticker` prints US grouping as shipped. shadcn's Base UI drawer and toast, since vaul was last published in December 2024 (§6.10, §8.4). |
| Design system: read-backs end "सही है?", and a waiting card says "बोलिए: हाँ या नहीं" | Read-backs end in a question on the card's verb, such as "लिख दूँ?", and never contain "हाँ" or "सही". A waiting card says "बोलिए, या ✓ दबाइए", or "लिखिए, या ✓ दबाइए" in chat (§6.7, §7.2). |
| Design system, first run: three consents, with statistics and voice training asked later | Record-keeping (required) plus one feature consent, to talking and typing to Daymark, given with its switch, and under it the recordings switch, on by default and named in the notice (B22). Statistics and voice training aren't asked in Round 2, because nothing uses them. |
| §17: money saves on a tap until the echo guard is proven | Every card, money included, saves on the worker's yes, said or typed in their own words, or tapped (the owner's calls, 27 Nov). The agent reads the answer and reports it through `answer_card`, code checks the report, the answer test runs once the key is in, and any kind of card that fails it goes back to the tap alone (§7.2, §11). |
| §19: read-back templates checked by a native speaker; Hindi and English, plus one more language through the same engine; all 22 listed, only tested ones switched on | Every screen, read-back and document in English and all 22 languages, translated by Claude from one glossary. Hindi, English and Tamil are checked by a native speaker, and the rest are marked as not yet checked (B15, §8.3). |
| §7.3: the ninety-day statement as a Delhi pack | Delhi's pack is exact, and it asks who will sign before it offers the Self Declaration (§5.2). Every other state gets the general pack, led by what the state accepts (§5.5). |
| §2 non-goals | Unchanged. Daymark fills forms, and the worker or a CSC submits them. |

## 15. Open questions for the owner

**Decided on the evening of 27 Nov.** The owner settled two things, in their own words:
- On providers: "Why so many ai staxks cant we just use elevenlabs and anthropic sdk and only if anthropic sdk is needed use it". Sarvam is dropped, and so is the option of Wispr's API (§8.2).
- On a second model reading the worker's words: "But elevenlabs ai agent has tools memory kb everything. Why need anthropic". The owner chose the option "Drop it", which read: "One key, ElevenLabs only. The agent reads entries and answers, and code still checks every save against the worker's own words and the card's numbers. Undo stays. The separate Log mic becomes the Talk button, and saving the worker's own voice clips waits for later."

What these cost:
- The eight languages Scribe doesn't hear get no voice. Workers in them use chat, and can dictate with the phone keyboard's voice typing or Wispr Flow where those have the language (§8.3).
- Nothing checks the agent's reading on its own. Code holds every save to the worker's own words and the card's numbers, but whether those words mean yes is the agent's call (§7.2).
- The worker's own voice recordings waited for later. On 28 Nov they came back as B22 (below).
- ElevenLabs is a single point of failure for voice and chat (§8.2).

**Decided on 28 Nov, about 23:30 IST.** The owner settled these, and the coordinator passed them on:
- The worker's own recordings come into Round 2 as B22. Daymark keeps the clips in its own database, with no new provider, and deletes them with the account. ElevenLabs still saves no audio. A second recorder beside the SDK on Android Chrome is untested, so the owner checks it on the spike page first (§11).
- Code writes a card for every answer the agent looks up (B23), and the 0:55 beat shows the balance card (§10.1).
- The standing rule, in the owner's words: "Make sure ui and ux and features rich app and solves pain points of user and is very nice and easy to use for worker". Targets stay at 48 px, with 64 px for answer chips and the tick and 96 px for the mic, 8 px apart. Icons come with words, the phone's voice can read any card aloud, and every animation has a reduced-motion version.
- From the pain-point audit (`docs/research/pain-points.md`): the recordings switch and the bystander line in the notice (B22, §9); the noisy-site chip (§7.6); the board's conditions with no overall verdict, and the gig note "नियम पिछले वित्त वर्ष की गिनती देखता है" (B11, §6.5); "बाकी" for money only (§6.7); the footer's new last sentence, "यह सरकारी दस्तावेज़ नहीं है।" (§6.5); the trust line on first run, the board pack and the Self Declaration review (§6.7); and the bright-sun contrast (§6.8).
- The restore code (B24), co-worker references (B25) and an outbox for hand entries (B26) come into Round 2 too, after the demo script's beats, with a stretch tier after them (§11).
- The PIN for a shared phone stays in F11.

What these cost: about 11 implementer-hours across plans 01, 02 and 03, plus 5.25 for the stretch tier, and one voice minute for the recordings' check. A worker's clips are capped at 4 MB so the ZIP fits one download, and longer use needs a paged export later.

Sent to the owner on 27 Nov, after both reviews. Only the owner can settle these, and each changes what gets built or submitted. Most important first:

1. **The deadline, and what gives.** The form closes on 30 Nov at 11:59 pm IST, but the event page says 29 Nov, and a submission is final. Building waits for this document's approval, so §11 is already short of time. I recommend submitting on 29 Nov unless the organisers confirm 30 Nov in writing. If work is behind at the 3 pm freeze on 29 Nov, which goes first?
   - (a) My pick: the agent's own path for the five actions the video doesn't show (`call_number`, `prepare_setting`, `prepare_consent`, `export_record` and `prepare_delete`). The agent opens the right screen with `open_screen` and the worker taps there, so the only loss is asking the agent to do those five.
   - (b) The gig pack (B14).
   - (c) Animation on every state change (§6.10).
   - (d) Moving the submission to 30 Nov for the unfinished work.

   The owner answered on 27 Nov: "We have enough time." My reading, for the owner to correct: no cuts are planned up front, the submission goes in on 29 Nov by 9 pm IST, and the cut order in §11 applies only if work runs late. If a never-cut item is still unfinished at the 3 pm freeze, (a) applies. If the owner meant the 30 Nov close, the 30 Nov row in §11 applies instead.

   On 28 Nov the owner settled it: "No we have time till 30th." So the 30 Nov row in §11 applies: features freeze at 3 pm on 30 Nov, and the submission goes in by 9 pm IST.
2. **GitHub and Docker.** The folder isn't a git repository yet, and the rules need a public repo. May I create it and push? Two more things under the same yes: CI publishes a prebuilt image, so a judge's `docker compose up` doesn't build Next.js (§8.5), and I install Docker Desktop on this PC, so Compose can be fixed here and the 2:35 shot recorded here (§10.1). The image needs one step from you: GitHub makes a new package private, so you switch it to public once in its settings, and that can't be undone. On 28 Nov the organisers said a project whose `docker compose up` fails isn't scored, so the published image was dropped. Compose builds from the clone, CI checks that start on amd64 and arm64, and the package step isn't needed (§8.5).

   The owner answered on 27 Nov: yes. The public repo is at github.com/vedant-achh/daymark, and pushes go in batches. Docker Desktop goes on this PC later, when a restart is OK. Switching the image to public is still the owner's step.
3. **Which keys, and when?** The owner answered on 27 Nov: only the ElevenLabs key is needed now, for the agent and its voices, and the owner adds it later on 27 Nov. It comes first, for the agent spike (§11).
4. **A faster model if the agent is too slow.** Once the key is in, the read-back and the answer are timed against their targets (§7.2, §11). Both run on the agent's model, the only model left. Opus 5.5 always thinks, so they may miss. May I switch the agent's model if they do? ElevenLabs offers no fast tier for Claude, so Opus at its lowest effort first, then Sonnet 5.5, then Haiku 5.5. I'd keep the first that meets the target and passes the golden set. Without a yes, the build keeps Opus 5.5 and the video shows the real wait.
5. **The Android test phone.** Which phone, and is it free on 28 and 29 Nov? The answer and tap tests (§7.2, §11), the TalkBack check, the outdoor recording and the video all need it. The owner answered on 27 Nov: the owner's own Android phone, free on 28 and 29 Nov. On 28 Nov the owner confirmed it's free on 30 Nov too, so the recording and the video fall on that day.
6. **Wispr Flow.** Did you build with it? The video and README name it only if you did.
7. **A Tamil speaker** who can check the Tamil strings and the demo line by the 3 pm freeze on 30 Nov. Without one, Tamil ships marked as not yet checked, like the other twenty, and the 2:15 beat runs in Hinglish. A speaker for any other language you can reach gets that language checked too.

**Calls I made, for the owner to check while reading:**
- PRODUCT.md, which I wrote from the repo's docs.
- The spoken-figure rule (§9): the agent says only figures a tool returned. Approving this document approves it.
- The live link stays, with one deploy and at most one fix (§10.4).
- The Delhi pack asks who will sign before it offers the Self Declaration, in the order the board's procedure page gives (§5.2).
- The union's page leaves membership and the union's own statement blank, and the Self Declaration counts the days logged late and gives the date the record began (§5.2).
- "छूटे दिन लिखें" shows at any count, and the agent never offers extra days as a way to reach 90 (§6.5, §7.3).
- The content guardrails block sexual content only, and Tele-MANAS is the number for a worker in distress (§7.4).
- In voice, a quiet mic gets one spoken check and a countdown, then the app ends the conversation. A chat never ends for being quiet (§7.4).
- One agent serves voice and chat, as the SDK's source shows. If the spike finds otherwise, chat gets a second agent from the same config (§7.1).
- A card takes answers in words only after its read-back was said word for word, and only one card takes them at a time. A yes in words saves 1.5 seconds after the worker's words end, so a "par…" can still stop it (§7.2).
- If the agent ends its turn with the card's `say` in fewer than 19 of 20 spike tries in a mode, the app gives read-backs itself in that mode: in voice through ElevenLabs text to speech in the agent's voice, with the agent's mic muted until it ends, and in chat under the agent's reply (§11).
- A card reopens to words at most twice, then takes only the tick. During Undo the saved card stays open to words, so a "nahi" undoes it, and a wrong undo costs one more tick (§7.2).
- The consent to talking and typing goes on only with its switch, on Privacy or in first run. It goes off by voice with one yes, which ends the conversation (§7.2, §9).
- The Self Declaration and delete take the worker's own statement or their button, never a plain "haan" (§7.2).
- No word lists. The agent writes every number the worker said as digits in `answer_card`, and code compares those, and any digits it reads in the words itself, with the card (§7.2).
- After a `no`, `answer_card` says "क्या गलत है?", and after a `change` the new read-back comes from the Prepare call that makes the new card (§7.2).
- The answer's target is "सहेज लिया" within 3 seconds of the worker stopping, at the median, on 4G (§7.2).
- Hand entry takes the dock's end-side slot, as "हाथ से जोड़ें" (§6.4, §7.1).
- Hand entry and `prepare_entry` take one input of one to eight items, so a week of work and an advance make one card (§7.2).
- The phone's own voice reads whatever the agent isn't saying: hand entry's card, the chat's speaker button, first run's prompts and the language samples. Where the phone has no voice for a language, the text shows without sound. The phone test checks Tamil, since the 2:15 beat uses it (§6.5, §7.1).
- The custom-LLM fix for a spoken figure would bring back a second key, so it waits for the owner's yes (§9).
- No orbs, since PRODUCT.md bans them. Bars like the DayStrip's show every agent state (§7.6).
- A dropped voice conversation waits for a tap on Reconnect, since a new session opens the mic again (§7.6).
- shadcn's Base UI style instead of Radix with vaul and sonner; Node 26, the current LTS; and TypeScript 5.9.3, which create-next-app still pins (§8.4).
- Two seeded demo workers, switched from the demo banner (B17).
- Deletion runs at the first start or request after the wait, since there's no cron (§8.5).
- "भेजें" shares a document as text, and the PDF goes from Files (§6.5, §7.2).
- Features freeze at 3 pm on 30 Nov, and the never-cut work goes in the demo script's order (§11).
- Insights (F18) waits for the finale. The restore code came into Round 2 on 28 Nov (B24).
- A clip belongs to the card its turn made. The turn that answers the card, such as "haan ji, sahi hai", isn't kept (B22).
- An outbox entry arrives as a waiting card and saves on the tick, so no entry skips its read-back (B26).
- A worker's clips stop at 4 MB, so the export ZIP fits in one response (B22).
