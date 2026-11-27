# Round 2: prior art, adoption, who pays, launch and field risks

Researched 27 November 2026. I ran about 40 web searches and fetches and read four primary documents: the Indus Action brief on validating construction workers, the CAG audit of the Delhi construction workers' welfare board, the NSO telecom survey press note, and the opening pages of a July 2026 tender from Bihar's construction workers' welfare board. Law, scheme rules, help lines and e-Shram counts are in `domain-rules.md`. Voice and dictation evidence is in `voice-problem-space.md`. This file does not repeat either.

How to read the sources:

- I opened and read four documents: the Indus Action brief, the CAG audit of the Delhi board, the NSO press note, and pages 1 to 10 of the Bihar tender except page 3. Figures and quotes from those four are checked against the documents. Every other figure and quote comes from the search engine's summary of the linked page, which I did not open, so confirm it at the source before quoting it.
- **(secondary)** marks press, blogs, vendor pages, investor notes, and figures an NGO or company reports about itself.
- **(unverified)** marks claims where sources disagree, the date is unclear, or I could not tie the figure to a specific document.

## The short version

- **I found no tool in India that does what this idea does.** None of them lets a worker keep a spoken record of their own days, rates, payments and advances and turn it into a welfare board statement or a claim file. Other people hold the pieces. Contractor attendance apps such as PagarBook keep the same data for the employer, India Labourline builds claim files after a dispute has started, and Haqdarshak's agents fill in scheme forms (section 1).
- **The closest match is a policy proposal.** Indus Action's 2025 brief recommends a "hybrid worker passbook". What makes it workable for boards, in the brief's assessment, is that employers confirm entries by OTP and the worksite is photographed with a location and time stamp.
- **Abroad, apps for workers to log their own hours exist, and their published counts are small.** The US Department of Labor's timesheet app reported more than 35,000 iOS downloads by June 2022, and Australia's Record My Hours 13,439 in its first five months. Neither has published how many people kept logging (section 1).
- **Phones are common, but women often don't have their own.** In early 2025, 48.4% of rural women aged 15 and over owned a mobile phone, against 80.7% of rural men, yet 76.3% of rural women had used one in the past three months. Shared phones explain much of the gap (NSO, section 2).
- **The money exists but is hard to reach.** Boards hold large unspent cess balances. Their administrative spending is capped at 5% of each year's expenses, and Delhi's board exceeded the cap in three of the four years audited. In July 2026 Bihar's board tendered a three-year contract for an outside agency to run worker help centres in 12 cities, and those centres must draft wage complaints for workers (section 3).

## 1. Prior art in India

### Welfare access tools

| Tool | What it does | Scale (source, date) | What it lacks that this idea covers | Stalled or failed? |
|---|---|---|---|---|
| Haqdarshak | Trained local agents, mostly women, use its app to check eligibility and file scheme applications. It also sells a software platform to corporate and government clients ([Acumen](https://acumen.org/case-studies/haqdarshak/)) **(secondary)** | 6.68 million citizens reached from April 2015 to November 2024 ([Haqdarshak impact analysis 2025](https://haqdarshak.com/annual_impact_analysis_2025)) **(unverified)**. NITI Aayog's Frontier Tech page gives 7.6 million families, more than 5,000 schemes and 36,000 women agents, undated ([NITI](https://frontiertech.niti.gov.in/story/a-revolution-for-indias-welfare-how-ai-is-helping-families-access-public-schemes/)) **(unverified)**. For construction: enrolment camps for the board card in more than 10 states, and 1,500+ workers helped in one Palghar block by early 2023 ([IDR](https://idronline.org/article/rights/improving-acces-tobuilding-and-other-construction-workers-bocw-cards/)) **(secondary)** | It files the application but keeps no record of the work behind it, so the 90-day proof still has to come from an employer or a self-declaration. It does not track wages or dues. Every case takes an agent's time | Active. Revenue moved from fees charged to citizens toward CSR and corporate clients ([Acumen](https://acumen.org/case-studies/haqdarshak/)) **(secondary)** |
| Jugalbandi (AI4Bharat, Microsoft, OpenNyAI) | WhatsApp bot that takes text or voice in Indian languages, transcribes it with AI4Bharat models and answers questions about government schemes ([Microsoft, 2023](https://news.microsoft.com/source/asia/features/with-help-from-next-generation-ai-indian-villagers-gain-easier-access-to-government-services/)) | At launch in May 2023 it covered 10 of 22 scheduled languages and 171 of about 20,000 government programmes ([TechCrunch, 24 May 2023](https://techcrunch.com/2023/05/24/microsoft-ai-chatgpt-reaches-rural-india/)) **(secondary)**. I found no later user count | It answers questions. It keeps no personal record and produces no document | Unclear. The code continues as open-source Jugalbandi Manager, which ships Bhashini speech models with Azure as a fallback ([OpenNyAI on GitHub](https://github.com/OpenNyAI)). I found no dated deployment or usage figure after 2023 **(unverified)** |
| myScheme | Government scheme search and eligibility checker run by NeGD under MeitY ([myScheme](https://www.myscheme.gov.in/about)) | More than 1,000 schemes as of 22 September 2023 ([Digital India](https://www.digitalindia.gov.in/initiative/myscheme/)) **(unverified)**. I found no user count | Discovery only. No help applying and no record of work | Still rolling out: Uttarakhand launched it on 10 December 2025 ([NeGD](https://negd.gov.in/?p=10579)) **(unverified)** |
| e-Shram portal and app | National register of unorganised workers. The portal has run in all 22 scheduled languages through Bhashini since 7 January 2025 ([ThePrint, January 2025](https://theprint.in/economy/bhashini-enabled-e-shram-portal-now-available-in-all-22-scheduled-languages/2435662)) **(secondary)**. The mobile app launched on 24 February 2025 ([PIB, March 2025](https://labour.gov.in/sites/default/files/pib2109828.pdf)) **(unverified)** | Registration count: see `domain-rules.md` section 5 | It records who the worker is and their trade. It holds no days, wages or dues. Registration is "only an entry point" (`domain-rules.md` section 5) | Active |
| UMANG | Government services app. It carries SAMADHAN wage-claim filing (`domain-rules.md` section 3) | No current user count found **(unverified)** | A route to forms. It holds no evidence | Active |

### Worker organisations and helplines

| Organisation | What it does | Scale (source, date) | What it lacks that this idea covers | Stalled or failed? |
|---|---|---|---|---|
| Aajeevika Bureau and India Labourline | Helpline and walk-in centres that take wage complaints, gather evidence, and mediate or file claims (`domain-rules.md` sections 3 and 8) | About 57,000 cases registered, 22,000 resolved and ₹70 crore recovered, from a June 2026 chart on Aajeevika's site ([Aajeevika](https://aajeevika.org/what-we-do-program/)) **(unverified)**. In its first year, to June 2022: 3,600 cases and ₹2.1 crore ([Scroll, 2022](https://scroll.in/article/1029692/rs-2-crore-in-9-months-a-helpline-is-assisting-workers-in-recovering-wages)) **(secondary)** | It starts after the dispute. Counsellors rebuild the facts from memory, photos and phone numbers. Nothing helps the worker keep a record while working | Growing. More likely a partner than a rival, because the app's case summary could be a counsellor's intake (our inference) |
| SEWA | Trade union of self-employed women. In April 2025 it launched a blockchain "digital passport" with the Algorand Foundation so members can store documents and reach health and welfare services ([PR Newswire, April 2025](https://www.prnewswire.com/in/news-releases/millions-of-informal-female-workers-in-india-can-now-access-health-care-and-welfare-services-with-a-new-digital-passport-initiative-302441321.html)) **(secondary)** | 32 lakh members in 18 states ([The Core, May 2025](https://www.thecore.in/business/from-sarees-to-smartphones-mirai-chatterjee-from-sewa-on-how-rural-women-are-redefining-digital-adoption-835796)) **(secondary)**. The April 2025 release says about 3.5 million in eight states. The two disagree | It is an identity and document wallet and keeps no record of work or wages | Active |
| Jan Sahas and the Migrants Resilience Collaborative (MRC) | MRC, launched in 2020 with Jan Sahas at its core, links migrant households to social security. Partner NGOs register households on an MRC tech platform and track their applications ([GoodWeave, September 2025](https://goodweave.org/together-with-jan-sahas-goodweave-expands-protections-for-workers-in-indias-carpet-supply-chain/)) **(secondary)** | Target: 10 million migrant households in 100 districts over five years ([Punekar News, August 2020](https://www.punekarnews.in/?p=67640)) **(secondary)**. The same release says Jan Sahas had registered more than 58,000 workers with construction boards in the preceding months **(unverified)**. One partnership: 556 households on the platform and 508 social security applications by July 2025 ([GoodWeave](https://goodweave.org/together-with-jan-sahas-goodweave-expands-protections-for-workers-in-indias-carpet-supply-chain/)) **(secondary)** | A caseworker system. The worker does not hold the record | No public progress figure against the 10 million target found **(unverified)** |
| Gram Vaani and Mobile Vaani | IVR community media: callers on basic phones record and hear voice messages. Saajha Manch is its service for low-wage migrant workers ([MIT Solve](https://solve.mit.edu/solutions/7355)) **(secondary)** | An IVR survey of resident workers found 17% registered with a welfare board, undated ([Pulse4Development](https://pulse4development.com/resources/mobile-vaani-survey-of-resident-workers/)) **(unverified)** | No personal record and no document output. Its strength is reaching feature phones | Current status not found |
| Indus Action | Delhi NGO. It says it helped the Delhi board run registration camps at labour chowks and set up a 24/7 helpline ([The Wire](https://m.thewire.in/article_pdf/government/the-delhi-construction-boards-journey-of-affecting-change-in-non-functional-govt-departments)) **(secondary)**, undated | Not applicable | It works on the board's side of the process | Active. Author of the brief below |

### The Indus Action brief

[Indus Action (2025), *Innovations for Construction Worker Validation Protocols*, by Umang Kamra](https://indusaction.org/wp-content/uploads/2025/11/Innovations_For_Construction_Worker_Validation_protocols_IApdf.pdf). The page header reads "Indus Action Report 2024" and the citation line gives 2025. It maps registration practice in eight states (Chhattisgarh, Delhi, Gujarat, Maharashtra, Punjab, Rajasthan, Telangana, Uttar Pradesh), drawing on interviews with officials, trade unions, civil society groups and lawyers across seven states. I read the whole document and checked its tables against page images.

- **Scale of the system.** "As of July 2024, states have registered more than 5.65 crore construction workers and collected more than 1.12 lakh crores in cess funds cumulatively since its implementation, with around 66,000 crores of balance available", citing MoLE's 2024 Rajya Sabha answer.
- **Verification is loose.** Approval rests on the registering official's "satisfaction". Most states phone the employer or the worker. The brief rates phone checks low on administrative viability because "concerns about inclusion errors and database validity still persist".
- **Employers often won't confirm.** They may be unable to attest "due to a short-term engagement, inability to recall the work, or compliance fears for unregistered contractors". Phone checks put "an undue burden on the applicant to negotiate the validation with their employers, who may hesitate to attest".
- **Three proposals:**
  1. Peer references. A labour chowk worker could get a reference "from any two registered construction workers".
  2. A live, geotagged video from the worksite. Strong proof, but it "might compel workers to depend on intermediaries".
  3. A hybrid worker passbook: a paper passbook signed by employers, plus a digital version with "OTP validation for the employer's number, serving as a digital signature" and "Geotagged and timestamped images of the workplace or worksite". The brief calls this the best balance.
- **The passbook has legal roots.** Section 13 of the BOCW Act 1996 made the worker's identity card double as an employment diary that employers fill in and authenticate, and MoLE's 2018 Model Welfare Schemes suggested a passbook or diary. The brief recommends "popularising the physical passbook", which suggests it is not in common use (our inference). The OSH Code repealed the BOCW Act from 21 November 2025 (s.143(1)(m), per `domain-rules.md` section 1). Whether the Codes or the 2026 rules keep a diary duty is unverified.
- **Validation should happen once.** The brief wants it to be "a one-time activity, carried out only at the registration stage".

So a digital work record has policy support, and the brief comes close to this idea. It also spells out what makes such a record count with a board: someone other than the worker confirms it, and the evidence carries a location stamp.

### Jobs and skilling platforms

| Platform | What it does | Scale (source, date) | What it lacks | Status |
|---|---|---|---|---|
| Apna | Job matching that started with blue- and grey-collar work | Claims 5.9 crore job seekers and 7 lakh employers. FY25 loss ₹50 crore, with revenue down ([Inc42, 2025](https://inc42.com/buzz/apna-narrows-fy25-loss-to-inr-50-cr-even-as-revenue-dips)) **(secondary)**. More than half of listed jobs are now white-collar ([NewsBytes](https://www.newsbytesapp.com/news/business/apna-uses-ai-to-match-blue-collar-workers-aims-rs150cr-revenue/tldr)) **(secondary)**, undated | Matching only. No record of work done or money owed | Active, but it has shifted toward employer-paid and white-collar hiring |
| LabourNet | Skilling enterprise for informal workers | Nothing found | Not researched | **(unverified)** |

### Ledger and attendance apps

| App | What it does | Scale (source, date) | Voice, growth, and who holds the record | Status |
|---|---|---|---|---|
| Khatabook | Digital credit ledger for small shops | FY24 revenue ₹102.7 crore, up from ₹80.88 crore; net loss ₹116.24 crore ([YourStory, November 2024](https://cwv.yourstory.com/2024/11/ms-dhoni-backed-khatabook-clocks-rs-1027-cr-revenue-cuts-losses-7-in-fy24)) **(secondary)**. Over 10 million monthly active users claimed in 2021 ([TechCrunch](https://techcrunch.com/?p=1888997)) **(unverified)** | No voice feature found. Growth method not found | Still loss-making in FY24 |
| OkCredit | Digital credit ledger for small shops | 800 million transactions worth $40 billion in 2020 ([YourStory, March 2021](https://yourstory.com/2021/03/product-roadmap-fintech-startup-okcredit-800-million-transactions)) **(secondary)**. FY25 loss ₹23 crore, down 34% ([Inc42](https://inc42.com/buzz/tiger-global-backed-okcredit-narrows-fy25-loss-by-34-to-inr-23-cr/)) **(secondary)** | No voice feature found. It grew through the ledger itself. Each entry sends the customer an SMS or WhatsApp message; about 3 in 10 people who get a merchant's reminders are merchants themselves, and many install the app; two merchants joined free for every one paid for ([Lightspeed](https://lsvp.com/stories/empowering-indias-60m-offline-merchants/)) **(secondary)**, undated. It grew "without deploying a single foot-on-street" ([YourStory, June 2019](https://yourstory.com/2019/06/tiger-global-funding-startup-okcredit-y-combinator)) **(secondary)** | Still loss-making in FY25 |
| PagarBook | Staff attendance and payroll for employers | More than 7 million Google Play downloads, with construction its largest use case ([Petpooja blog](https://blog.petpooja.com/industry-business-guides/payroll-software-construction-india/)) **(secondary)**, a vendor page, undated | Same data as this idea (days, half days, overtime, advances), held by the employer | Active |
| WorkPe, Hazri, The Hajiri App, HajariBook | Attendance registers (hazri) for contractors and site supervisors. Hazri works offline and syncs later ([WorkPe](https://play.google.com/store/apps/details?id=com.msm.WorkPe), [Hazri](https://hazri.pages.dev/), [The Hajiri App](https://apps.apple.com/us/app/the-hajiri-app/id1470437130), [HajariBook](https://apps.apple.com/us/app/-/id1661537437)) **(secondary)** | No figures | Held by the employer | Active |

The days, rates and advances this idea records are already being digitised, but by the contractor. The worker does not hold that register, and a dispute is usually the moment the two accounts differ. OkCredit's growth loop works because the other party receives a message. Here the other party is the contractor, so the same loop could provoke the pushback described in section 5. Our inference is that growth has to run through peers and unions instead.

### Worker-held hour logs abroad

| App | What it does | Uptake (source, date) | Notes |
|---|---|---|---|
| DOL-Timesheet (US Department of Labor) | Workers log hours and breaks, and the app works out wages due. DOL says the log can support a pay dispute ([DOL, 30 June 2022](https://www.dol.gov/newsroom/releases/whd/whd20220630)) | iOS downloads "more than 35,000" as of 29 June 2022, per the same release **(unverified)**. First released in May 2011 ([DOL release](https://www.dol.gov/newsroom/releases/whd/whd20110509)) **(unverified)**; I took the date from the URL | The Android version arrived in 2022, eleven years after iOS |
| Jornaler@ (NDLON, US) | Day labourers log hours and pay, report wage theft to a worker centre and warn others about bad employers. Funded by the painters' union IUPAT and launched in New York, Detroit and Houston ([Cornell ILR](https://www.ilr.cornell.edu/worker-institute/news/new-smartphone-app-helps-day-laborers-report-abuse-fight-wage-theft); [NBC News](https://www.nbcnews.com/news/latino/phone-app-jornaler-helps-immigrant-day-workers-combat-wage-abuse-n686931)) **(secondary)** | No numbers published | New America warned that such apps could shift the burden of documentation onto workers ([New America](https://www.newamerica.org/?p=30260)) **(unverified)** |
| Record My Hours (Fair Work Ombudsman, Australia) | Workers record hours and job details ([Fair Work](https://www.fairwork.gov.au/tools-and-resources/record-my-hours-app)) | 13,439 downloads from 11 February to 30 June 2017, at 177 a day during promotions against 52 a day without ([Fair Work FOI document](https://fairwork.gov.au/sites/default/files/2024-05/ia-2101.pdf)) **(unverified)** | Downloads only. No figures on continued use |

DOL and Fair Work report downloads only, and Jornaler@ published no numbers at all. None of the three says how many people kept logging.

### Government and Bhashini voice bots

- **Kisan e-Mitra**, the PM-KISAN chatbot, launched in September 2023 ([News On AIR](https://newsonair.gov.in/union-minister-kailash-choudhary-launches-pm-kisan-ai-chatbot-kisan-e-mitra-in-new-delhi)) **(secondary)**. It takes voice in 11 languages through Bhashini. PIB says it handles more than 20,000 queries a day and has answered over 95 lakh ([PIB, 2025](https://pib.gov.in/PressReleasePage.aspx?PRID=2146922)) **(unverified)**. Another report says 8,000 a day ([TelecomTalk](https://telecomtalk.info/?p=1002484)) **(secondary)**. The two are probably from different dates.
- **e-Shram** runs in 22 languages through Bhashini (table above).
- **Bhashini's VYOMA challenge** (2026) funds offline, voice-first assistants in Indian languages. Total prizes are up to ₹80 lakh, and 20 shortlisted teams get development kits ([Tribune](https://www.tribuneindia.com/news/business/digital-india-bhashini-division-current-ai-and-kalpa-impact-launch-vyoma-innovation-challenge-to-advance-multilingual-edge-ai-innovation/)) **(secondary)**.

The bots answer questions about schemes, and e-Shram registers workers. None of them keeps a citizen's own records or acts on them.

### What is left for this idea

These searches found three pieces, each with a near neighbour, and no tool that combines them for India's informal workers:

1. **A record the worker controls, kept by voice as the work happens.** Neighbours: contractor hazri apps, which the employer holds, and DOL-Timesheet and Record My Hours, which are abroad and small.
2. **Turning that record into a board statement or a claim file.** Neighbours: Haqdarshak files scheme applications, and India Labourline builds claims.
3. **One helper serving many workers.** Neighbours: Haqdarshak's agent app and MRC's caseworker platform.

## 2. Adoption evidence

### Phones and internet: NSO telecom survey, 2025

Source: [Comprehensive Modular Survey: Telecom 2025, NSO press note, 29 May 2025](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/may/doc2025529560001.pdf). Fieldwork ran from January to March 2025 and covered 1,42,065 people. It is newer than CAMS 2022-23. The figures cover everyone aged 15 and over, not informal or low-income workers in particular.

| Aged 15 and over | Rural men | Rural women | Urban men | Urban women |
|---|---|---|---|---|
| Own a mobile phone | 80.7% | 48.4% | 90.0% | 71.8% |
| Used a mobile phone in the last three months | 89.5% | 76.3% | 95.0% | 86.8% |
| Own a smartphone, among phone owners | 79.2% | 75.6% | 89.4% | 86.2% |
| Used the internet in the last three months | 72.1% | 57.6% | 85.5% | 74.0% |
| Sent a message with an attached file in the last three months | 67.2% | 50.9% | 79.1% | 65.8% |

- **Shared phones.** NSO counts a shared phone as owned only by the person who uses it most: "joint ownership of a single mobile phone is not considered; in such cases, ownership is determined based on the majority use criterion". So about 28% of rural women used a phone that, by NSO's rule, belongs to someone else: that is the gap between those who used one (76.3%) and those who own one (48.4%). Many of these are probably shared household phones (our inference).
- **Cross-check.** Business Standard's reading of the same release matches: 51.6% of rural women aged 15 and over have no phone of their own, and 76.3% used one ([Business Standard, 29 May 2025](https://www.business-standard.com/india-news/digital-india-divide-nso-rural-women-mobile-phone-ownership-gap-125052901804_1.html)) **(secondary)**. The smartphone row comes from the note's text, and I checked the other four rows against an image of the table on page 5.
- **Young women are online, often on someone else's phone.** Among rural women aged 15 to 24, 95.7% had used a mobile phone and 91.1% the internet in the last three months, but only 51.7% owned a phone (same note, page 5). For ages 15 to 29, 56.9% of rural women own a phone, against 81.2% of rural men (figure 2).
- **Households.** 85.5% of households have at least one smartphone, and 86.3% have internet access at home (same note).

### Wider internet use and the gender gap

- **IAMAI-Kantar, Internet in India 2025.** 958 million active internet users, about 57% of them (548 million) rural. 38% of the population, about 579 million people, are not active users ([YourStory, January 2026](https://yourstory.com/2026/01/indias-internet-user-base-crosses-950-million-2025-iamai-report); [Business Today, 29 January 2026](https://www.businesstoday.in/technology/news/story/indias-internet-user-base-tops-950-million-as-rural-growth-ai-drive-adoption-513353-2026-01-29)) **(secondary)**. I did not open the report.
- **GSMA Mobile Gender Gap Report 2025.** Across low- and middle-income countries, women are 14% less likely than men to use mobile internet, and 61% of women own a smartphone ([GSMA press release, 2025](https://www.gsma.com/newsroom/press-release/progress-closing-the-mobile-internet-gender-gap-stalls-in-lmics-gsma-mobile-gender-gap-report-2025)) **(unverified)**. For India, Dawn reported that 39% of women use mobile internet ([Dawn](https://www.dawn.com/news/amp/1911146)) **(secondary)** **(unverified)**. The report PDF was too large to fetch, and a 2026 edition exists that I did not read.

### Voice

`voice-problem-space.md` section 2 covers voice search (about a third of Google queries in India were spoken, 2023) and IAMAI's 2024 count of voice users. I found no 2025 figure for voice notes or voice search in Indian languages.

### Literacy

- **Bihar's migrant workers.** In its July 2026 tender, the Bihar construction workers' board says about 20.1% of Bihar's migrant workers are illiterate, 45.8% have primary or partial secondary schooling, and 34.1% have secondary or higher education. It cites "recent state surveys" without naming them ([Bihar BOCW Board RFP, 23 July 2026](https://betastate.bihar.gov.in/file_2/FileUpload/2026/Aug/06-Aug-2026/35/DyPage/e8e2e4c1-bd10-4c7a-bf6e-356ef6ec5118.PDF)).
- **A proxy for app skills.** By the NSO table above, only 50.9% of rural women aged 15 and over had sent a message with an attached file in the past three months.
- **Digital literacy among casual workers.** One article citing government data puts basic digital literacy at 13% for rural casual agricultural labourers and 30% for urban casual workers ([The Migration Story](https://themigrationstory.com/?p=3246)) **(secondary)** **(unverified)**, undated.

### What the numbers mean for this idea

- **The data supports a voice-first design.** About half of rural women aged 15 and over do not send attachments, and a fifth of Bihar's migrant workers cannot read.
- **An app alone will miss many women.** Half of rural women aged 15 and over do not own a phone, and many use someone else's. Our inference is that a shared-phone mode (a separate PIN, nothing played aloud by default) and a helper mode run through unions both matter.

## 3. Who pays

### What a board may spend on administration

- **The cap is 5% of the board's yearly expenses, not of the cess fund.** BOCW Act 1996 s.24(3) says a board's administrative expenses in a financial year "should not exceed five per cent of the total expenditure incurred during that year", as quoted by the CAG ([CAG Report No. 2 of 2025, Delhi](https://cag.gov.in/webroot/uploads/download_audit_report/2025/Report-No.-2-of-2025_WBOCW-Delhi_English-%2826-05-2025%29-06890a3413d2de8.61856030.pdf), para 4.3). The Code on Social Security 2020, s.108(3), carries the same cap ([India Code](https://www.indiacode.nic.in/indiacode/bitstream/123456789/16823/1/aA2020-36.pdf)) **(unverified)**; I saw that clause only in a cut-off search snippet.
- **Delhi exceeded it.** Administrative spending was 7.19% of total expenditure in 2019-20, 11.01% in 2020-21, 1.52% in 2021-22 (the year of large ex-gratia payments) and 7.67% in 2022-23. The board spent ₹66.18 crore in all in 2022-23, so the cap allowed about ₹3.3 crore ([CAG Report No. 2 of 2025](https://cag.gov.in/webroot/uploads/download_audit_report/2025/Report-No.-2-of-2025_WBOCW-Delhi_English-%2826-05-2025%29-06890a3413d2de8.61856030.pdf), table 4.4).
- **Karnataka exceeded it by far more:** 7.81% to 99.93% during 2017-22 ([CAG Karnataka 2025, chapter VI](https://cag.gov.in/uploads/download_audit_report/2025/Chapter-VI--Functioning-of-KBOCWWB-068a5aa5ccfd4e1.76581141.pdf)) **(unverified)**.
- **Meanwhile, cess money sits unspent.** Nationally, ₹1.12 lakh crore had been collected and about ₹66,000 crore was unspent as of July 2024 ([Indus Action, 2025](https://indusaction.org/wp-content/uploads/2025/11/Innovations_For_Construction_Worker_Validation_protocols_IApdf.pdf), citing MoLE's 2024 Rajya Sabha answer). The Delhi board alone held ₹3,579.05 crore in March 2023 ([CAG](https://cag.gov.in/webroot/uploads/download_audit_report/2025/Report-No.-2-of-2025_WBOCW-Delhi_English-%2826-05-2025%29-06890a3413d2de8.61856030.pdf)).

So a board that buys software pays from a small, audited administrative budget, one that Delhi and Karnataka have already overspent, unless the service is booked as welfare spending. Whether outsourced registration counts as administration or welfare is unverified.

### Precedents: boards and ministries using outside organisations

| Buyer | Provider | For what | Terms | Source |
|---|---|---|---|---|
| Bihar BOCW Welfare Board (tender, July 2026) | An agency to be chosen on quality and cost (QCBS). I did not check whether a contract was awarded | Set up and run Bihar Shramik Sewa Kendras in 12 cities: Patna, Gurugram, Noida, Mumbai, Guwahati, Bengaluru, Hyderabad, Kolkata, Surat, Coimbatore, Ludhiana and Chennai. The duties include walk-in help for "wage delays", "identity validation/ verification services", "biometric and digital registration", links to welfare schemes, and "Close coordination with employers" on disputes. Each centre must "Formally register claims regarding non-payment of wages". If the counsellor's mediation with the employer fails, the centre must "draft and escalate formal complaints to the local factory inspectorate or labour court" | Three years, extendable year by year with a 5% increase. Centres must run within 60 days of the work order. EMD ₹5 lakh, bids due 7 September 2026. Staff per centre: two labour officers (up to ₹60,000 a month each), a welfare counsellor (₹50,000), an MIS manager (₹35,000) and six support staff (₹20,000 each). That comes to at most ₹3.25 lakh a month per centre, or about ₹39 lakh a month for all 12, before rent and equipment (our arithmetic). Equipment per centre includes two laptops, two desktops and a fingerprint scanner. I saw no line for software, and I did not find how the agency is paid | [RFP BBOCWWB/BSSK/03/2026-27, 23 July 2026](https://betastate.bihar.gov.in/file_2/FileUpload/2026/Aug/06-Aug-2026/35/DyPage/e8e2e4c1-bd10-4c7a-bf6e-356ef6ec5118.PDF) |
| Ministry of Labour and Employment | Common Service Centres and State Seva Kendras | e-Shram registration | ₹20 per worker, free to the worker | [PIB release 1906432](https://pib.gov.in/PressReleasePage.aspx?PRID=1906432), 2022 or 2023 **(unverified)** |
| Haryana BOCW board | An agency | Awareness work for construction workers | RFP issued April 2022; terms not read | [Haryana Labour Department](https://storage.hrylabour.gov.in/uploads/labour_laws/Y2022/April/W1/D01/1648804591.pdf) **(unverified)** |
| Delhi BOCW board | Indus Action | Helpline and registration camps | Not known whether paid | [The Wire](https://m.thewire.in/article_pdf/government/the-delhi-construction-boards-journey-of-affecting-change-in-non-functional-govt-departments) **(secondary)** |
| Rajasthan Labour Department | Aajeevika Bureau | Labour Line helpline | Described as a partnership; terms not known | `domain-rules.md` section 8 |

### CSR and philanthropy

- **Haqdarshak** earns from CSR teams and corporate clients who pay it to run access programmes ([Acumen](https://acumen.org/case-studies/haqdarshak/)) **(secondary)**. The Clinton Foundation lists a 2025 commitment of about $7.5 million over five years toward Haqdarshak's goal of reaching 100 million families ([Clinton Foundation](https://www.clintonfoundation.org/?p=107372)) **(unverified)**.
- **Jan Sahas** is a 2023 grantee of the Audacious Project ([Audacious Project](https://audaciousproject.org/grantees/jan-sahas)). MRC was launched in 2020 with backing from Indian philanthropies ([Deccan Herald, 2020](https://www.deccanherald.com/india/philanthropic-communities-join-hands-to-help-migrants-871713.html)) **(secondary)**.
- I found no construction company paying for worker registration through CSR **(unverified)**.

### Government AI and language money

- **Bhashini's VYOMA challenge** offers prizes up to ₹80 lakh in total (section 1).
- **Bhashini's Grand Innovation Challenge** is listed on MyGov ([MyGov](https://innovateindia.mygov.in/bhashini-challenge/)). A third-party page says it gives staged grants to startups, but I found no amounts **(unverified)**.
- I found no IndiaAI grant aimed at this use.

### Three paths, with precedents

1. **Facilitation contracts from boards or labour departments.** Precedent: Bihar's 2026 tender for a three-year contract to run 12 worker help centres. The app would be the tool inside an agency's or NGO's bid, or a module a board buys directly. This path has the most money, but procurement is slow and administrative budgets are capped.
2. **Per-application fees through assisted channels.** Precedents: MoLE pays CSCs ₹20 per e-Shram registration, and SAMADHAN filing costs ₹30 at a CSC (`domain-rules.md` section 3). The unit price is small, so it needs volume, and CSCs already own the channel.
3. **Licences to NGOs, funded by philanthropy or CSR.** Precedents: Haqdarshak's CSR-funded programmes, and the philanthropic backing behind Jan Sahas and MRC. This is the quickest way to start, but it depends on grants.

Workers themselves are unlikely to pay much. `voice-problem-space.md` notes that Wispr Flow's Indian users bring 14% of its installs but about 2% of its revenue, and Apna moved toward employer-paid, white-collar hiring (section 1).

## 4. Launch

### How comparable products reached their first users

- **OkCredit** grew through the other party. Each ledger entry sends the customer a message, and some customers became users ([Lightspeed](https://lsvp.com/stories/empowering-indias-60m-offline-merchants/)) **(secondary)**.
- **Haqdarshak** grew through trained local agents and enrolment camps ([NITI](https://frontiertech.niti.gov.in/story/a-revolution-for-indias-welfare-how-ai-is-helping-families-access-public-schemes/) **(unverified)**; [IDR](https://idronline.org/article/rights/improving-acces-tobuilding-and-other-construction-workers-bocw-cards/) **(secondary)**).
- **Delhi's board** relies on camps, pamphlets and banners at labour chowks, per the Delhi Government's March 2025 reply to the CAG ([CAG](https://cag.gov.in/webroot/uploads/download_audit_report/2025/Report-No.-2-of-2025_WBOCW-Delhi_English-%2826-05-2025%29-06890a3413d2de8.61856030.pdf), para 2.3). Delhi had 262 major labour chowks in 2021 ([Daily Pioneer, 2021](https://www.dailypioneer.com/2021/state-editions/mega-registration-drive-for-construction-workers.html)) **(secondary)** **(unverified)**.
- **Gujarat** sends labour officials in mobile health vans to register workers on the spot at sites and chowks ([Indus Action](https://indusaction.org/wp-content/uploads/2025/11/Innovations_For_Construction_Worker_Validation_protocols_IApdf.pdf)).
- **Record My Hours** downloads ran about three times higher during promotions (section 1).
- **MRC's** partner NGOs register households on its platform ([GoodWeave](https://goodweave.org/together-with-jan-sahas-goodweave-expands-protections-for-workers-in-indias-carpet-supply-chain/)) **(secondary)**.

Unions can bring workers in, and they also control a step in registration. In Delhi, a registered construction union can issue the 90-day certificate for labour chowk workers ([Delhi board notice](https://bocw.delhi.gov.in/hi/node/4560)) **(unverified)**, and one union leader put the number of construction unions in Delhi at 138 ([NewsClick](https://www.newsclick.in/delhi-govt-drive-register-construction-workers-many-glitches)) **(secondary)** **(unverified)**.

### Named partners for a pilot

| Segment | Organisation | Why it fits | Source |
|---|---|---|---|
| Delhi construction | Delhi Nirman Mazdoor Sangathan | A registered construction workers' union that has protested registration delays | [The Wire](https://thewire.in/labour/construction-workers-protest-delhi-labour-ministry) **(secondary)** |
| Delhi construction | National Campaign Committee for Central Legislation on Construction Labour (NCC-CL) | Brought the Supreme Court case on misuse of the cess. Its Subhash Bhatnagar has spoken publicly about registration abuse in Delhi | [Hans India, 5 November 2017](https://www.thehansindia.com/posts/index/National/2017-11-05/Construction-workers-funds-spent-on-laptops-SC-anguished/337629) **(secondary)**; [Scroll](https://scroll.in/article/895660/welfare-laws-for-construction-workers-may-be-failing-them-a-social-audit-in-delhi-finds) **(secondary)** |
| Delhi construction | Indus Action | Has worked with the Delhi board on its helpline and camps, and wrote the passbook proposal | [The Wire](https://m.thewire.in/article_pdf/government/the-delhi-construction-boards-journey-of-affecting-change-in-non-functional-govt-departments) **(secondary)**; [Indus Action](https://indusaction.org/wp-content/uploads/2025/11/Innovations_For_Construction_Worker_Validation_protocols_IApdf.pdf) |
| Bihari migrants in Delhi NCR | Bihar Shramik Sewa Kendras in Gurugram and Noida (operator unknown; bids closed 7 September 2026) | Board-funded help centres that must register wage claims and, when the counsellor's mediation fails, draft formal complaints. That is the job the app's case summary does. The tender says Delhi hosts 19.3% of Bihar's migrant workforce | [Bihar RFP](https://betastate.bihar.gov.in/file_2/FileUpload/2026/Aug/06-Aug-2026/35/DyPage/e8e2e4c1-bd10-4c7a-bf6e-356ef6ec5118.PDF) |
| Wage claims | India Labourline (Aajeevika Bureau and the Working People's Coalition) | Takes wage cases, and the app's case summary is its intake | [Aajeevika](https://aajeevika.org/what-we-do-program/); `domain-rules.md` section 8 |
| Migrants | Jan Sahas and MRC | Registers workers with construction boards and runs a caseworker platform | [GoodWeave](https://goodweave.org/together-with-jan-sahas-goodweave-expands-protections-for-workers-in-indias-carpet-supply-chain/) **(secondary)** |
| Domestic workers | National Domestic Workers' Movement (NDWM) | Works in 23 states and marked 40 years in March 2026 | [GAATW](https://gaatw.org/members/asia/127-membership/asia/545-ndwm) **(secondary)**; [Matters India, March 2026](https://mattersindia.com/2026/03/ndwm-marks-40-years-championing-domestic-workers-rights-dignity/) **(secondary)** |
| Domestic workers | SEWA | Union of informal women workers that already runs a digital ID wallet | [The Core, May 2025](https://www.thecore.in/business/from-sarees-to-smartphones-mirai-chatterjee-from-sewa-on-how-rural-women-are-redefining-digital-adoption-835796) **(secondary)** |
| Domestic workers | Bengaluru Domestic Workers' Trade Union | One of the unions campaigning for a domestic workers' law | [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/domestic-workers-demand-law-to-protect-their-rights-3575375) **(secondary)** |
| Gig workers | Indian Federation of App-based Transport Workers (IFAT) | National union of about 40,000 members. Its national general secretary is Shaik Salauddin | [Nonprofit Quarterly](https://nonprofitquarterly.org/how-indias-gig-worker-unions-are-fighting-for-change/) **(secondary)**, undated |
| Gig workers | Telangana Gig and Platform Workers Union (TGPWU) | About 10,000 members. With IFAT and the Vidhi Centre for Legal Policy, it sent amendments to Telangana's 2025 draft law on gig workers | [Nonprofit Quarterly](https://nonprofitquarterly.org/how-indias-gig-worker-unions-are-fighting-for-change/) **(secondary)**; [Siasat](https://www.siasat.com/telangana-gig-and-platform-workers-submit-changes-to-draft-welfare-bill-3213687/) **(secondary)** |

## 5. Field risks

### Fraud and fake beneficiaries

The CAG's audit of the Delhi board for 2019-20 to 2022-23 found these problems ([CAG Report No. 2 of 2025](https://cag.gov.in/webroot/uploads/download_audit_report/2025/Report-No.-2-of-2025_WBOCW-Delhi_English-%2826-05-2025%29-06890a3413d2de8.61856030.pdf), paras 2.5 and 4.1):

- **The database did not add up.** The board reported 12.90 lakh registrations up to May 2023. When audit asked for its beneficiary data in July 2023, it supplied complete records with images for only 1.98 lakh of the 6.96 lakh workers "stated to be registered".
- **Faces repeated.** In that data, 1.19 lakh beneficiaries were linked to 2.38 lakh images, 45 images were linked to 97 workers, and 29,453 images (14.8%) showed several faces or none. Face matching found 1,440 faces appearing in 3,116 images.
- **Money went out on that data.** The board paid ₹528.42 crore in ex-gratia to 9.48 lakh beneficiaries between 2019-20 and 2022-23, ₹5,000 at a time on four occasions.
- **Delhi's fix points away from self-kept records.** The Delhi Government replied in March 2025 that "video of each registered worker was being made mandatory at the time of migration and fresh registration in new portal of the Board".

Karnataka: the CAG's 2025 findings are in `domain-rules.md` section 2. A Deccan Herald report puts bogus labour cards at 1.5 lakh. Its URL slug reads "15l", most likely with the decimal point dropped. The same report quotes an official saying that maids, autorickshaw drivers and barbers are pushed onto the construction board because the unorganised workers' board has no cess fund ([Deccan Herald](https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbogus-labour-cards-swell-to-15l-karnataka-govt-plans-crackdown-3211474)) **(unverified)**.

Nationally, in November 2017, a CAG affidavit in the Supreme Court showed that some of about ₹29,000 crore in construction cess had gone on laptops and washing machines. Reports say less than 10% went to its purpose ([Hans India, 5 November 2017](https://www.thehansindia.com/posts/index/National/2017-11-05/Construction-workers-funds-spent-on-laptops-SC-anguished/337629); [Outlook](https://www.outlookindia.com/national/rs-29000-crore-fund-meant-for-construction-workers-spent-on-buying-laptops-revea-news-303946)) **(secondary)**. The petitioner was NCC-CL.

When audits find fraud, boards demand stronger proof: biometrics, video and third-party certificates. By that standard a worker's own log is weak evidence.

### Middlemen and fees

- **Delhi.** A Scroll report on a Delhi social audit describes a worker who got a card after a middleman pitched the benefits. NCC-CL's Subhash Bhatnagar alleged a nexus between labour officials and unions and said unions charge whatever fee they want for registration. The same report says the board had spent 6% of ₹2,548 crore collected in 2016 and 2017 ([Scroll](https://scroll.in/article/895660/welfare-laws-for-construction-workers-may-be-failing-them-a-social-audit-in-delhi-finds)) **(secondary)**.
- **Maharashtra.** A worker pays ₹85 to submit the registration form ([The Quint](https://www.thequint.com/news/india/why-construction-workers-missed-government-welfare-benefits-for-23-years)) **(secondary)**, about 2019.
- **e-Shram.** Registration is free, and CSC eGov warned operators that charging workers could get their IDs blocked ([Zee Business](https://zeebiz.com/personal-finance/news-e-shram-registration-doing-this-can-block-csc-vle-id-non-payment-and-initiate-legal-action-170140)) **(secondary)**.
- **Our inference.** In Delhi, a union certificate is the gate for labour chowk workers. A tool that lets workers document their own work cuts into a fee some unions charge, so the unions a pilot needs could see it as competition.

### Digital exclusion

- **Delhi's move online.** Delhi went online in November 2018, but by November 2022 only 1.39 lakh of 5.39 lakh workers' records had been moved to the e-District portal, so "most of workers could not avail the facility of online renewal" ([CAG](https://cag.gov.in/webroot/uploads/download_audit_report/2025/Report-No.-2-of-2025_WBOCW-Delhi_English-%2826-05-2025%29-06890a3413d2de8.61856030.pdf), para 2.3).
- **Renewals.** On GoI figures as on 14 July 2020, quoted by the CAG, 7.3% of Delhi's registered workers had renewed, against 74% nationally (same report, para 4.1).
- **Maharashtra.** Since February 2025, every applicant has had to visit a taluka centre for an ID check ([Indus Action](https://indusaction.org/wp-content/uploads/2025/11/Innovations_For_Construction_Worker_Validation_protocols_IApdf.pdf)).
- **Coverage.** A ministry estimate cited by IDR counts about 24 lakh active registrations across Delhi, Uttar Pradesh and Haryana, out of more than 1 crore workers ([IDR](https://idronline.org/article/rights/improving-acces-tobuilding-and-other-construction-workers-bocw-cards/)) **(secondary)**, undated.
- **e-Shram.** A 2021 opinion piece argued that e-Shram "takes digital literacy as granted" ([ThePrint, 2021](https://theprint.in/opinion/modi-govts-e-shram-takes-digital-literacy-as-granted-wont-help-unorganised-sector-workers/736087)) **(secondary)**.
- **Phones.** The gaps in women's phone ownership are in section 2.

### Fear of employers and misuse of data

- **Employers decline to confirm work.** The reasons are "a short-term engagement, inability to recall the work, or compliance fears for unregistered contractors", which leaves workers to "negotiate the validation with their employers" ([Indus Action](https://indusaction.org/wp-content/uploads/2025/11/Innovations_For_Construction_Worker_Validation_protocols_IApdf.pdf)).
- **Workers' fear.** I found no survey that measures workers' fear of retaliation. India Labourline's case volume (section 1) shows that workers do complain when a trusted intermediary carries the case.
- **Data.** I found no confirmed e-Shram breach. A hacker claimed a breach of the eMigrate labour portal, and CERT-In said it was "taking appropriate action" ([TechCrunch, via Yahoo](https://ca.finance.yahoo.com/news/hacker-claims-data-breach-indias-145213526.html)) **(secondary)**, date unclear. Civil society groups flagged gaps in workers' data rights on e-Shram in December 2021 ([CIS](https://cis-india.org/raw/cis-itfc-a-civil-society-agenda-for-e-shram-dec-21-pdf)) **(secondary)**.
- **States want tracking.** Bihar's 2026 tender asks for registration "to trace migrant movement profiles", and its centres must capture "biometric data, Aadhaar numbers, family dependency profiles", destination employer records and bank details ([Bihar RFP](https://betastate.bihar.gov.in/file_2/FileUpload/2026/Aug/06-Aug-2026/35/DyPage/e8e2e4c1-bd10-4c7a-bf6e-356ef6ec5118.PDF)). A worker deciding whether to speak names, sites and amounts into an app has reason to ask who else will see them.

### What held back similar efforts

- **Worker-held logs abroad** published modest download counts and nothing on continued use (section 1).
- **Jugalbandi.** I found no evidence that it scaled after launch.
- **Apna** moved toward employers and white-collar jobs.
- **Khatabook and OkCredit** were still losing money in FY24 and FY25 respectively, even after OkCredit's viral growth.
- **The statutory employment diary** in s.13 of the BOCW Act was law for nearly three decades, yet Indus Action's brief still had to recommend "popularising the physical passbook".
- **Delhi's own registration system** had an incomplete data migration, repeated faces and renewals at 7.3%.

## The strongest argument against

A log kept only by the worker does not change what a welfare board decides, and the board's 90-day statement is one of the two documents this idea is meant to produce.

- **Self-certifying states.** Where boards accept self-certification (Delhi, Bihar, Gujarat, Chhattisgarh, Uttar Pradesh and Telangana, per Indus Action and `domain-rules.md`), a worker can already declare their days and employers on a form. The app makes that declaration tidier, but it does not change the check: Delhi phones the employer, Telangana visits the declared site, and Uttar Pradesh approves automatically in three to four days (Indus Action, Table 1).
- **Third-party states.** Where boards want a certificate from someone else (Maharashtra, Rajasthan, Punjab, Karnataka), the log does not replace the signature.
- **The direction of travel.** Indus Action's own passbook gets its credibility from employer OTP and geotagged photos. Delhi, after the duplicate-face findings, is making video of every worker mandatory. Boards are moving toward third-party and biometric proof and away from records that workers keep themselves.
- **Asking employers to confirm brings back the original problem.** Contractors refuse because of "compliance fears" and short engagements.
- **Uptake abroad.** DOL-Timesheet, a US government app, reported more than 35,000 iOS downloads by June 2022, and Record My Hours 13,439 in its first five months. Neither has shown that workers keep logging.

What might weaken it (our inference, untested):

- **Lead with dues and claims.** Helplines already work from a worker's own evidence. Aajeevika's Labour Line asks callers for the contractor's name and number, photos of the attendance register and worksite, and the promised rate (`domain-rules.md` section 3). Treat the 90-day statement as a second output.
- **Add the cheapest attestation a board might accept.** Options are Indus Action's peer reference from two registered workers, a union stamp, or a voice confirmation from a co-worker.
- **Sell to the helper, not the worker.** A union organiser or Shramik Sewa Kendra staffer who logs for many workers turns a daily habit into part of a staff job. Bihar's tender budgets for a counsellor in each centre and requires the centre to draft wage complaints.

## Correction to domain-rules.md

`domain-rules.md` section 2 says self-certified applications get a physical worksite check "at least in Delhi". Indus Action's Table 1 (page 6, checked against the page image) attributes that practice to Telangana. For Delhi it lists phone checks with employers or contractors, and no further check when a trade union or trusted institutional employer issues the certificate. That line should say Telangana.

## Could not verify

- LabourNet's current status. Searches returned nothing.
- User numbers for UMANG and myScheme, and myScheme's current scheme count.
- Any Jugalbandi deployment or usage figure after 2023.
- Khatabook's FY25 results and current users; whether Khatabook or OkCredit offer voice entry; how Khatabook grew; OkCredit's current user count.
- GSMA's 2025 India figures (the PDF was over the fetch limit) and the 2026 edition.
- Phone and internet use among informal or low-income workers in particular. The NSO figures cover everyone aged 15 and over.
- TRAI figures on mobile use by gender or income. I did not find any.
- A national literacy figure for construction or casual workers.
- A survey that measures workers' fear of retaliation by employers.
- A construction company funding worker registration through CSR.
- Amounts for Bhashini's Grand Innovation Challenge, and any IndiaAI grant for this use.
- How the Bihar tender pays the agency. It is a scanned PDF of 51 pages. I read pages 1 to 10 except page 3, which give salary ceilings but no payment schedule.
- The date of the release setting the e-Shram ₹20 fee, and the release announcing the e-Shram app.
- The exact wording of CoSS s.108(3); whether the 2026 central rules restate the cap; whether outsourced registration counts as administrative spending. I dropped TaxClue's claim that rule 45 restates the cap, because rule 45 covers registration (`domain-rules.md` section 2).
- Whether the Codes or the 2026 rules keep the employment diary from s.13 of the BOCW Act.
- The paper attendance diaries from Aajeevika Bureau and Disha Foundation mentioned in the design spec.
- The Indus Action document's date. The cover says 2024 and the citation 2025. The design spec cites a February 2026 whitepaper, which may be a different document.
- The Karnataka bogus-card count. I read it as 1.5 lakh because the URL slug drops the decimal point.
- Haqdarshak's revenue (I found no filing) and its reach figures, and India Labourline's totals. All are self-reported.
- The date of the IFAT and TGPWU membership figures.
- Delhi's current list of unions authorised to issue 90-day certificates, and the claim of 138 construction unions.
- Which of Kisan e-Mitra's daily query figures (20,000 or 8,000) is current.
- PagarBook's download count, which comes from a vendor blog.
