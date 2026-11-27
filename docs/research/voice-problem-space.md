# Voice problem space: evidence and ranked opportunities

Research date: 24 November 2026. Scope: the problem space only. Hackathon rules and the Wispr Flow API are covered in `hackathon-and-wispr-flow.md`.

## How to read this

- Every claim carries a link. A claim tagged **UNVERIFIED** comes from a search-engine summary, press coverage of an unpublished report, or a page that blocked automated reading. I did not read the primary text, so check before quoting it on a slide.
- **Vendor** or **competitor** marks a source that sells something in the space.
- Quotation marks mean the text appeared verbatim in what I read. Everything else is paraphrase.
- Key headcounts were cross-checked across two tools: ASHAs and developers between Exa and Firecrawl, voice users between Firecrawl and web search. Where sources disagree, both figures are shown.

---

## 1. Gaps in voice dictation today

**AI cleanup changes meaning, and users notice.**
- One user who can't type because of hand injuries posted that Wispr Flow "regularly removes keywords from sentences, like "not", "never", and "before"". They gave the example of "never merge a change like this" coming out as "merge a change like this", and said one tweet needed 12 corrections. [X post](https://x.com/theo/status/2102703393043005737), as reported by [Digg](https://digg.com/ai/ve5pkh0s). This is one user's account.
- Wispr asked its critics what was wrong. More than 700 people answered, against an expected 50 ("We thought we'd get about 50 responses"). Wispr traced some of the accuracy complaints to an Auto Cleanup setting that changed words users hadn't asked it to change. [Digital Trends](https://www.digitaltrends.com/computing/wispr-flow-asked-its-haters-what-was-wrong-and-more-than-700-people-answered/)
- A Mac power user comparing the two apps wrote: "More critically, Wispr Flow will change my wording through AI. I won't permit AI to write for me. I just want my dictated text with spelling and grammar corrected." [MPU Talk forum, March 2026](https://talk.macpowerusers.com/t/giving-wispr-flow-pro-and-superwhisper-pro-a-three-month-trial/44304?page=2)
- A count of 290 people's verdicts across 40 Reddit threads found Wispr Flow praised for speed (14 people) and cleanup (13), and criticised for price (20) and privacy (6). In the same count, a lawyer argued that the AI apps fail as dictation apps because they show no live text and their spoken commands are weak. [MetaWhisp roundup, Oct 2026](https://metawhisp.com/blog/best-mac-dictation-app-reddit/) (**competitor**; Reddit blocks automated reading, so this secondary count stands in for the threads).
- An HN user who switched tools four times "found WisprFlow the least accurate of the 4". [HN 49747122](https://news.ycombinator.com/item?id=49747122)

**Editing by voice is still the weak half.**
- A paying Aqua Voice customer on HN: "I found that issuing editing commands and having them recognized/executed often took a lot longer than making an edit myself (which I can't do while in dictation mode)." [HN 43641515](https://news.ycombinator.com/item?id=43641515)
- A Talon user: "even halfway decent dictation, such as is available on iPhone, still needs much post-dictation editing." [HN 30118201](https://news.ycombinator.com/item?id=30118201)
- A Superwhisper feature request asks for a mode "that allows users to use voice as an editing interface, not just for transcription". [Superwhisper feedback board](https://feedback.superwhisper.com/feedback/p/voice-command-mode-turn-dictation-into-text-editing)
- What exists: Wispr Flow's Command Mode rewrites selected text, or the text around the cursor, from a spoken instruction. It is off by default, sits under Settings → Experimental, needs a paid plan or an active trial, and on iOS "editing text in place is not currently working". [Wispr docs](https://docs.wisprflow.ai/articles/4816967992-how-to-use-command-mode)
- Former Dragon users miss its custom vocabulary and voice commands. Nuance's current Dragon Professional runs only on Windows. [MetaWhisp roundup](https://metawhisp.com/blog/best-mac-dictation-app-reddit/) (**competitor**)

**What users list as missing.** The Product Hunt Orbit Awards thread for AI dictation apps collected these wishes: programmable voice commands, offline support, AI commands such as "reply to this email", text expanders and templates, platform-aware formatting, and deeper mobile integration. [Product Hunt](https://www.producthunt.com/p/producthunt/meet-the-winners-of-the-2025-orbit-awards-for-ai-dictation-apps)

**Other complaints.**
- Reliability and overlay placement: the Flow Bar could cover Gmail's send button or the macOS Dock, and users reported outages and inconsistent performance. [Digital Trends](https://www.digitaltrends.com/computing/wispr-flow-asked-its-haters-what-was-wrong-and-more-than-700-people-answered/)
- Privacy: a viral Reddit thread from February 2026 said Context Awareness sends screenshots to the cloud. **UNVERIFIED**; the only source is a [competitor blog](https://dictaflow.io/blog/wispr-flow-trust-gap-viral-reddit-psa-2026.html).
- An HN commenter also alleged third-party mining of voice metadata. Treat it as an allegation. [HN 50341325](https://news.ycombinator.com/item?id=50341325)
- Dictation gives no live feedback: "the lack of real-time visual indication". [HN 44949429](https://news.ycombinator.com/item?id=44949429)

## 2. India: code-mixed speech, Indic input, people who speak better than they type

**Voice is already a mass behaviour in India.**
- Google's then-SVP Prabhakar Raghavan, June 2023: "In India, about a third of our search queries are spoken. That is in contrast to like three or 4% in the US." [Inc42](https://inc42.com/buzz/about-third-search-queries-india-spoken-top-google-exec)
- The IAMAI-Kantar Internet in India 2024 report counts 140 million voice users among 886 million internet users, about 16%. The report itself phrases this as one in five. [IAMAI PDF](https://www.iamai.in/sites/default/files/research/Kantar_%20IAMAI%20report_2024_.pdf) (cross-checked in Firecrawl and the search summary)
- In the same report, 98% of internet users accessed content in Indic languages. **UNVERIFIED** (search summary of the same PDF).
- WhatsApp users send about 7 billion voice messages a day worldwide (2022 figure). **UNVERIFIED** (search summary of [WhatsApp blog](https://blog.whatsapp.com/making-voice-messages-better)).

**Many people speak better than they type.**
- The NSS Multiple Indicator Survey 2020-21 (ages 15-29) found that about 39.4% could copy-paste in a document (61.1% urban, 32.9% rural). ThePrint reported that 73% of youth can't send an email with an attachment. Both are self-reported. **UNVERIFIED**: [Factly](https://factly.in/data-nss-mis-report-highlights-the-stark-urban-rural-male-female-divide-in-ict-skills) returned 403, and the [ThePrint](https://theprint.in/india/india-has-1-trillion-digital-dream-but-73-youth-lack-basic-email-skills-shows-nsso-survey/1467605) figure came from a search summary. I found no NSS item on typing a message.

**Code-mixed speech is where ASR breaks.**
- The best reported Indic numbers are still high. Sarvam reports about 19% WER on IndicVoices for Saaras v3. **Vendor**, **UNVERIFIED** (search summary of [Sarvam blog](https://sarvam.ai/blogs/asr)).
- Deepgram reports that "Across models, Hinglish WER ranges from 26.97% to 69.53% on identical test audio." [Deepgram, May 2026](https://deepgram.com/blog/hinglish-voice-ai-speech-recognition) (**vendor**)
- An arXiv audit of real clinical interviews in Kannada, Hindi and Indian English found that some systems perform well on Indian English but struggle with code-mixed and vernacular speech, with gaps by speaker role and gender. [arXiv 2512.10967](https://www.arxiv.org/abs/2512.10967)
- The HiACC corpus paper reports a 30-50% relative WER increase on code-switched speech. **UNVERIFIED**: the [PMC page](https://pmc.ncbi.nlm.nih.gov/articles/PMC12329218/) returned a captcha.

**Primary complaints from users.**
- On Gemini: "the Gemini voice typing icon is converting my English and hinglish language conversation into Hindi devnagri script this is very annoying and disturbing." [Google Gemini community, June 2026](https://support.google.com/gemini/thread/441100232/the-gemini-was-typing-icon-is-changing-my-conversation-into-hindi-devnagri-script?hl=en)
- On auto-switching languages in Gboard voice typing on an Oppo phone: "Sorry you can't, you have to do it manually because Google keyboard is lacking this feature". [Oppo community, July 2025](https://community.oppo.com/thread/1907653432756404228)
- A third-party guide notes that Google's help pages give no Hindi-English dictation accuracy figure, and that Advanced voice typing does not list Hindi. [Sekin guide, Oct 2026](https://sekin.in/how-to-improve-hindi-english-voice-typing-accuracy-on-android/)

**Wispr Flow in India.** Data from [TechCrunch, May 2026](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/):
- India is Wispr's second-largest market and its fastest-growing.
- Indian usage is about 50:50 desktop and mobile, against 80:20 desktop-heavy in the US.
- India was 14% of installs but about 2% of in-app revenue (Sensor Tower).
- India pricing is ₹320 a month on annual plans, against $12 elsewhere. The long-term goal is ₹10-20 a month.
- Hinglish came first, other Indian languages are planned within 12 months, and growth comes from WhatsApp and social apps.
- Counterpoint's Neil Shah: "India is the ultimate stress test for voice AI."
- Wispr says Flow writes Hindi in romanized form and that Hinglish has to be selected manually. **UNVERIFIED** (search summaries of [Wispr blog](https://wisprflow.ai/post/supporting-languages) and [Wispr guide](https://wisprflow.ai/dictation-blogs/best-dictation-apps-for-accents-and-multilingual-users)).

**Public infrastructure.** Bhashini reports more than 100 million monthly inferences (January 2025) and voice support in 22-23 languages. **UNVERIFIED** (search summary; [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2093333)).

## 3. Professions where typing and documentation are the bottleneck

| Profession | Evidence of pain | Already being addressed by |
|---|---|---|
| **Police (FIRs)** | Pune: FIR registration "may come down to 20 to 30 minutes" with AI, from 2-3 hours today ([FPJ, Apr 2026](https://www.freepressjournal.in/pune/ai-to-speed-up-fir-registration-in-pune-pilot-begins-at-baner-police-station)). "Currently, India only has one computer/laptop for 11 police personnel." Complainants are "often required to sign a document they cannot read or fully comprehend." The brief proposes that "Speech-to-text shall convert oral statements into a digital FIR copy", read back to the complainant before registration ([Takshashila, Nov 2025](https://takshashila.org.in/content/publications/20251103-LEPF-Policy-Brief-AI-Assisted-FIR-Registration.html)). | Pune pilot; Kerala (Bhashini), Hyderabad AI-CopWriter and Delhi CCTNS Hindi voice typing. **UNVERIFIED** ([Deshabhimani](https://english.deshabhimani.com/deshabhimani-english-/kerala-news/kerala-police-speech-to-text-bhashini-ai-icps-63134), [IndiaAI](https://indiaai.gov.in/news/delhi-police-introduces-ai-based-hindi-voice-typing-facility-to-lodge-fir)) |
| **Pharma medical reps (DCRs)** | The daily call report is "a form that gets filled in from memory at 7 PM, after the MR has completed 8–12 calls over 9 hours" ([Kinematic](https://www.kinematicapp.com/blog/pharma-medical-rep-tracking-india-dcr-rcpa), **vendor**). A sales head: "I have hundreds of reports a day and I don't trust any of them." ([Drema case study](https://www.drema.in/portfolio/reproute-pharma-field-force-app), **vendor**). Estimated 30-45 minutes per rep per day on DCRs, an unsourced estimate ([RaftLabs](https://www.raftlabs.com/blog/pharma-sales-force-automation-india), **vendor**). A union newsletter records reps resisting a GPS-enabled app with daily submission, and salaries withheld for not logging in ([FMRAI newsletter, Dec 2024](http://www.fmrai.org/doc_uploads/fmrainews/FMRAI-NL-December-2024.pdf), primary). | Orange voice DCR ([vendor](https://orangelab.co.in/modules/daily-call-reporting)), RepRoute, other field-force apps |
| **Frontline health (ASHA, anganwadi)** | Workers keep paper registers and enter the same data again in apps; one ASHA juggles seven apps ([MDPI Bihar study](https://mdpi.com/2227-9032/13/17/2223), [New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/), [ThePrint on anganwadi workers](https://theprint.in/ground-reports/tamil-nadus-anganwadi-workers-are-drowning-in-data-duties-apps-otps-digital-surveillance/2630552/)). All **UNVERIFIED** (search summaries). No hour-level figure found. | No voice-first register tool found |
| **Teachers** | Teachers spend 19.1% of school hours teaching (NIEPA study, not made public) ([The Wire](https://m.thewire.in/article/education/elections-teachers-malko-newton)). 66% of Delhi teachers named non-academic work their biggest hurdle ([Accountability Initiative](https://accountabilityindia.in/blog/relooking-non-teaching-roles-of-government-school-teachers/)). Both **UNVERIFIED**. | None specific found |
| **Doctors** | Primary care visits in India last about 2 minutes. **UNVERIFIED** (press coverage of [BMJ Open 2017](https://www.fiercehealthcare.com/practices/length-patient-visits-bmj-open-primary-care-doctors)). 87.5% of resident doctors report burnout symptoms. **UNVERIFIED** ([Deccan Chronicle](https://www.deccanchronicle.com/nation/survey-flags-burnout-among-resident-doctors-1967161)). In US trials, ambient scribes cut note time by about 0.36 hours a day. **UNVERIFIED** ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC12858090)). | **Crowded.** The NHA picked EkaCare for an ambient voice scribe under ABDM, **UNVERIFIED** ([AIM](https://analyticsindiamag.com/ai-news/nha-selects-ekacare-for-ai-voice-scribe-in-public-health-facilities)) |
| **Courts and lawyers** | Stenographer shortages in Delhi district courts ([LatestLY](https://www.latestly.com/agency-news/india-news-district-courts-facing-acute-shortage-of-stenographers-circular-6461962.html)). Kerala made AI witness transcription mandatory ([Moneylife](https://moneylife.in/article/kerala-becomes-1st-state-to-make-aibased-witness-recording-mandatory-in-all-courts/78510.html)). Both **UNVERIFIED**. Little evidence on advocates themselves. | **Crowded.** Adalat AI; Supreme Court ASR-SHRUTI |
| **Field sales, generally** | Reps spend 28% of their time selling (Salesforce, 2023 edition), **UNVERIFIED** ([Salesforce](https://www.salesforce.com/news/stories/sales-research-2023/)). The figure that 94% of Indian reps say activity logging has become stricter is **UNVERIFIED** (the [PDF](https://salesforce.com/content/dam/web/en_in/www/documents/pdf/sales_trends_in_india.pdf) was unreadable). | Generic CRM voice add-ons (Sage Copilot, Voice2Force), **vendor** |
| **Shopkeepers (kirana, GST)** | Thin evidence. Vendor and startup claims about English-first SaaS, plus a MicroSave case on accent and item-name variation ([MicroSave](https://www.microsave.net/2019/07/12/munshig-digital-assistant-for-grocery-stores/)). No survey found. | **Crowded.** Khatabook, OkCredit, Dukaan AI; "WisprDukaan" was submitted to the last Wispr challenge |
| **Gig workers** | Thin evidence. Fairwork found only 1 of 12 platforms gave workers terms in a language they understand ([Fairwork India 2023](https://citapp.iiitb.ac.in/wp-content/uploads/2023/11/Fairwork-India-2023-report.pdf), **UNVERIFIED**). | n/a |

## 4. Accessibility

- **Apple Voice Control regressions.** In macOS 26, Apple acknowledged four bugs: "delete that" removes only the last character, "new paragraph" is typed as text, "new line" lags about two seconds, and the cursor disappears in Mail. [Aestumanda, Sept 2025](https://www.aestumanda.com/technology/2025/09/apple-acknowledges-voice-control-bugs-macos-26/)
- **Dictation and Voice Control can't run at the same time** on a Mac. **UNVERIFIED** (search summary of [Apple support](https://support.apple.com/guide/mac-help/mh40719)).
- **Last challenge's winner.** NoHandsPilot won the Builders track of the WeMakeDevs × Wispr Flow challenge in November 2026. Its builder: "Wispr Flow let me write by voice, but I still couldn’t open apps, switch tabs or click anything." [WeMakeDevs winners](https://www.wemakedevs.org/wispr/projects) (read with both Firecrawl and Exa)
- **Impaired speech.** In the Speech Accessibility Project's Parkinson's data, baseline ASR had 36.3% WER against 3.4% for typical speech, and 23.7% after fine-tuning. **UNVERIFIED** ([JSLHR 2024](https://pubs.asha.org/doi/10.1044/2024_JSLHR-24-00122)). The OpenAI Build Week first prize in "Apps for Your Life" went to Second Voice, which predicts sentences from partial speech for people with dysarthria. [OpenAI](https://developers.openai.com/blog/build-week-winners)
- **Dyslexia.** At about 96% accuracy, expect a mistake every twenty words, and wrong homophones are hard to catch when proofreading. **UNVERIFIED** ([U. Michigan Dyslexia Help](https://dyslexiahelp.umich.edu/latest/tech-overview-speech-recognition-software/)).
- **Blind users in Indic languages.** Visually impaired users type 13-15 characters a minute on Indic keyboards. Speech input is under-studied and error-prone. **UNVERIFIED** ([Springer chapter](https://rd.springer.com/chapter/10.1007/978-3-030-29381-9_18), [IFIP 2019](https://dl.ifip.org/IFIP-LNCS-11746/hal-02544545)).
- **RSI.** Carpal tunnel prevalence was 13.1% among 648 Chennai computer professionals. **UNVERIFIED** (PubMed abstract via search, [PMID 16984790](https://pubmed.ncbi.nlm.nih.gov/16984790/)).
- **Who pays.** Employers in the US pay for speech recognition as a reasonable accommodation. JAN gives the example of a journalist with bilateral carpal tunnel whose employer "installed speech recognition software". Across all accommodations, the median one-time cost was $300. [JAN: cumulative trauma](https://askjan.org/publications/Disability-Downloads.cfm?action=download&pubid=381981&pubtype=pdf), [JAN: costs](https://askjan.org/publications/Topic-Downloads.cfm?action=download&pubid=962628&pubtype=pdf)

## 5. Developers and students (Scaler's audience)

- **Coding by voice is now standard in the big tools.** Karpathy's original vibe-coding post said "I just talk to Composer with SuperWhisper so I barely even touch the keyboard". **UNVERIFIED** (secondary reproduction, [Simon Willison](https://simonwillison.net/2025/Feb/6/andrej-karpathy/)). Cursor shipped realtime voice chat with agents on 6 November 2026 ([changelog](https://www.cursor.com/changelog/voice-chat)). Claude Code, Codex and Cursor each added a voice mode in the past year ([LeadDev, Oct 2026](https://leaddev.com/technical-direction/engineers-are-coding-out-loud)).
- **Developers ramble into dictation and hand it to agents.** "I just ramble off the desired outcome and some broad architectural guidelines into wisprflow" ([HN 50346417](https://news.ycombinator.com/item?id=50346417)). "For very long inputs, it's almost guaranteed I'll use voice mode." ([LeadDev](https://leaddev.com/technical-direction/engineers-are-coding-out-loud))
- **Where it breaks.** AssemblyAI's post says dictating to Claude Code "breaks in four predictable ways":
  - mangled identifiers
  - lost syntax
  - false starts and self-corrections that the agent executes literally
  - missing destination context: "The same words mean different things depending on where they land."

  [AssemblyAI, 23 Nov 2026](https://assemblyai.com/blog/voice-coding-dictate-to-coding-agents) (**vendor**; AssemblyAI also launched a Dictation API in September 2026, [HN 49722559](https://news.ycombinator.com/item?id=49722559)). LeadDev adds that one engineer suspects being a non-native English speaker hurts recognition, and that speaking removes the thinking pause that typing gives.
- **Interview prep.**
  - India's graduate employability fell to 42.6%, and graduates scored 55.1% on communication. **UNVERIFIED** ([Mercer Mettl GSI 2025](https://resources.mettl.com/research/india-graduate-skill-index-2025/)).
  - Thinking aloud while coding is itself a source of anxiety: "Despite its importance, opportunities for structured practice remain limited". A non-native speaker's apologies were misread by the AI as uncertainty. [arXiv 2507.14418](https://arxiv.org/html/2507.14418v1)
  - An observed whiteboard interview raised stress and lowered scores. **UNVERIFIED** ([FSE 2020](https://2020.esec-fse.org/details/fse-2020-papers/140/Does-Stress-Impact-Technical-Interview-Performance-)).
  - **Scaler already runs a live voice AI mock interview**, also **UNVERIFIED** ([scaler.com/ai-mock-interview](https://scaler.com/ai-mock-interview)). NeetCode added scored voice debriefs, **UNVERIFIED** ([NeetCode](https://neetcode.io/practice/ai-coding)).
- **Voice notes to study notes.** Thin evidence. I found vendor pages for Hindi lecture transcription ([Soniox](https://soniox.com/soniox-app/use-cases/hindi-lecture-transcription), **vendor**) but no survey of Indian students' note-taking pain.

## 6. Prior art: hackathons and products

**The most relevant prior art: WeMakeDevs × Wispr Flow "No Hands" challenge**, held 16-31 October 2026, winners announced 6 November 2026. [Winners page](https://www.wemakedevs.org/wispr/projects), [all projects](https://www.wemakedevs.org/wispr/projects/all), [LinkedIn post](https://www.linkedin.com/posts/wemakedevs_two-winners-two-creative-voice-first-projects-activity-7524448765844520960-Qyr3)
- Builders track winner: **NoHandsPilot**, voice control of a Mac (open apps, switch tabs, search), built after an accident left the builder unable to type.
- No-Code track winner: **Hot Seat**, pitch practice that checks a deck for inconsistencies and simulates investor questions.
- Other submissions to avoid cloning: RepoVoice ("teach Wispr Flow your codebase"), WisprDukaan, Hostel Khata, Unramble ("Ramble all week, submit on Friday"), Gist ("say it once, get the board"), DeckAgent, FlowDoctor for n8n, BenchWitness.

**Other voice hackathons.**
- ElevenLabs Worldwide Hackathon (February 2025):
  - GibberLink won globally (agents that switch to an audio protocol once they recognise each other as AI).
  - Hugo Tour Guide took first prize online.
  - Pep coached physical therapy by voice and vision.
  - Several winners were phone agents that call suppliers or businesses.
  - [ElevenLabs](https://elevenlabs.io/blog/announcing-the-winners-of-the-elevenlabs-worldwide-hackathon)
- AssemblyAI Voice Agents Challenge (August 2025): a shopping companion, a low-latency spell caster and a debate partner. [DEV](https://dev.to/devteam/congrats-to-the-assemblyai-voice-agents-challenge-winners-1ppk)
- OpenAI Build Week:
  - Second Voice (dysarthria)
  - veTriage, a vet reception triage tool already piloting at a clinic
  - Pulse, which listens during resuscitations and asks for confirmation when the evidence is unclear
  - [OpenAI](https://developers.openai.com/blog/build-week-winners)

**The pattern among winners.** They solve one person's concrete pain, often the builder's own (NoHandsPilot, Hot Seat), or a high-stakes moment where a voice agent confirms instead of guessing (Pulse, Second Voice). Novel demos also win (GibberLink).

**Flops.** Humane's AI Pin shut down in February 2025. Reviews cite inconsistent voice commands on a device with no screen to fall back on, and a phone app could do the same job. **UNVERIFIED** ([Engadget](https://www.engadget.com/ai/the-humane-ai-pin-debacle-is-a-reminder-that-ai-alone-doesnt-make-a-compelling-product-190119112.html), [IEEE Spectrum](https://spectrum.ieee.org/ai-gadgets-2024)). The lesson for us: voice has to be the fastest path, with a visible, correctable result.

---

## Ranked opportunities

Scores run from 1 (low) to 5 (high). Clone risk is how much of the idea a sponsor, the host or a deployed vendor already ships. A lower clone risk is better.

**Fit with this event.** The companion doc `hackathon-and-wispr-flow.md` records the event's five tracks (Civic services, Healthcare, Education, Small business, Everyday access) and the Round 2 rubric: voice-first experience 30%, India relevance 25%, working product 25%, originality 20%. Round 1 Activity 1 asks teams to "Pick one everyday task people in India do by typing, tapping or filling forms." The same doc notes two constraints that shape the demos below. For a third-party app, the only open Wispr channel is Flow typing cleaned text into a text field; the Voice Interface API is gated. And Flow's Backtrack feature already applies spoken self-corrections ([Wispr docs](https://docs.wisprflow.ai/articles/5373093536-how-do-i-use-smart-formatting-and-backtrack)). The event's city briefs (a Kannada grievance tool, a Hindi kirana voice ledger, a cab-booking assistant for elders) are illustrative examples, so copying one costs originality points.

| # | Opportunity | Severity | Audience | "Just talk" fit | Hidden depth | Clone risk | Event track |
|---|---|---|---|---|---|---|---|
| 1 | Speak once, get a verified structured record (Indic and code-mixed, frontline and field workers) | 5 | 5 | 5 | 5 | Medium | Civic services, Healthcare |
| 2 | Meaning-fidelity guard for AI dictation and voice edits | 4 | 4 | 5 | 4 | Low | Everyday access (needs an India angle) |
| 3 | Selection-free voice editing on mobile for hands-free and older users | 4 | 2 | 5 | 3 | High | Everyday access |
| 4 | Think-aloud coding-interview coach, fair to Indian English and Hinglish | 3 | 4 | 4 | 4 | High | Education (loose fit) |
| 5 | Spoken-intent compiler for coding agents | 3 | 4 | 4 | 4 | Medium-high | None |

### 1. Speak once, get a verified structured record

**Problem.** Frontline and field workers in India type the same facts into paper registers, app forms and WhatsApp, often at night from memory and often not in their own language. General dictation apps put text into one box at a time. They don't fill a whole form, check it, or read it back.

**Evidence.**
- Pune estimates AI could cut FIR registration from 2-3 hours to 20-30 minutes ([FPJ](https://www.freepressjournal.in/pune/ai-to-speed-up-fir-registration-in-pune-pilot-begins-at-baner-police-station)).
- Police have one computer per 11 personnel, and complainants sign documents they can't read ([Takshashila](https://takshashila.org.in/content/publications/20251103-LEPF-Policy-Brief-AI-Assisted-FIR-Registration.html)).
- Pharma reps write DCRs from memory at 7 PM ([Kinematic](https://www.kinematicapp.com/blog/pharma-medical-rep-tracking-india-dcr-rcpa), vendor), and their union contests daily reporting apps ([FMRAI](http://www.fmrai.org/doc_uploads/fmrainews/FMRAI-NL-December-2024.pdf)).
- ASHAs double-enter data across paper and seven apps (UNVERIFIED, [New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/)).
- 140 million Indians already use voice to get online ([IAMAI](https://www.iamai.in/sites/default/files/research/Kantar_%20IAMAI%20report_2024_.pdf)).

**What exists and the gap.**
- Vertical tools exist for one form each. Orange turns a rep's voice note into DCR fields ([vendor](https://orangelab.co.in/modules/daily-call-reporting)); state police run FIR pilots; EkaCare does clinical notes.
- Generic voice form-fill exists too (Smartsheet, Sage Copilot, the Speak to Forms extension), **vendor** ([Smartsheet](https://www.smartsheet.com/content-center/product-insights/product-updates/voice-powered-forms)). I found no evidence that these handle code-mixed Indic speech. **UNVERIFIED.**
- Wispr Flow types into whichever field has focus.
- The gap I found nowhere is a schema-agnostic engine that does all of this from one code-mixed utterance: fills many fields, validates units, dates and IDs, asks a follow-up for missing required fields, and reads the record back in the speaker's language for a spoken yes. That read-back step is exactly what Takshashila recommends for FIRs.

**Hidden depth.**
- Streaming code-mixed ASR
- Schema-guided extraction into JSON
- Field validators
- A dialogue loop for missing slots
- Hindi TTS read-back
- DOM mapping to fill an existing web form
- Offline capture with later sync (clinics have poor signal, per the [Drema case study](https://www.drema.in/portfolio/reproute-pharma-field-force-app))

**Where it applies / for whom.**
1. **Daily users, India.** Sizes are counts of potential users, not adopters.
   - 10.40 lakh ASHAs ([PIB, Sept 2026](https://www.pib.gov.in/PressNoteDetails.aspx?ModuleId=3&NoteId=160043&lang=1&reg=3); cross-checked against 10.29 lakh in [PIB, Jan 2025](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2096075))
   - 13.48 lakh anganwadi workers ([PIB, Feb 2024](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2003433&lang=2&reg=48))
   - more than 1 crore school teachers ([PIB, UDISE+ 2024-25](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2161543))
   - 21.41 lakh police in actual strength ([BPRD, as of 1 Jan 2023](https://bprd.mha.gov.in/uploads/pdf/1716639795_d6fce11ed56a985b635c.pdf))
   - medical reps estimated at 200,000 ([RaftLabs](https://www.raftlabs.com/blog/pharma-sales-force-automation-india), vendor) to more than 600,000 ([Salesforce India blog](https://www.salesforce.com/in/blog/field-execustion-for-indian-pharma/), UNVERIFIED); the sources disagree.

   **Global:** community health workers are 2.4 million as reported by 66 countries, which WHO says "cannot be considered as a global estimate" ([WHO A75/15](https://apps.who.int/gb/ebwha/pdf_files/WHA75/A75_15-en.pdf)), against an estimated 4.7 million ([Rotary, citing WHO and others](https://www.rotary.org/articles/2025/08/community-health-workers-form-essential-frontline-force)). The US has 1,571,400 wholesale and manufacturing sales reps ([BLS](https://www.bls.gov/ooh/sales/wholesale-and-manufacturing-sales-representatives.htm)).
2. **Settings.** Public health and nutrition schemes (NHM, Poshan), police stations, pharma and FMCG field forces, school administration, insurance and microfinance field agents (not researched).
3. **Who pays.**
   - Governments and schemes. Precedents: NHA procured an ambient voice scribe (UNVERIFIED, [AIM](https://analyticsindiamag.com/ai-news/nha-selects-ekacare-for-ai-voice-scribe-in-public-health-facilities)), Kerala High Court mandated Adalat AI (UNVERIFIED), Pune police ran a pilot.
   - Employers: pharma companies already buy field-force software.
   - Not the worker. Wispr's Indian users bring 14% of installs but only about 2% of revenue ([TechCrunch](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)).
4. **Adjacent markets.** The same engine could fill:
   - government scheme applications and civic grievances for citizens
   - MSME records across 7.9 crore Udyam-registered enterprises (March 2026, [PIB](https://www.pib.gov.in/PressNoteDetails.aspx?NoteId=158608&ModuleId=3&reg=6&lang=1))
   - clinic intake for 13,86,157 registered allopathic doctors ([PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2148365&lang=2&reg=48))
   - insurance claims and field inspections globally

**Smallest demo-able slice (solo dev).** One web form, for example an ASHA home-visit record or a grievance form, with about 8 fields. The flow:
1. The user dictates one Hinglish sentence through Wispr Flow into a single box. This uses the open text-field channel and needs no gated API.
2. An LLM with a JSON schema fills the fields.
3. Validators flag a missing or implausible field, and the app asks for it.
4. Hindi TTS reads the record back.
5. "Haan" submits.

Show five scripted utterances, including one with a self-correction. Skip offline sync and the DOM-filling extension, and name them as next steps.

### 2. Meaning-fidelity guard for AI dictation

**Problem.** AI cleanup and voice-edit rewrites sometimes flip meaning: they drop "not", change numbers, swap names. The people who depend on dictation most (RSI, motor impairment, dyslexia, blind users) are the least able to proofread every line.

**Evidence.**
- A user's dictation drops "not", "never" and "before" ([X](https://x.com/theo/status/2102703393043005737), via [Digg](https://digg.com/ai/ve5pkh0s)).
- Auto Cleanup changed words users hadn't asked it to change ([Digital Trends](https://www.digitaltrends.com/computing/wispr-flow-asked-its-haters-what-was-wrong-and-more-than-700-people-answered/)).
- "I won't permit AI to write for me" ([MPU Talk](https://talk.macpowerusers.com/t/giving-wispr-flow-pro-and-superwhisper-pro-a-three-month-trial/44304?page=2)).
- Lawyers and former Dragon users want literal dictation ([MetaWhisp](https://metawhisp.com/blog/best-mac-dictation-app-reddit/), competitor).
- Wrong homophones are hard to catch for dyslexic writers (UNVERIFIED, [U. Michigan](https://dyslexiahelp.umich.edu/latest/tech-overview-speech-recognition-software/)).
- Command Mode replaces your selection with an LLM rewrite ([Wispr docs](https://docs.wisprflow.ai/articles/4816967992-how-to-use-command-mode)).

**What exists and the gap.** Users can switch cleanup off, and per the MetaWhisp summary Wispr's help pages say Auto Cleanup can be set to None. That trades polish for safety. I found no tool that keeps the cleanup and checks it: one that aligns the raw transcript against the cleaned text, flags semantic changes (negation, numbers, dates, named entities, modal verbs), and offers a one-tap revert or a spoken confirmation. For this event it needs an India angle, such as catching a dropped "nahi" or a changed rupee amount in Hinglish.

**Hidden depth.**
- Token alignment between the raw ASR output and the cleaned text
- An NLI or contradiction check
- Number, date and entity diffing, including Hinglish and romanized Hindi
- A risk score that decides when to interrupt
- A spoken prompt such as "You said *never*; I wrote *merge*. Keep it?"

**Where it applies / for whom.**
1. **Daily users.** Everyone using AI dictation: Wispr Flow alone logged more than 2.5 million downloads between October 2025 and April 2026 ([TechCrunch citing Sensor Tower](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)). The heaviest users rely on dictation for access: an estimated 1.3 billion people worldwide experience significant disability ([WHO](https://www.who.int/news-room/fact-sheets/detail/disability-and-health)), and India counted 2.68 crore people with disabilities in 2011, 20.3% of them with a movement disability (UNVERIFIED, [UN Stats, Census of India presentation](https://unstats.un.org/unsd/demographic-social/meetings/2017/new-york--disability-egm/Session%204/India.pdf)).
2. **Settings.** Legal and medical dictation, where meaning errors carry liability; email and chat; accessibility setups.
3. **Who pays.** Dictation vendors, as an SDK or quality layer; enterprises with compliance needs; employers through accommodation budgets ([JAN](https://askjan.org/publications/Topic-Downloads.cfm?action=download&pubid=962628&pubtype=pdf)).
4. **Adjacent markets.** QA for clinical scribes (the UCLA trial noted clinically significant inaccuracies, UNVERIFIED, [EurekAlert](https://www.eurekalert.org/news-releases/1107474)); court transcription QA; checking meeting summaries; any LLM rewrite step.

**Smallest demo-able slice.** Wispr's open channel delivers only the cleaned text, so the app records the same audio itself and runs its own raw ASR in parallel, then:
- shows a colour-coded diff between the raw and cleaned versions, with one-click restore
- seeds 30 sentences (Hinglish and English) with injected meaning changes and reports the catch rate live

### 3. Selection-free voice editing on mobile for hands-free and older users

**Problem.** People who can't use their hands, and older users who find small touch targets hard, can dictate but can't reliably fix what they dictated, especially on phones.

**Evidence.**
- Apple Voice Control regressions in macOS 26 ([Aestumanda](https://www.aestumanda.com/technology/2025/09/apple-acknowledges-voice-control-bugs-macos-26/)).
- Editing commands are slower than editing by hand ([HN 43641515](https://news.ycombinator.com/item?id=43641515)).
- Wispr's iOS in-place editing is "not currently working" ([Wispr docs](https://docs.wisprflow.ai/articles/4816967992-how-to-use-command-mode)).
- Indian usage is half mobile ([TechCrunch](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)).

**What exists and the gap.** Command Mode covers desktop rewrites, and NoHandsPilot (last challenge's winner) covers desktop navigation. The open gap is mobile, Android especially: precise edits that resolve references ("the second sentence", "the word before Tuesday") in Indian languages, with visible confirmation. Avoid anything that looks like NoHandsPilot or the event's cab-booking city brief.

**Hidden depth.** Resolving spoken references to text spans, a small edit grammar layered over an LLM fallback, highlight-then-confirm before every change, and undo history.

**Where it applies / for whom.**
1. **Daily users.** India: about 20% of 2.68 crore people with disabilities have a movement disability (UNVERIFIED, [UN Stats](https://unstats.un.org/unsd/demographic-social/meetings/2017/new-york--disability-egm/Session%204/India.pdf)). Add people with RSI. Global: 1.3 billion with significant disability ([WHO](https://www.who.int/news-room/fact-sheets/detail/disability-and-health)).
2. **Settings.** Work, education, messaging.
3. **Who pays.** Employers through accommodation ([JAN](https://askjan.org/publications/Disability-Downloads.cfm?action=download&pubid=381981&pubtype=pdf)), users, assistive-technology programmes (not researched for India).
4. **Adjacent markets.** Hands-busy work such as driving, cooking, and lab or factory floors.

**Smallest demo-able slice.** A web text editor that is usable on a phone, with five voice operations (select, replace, delete, move, undo), each confirmed with a highlight before it applies.

### 4. Think-aloud coding-interview coach

**Problem.** Candidates have to code and explain at the same time. Practice tools score the code or the conversation, not the two together, and they can misread non-native speech as uncertainty.

**Evidence.**
- [arXiv 2507.14418](https://arxiv.org/html/2507.14418v1): participants struggled to balance thinking, talking and coding; silent pauses went unaddressed; a non-native speaker was misjudged.
- Graduate employability is 42.6% and communication scores 55.1% (UNVERIFIED, [Mettl](https://resources.mettl.com/research/india-graduate-skill-index-2025/)).

**What exists and the gap.**
- Scaler's own AI voice mock interview (UNVERIFIED, [Scaler](https://scaler.com/ai-mock-interview)).
- NeetCode voice debriefs (UNVERIFIED).
- Hot Seat won the last challenge with an AI that asks you questions ([WeMakeDevs](https://www.wemakedevs.org/wispr/projects)).
- The remaining gap is narrow: syncing speech with code edits on one timeline, flagging silent stretches and places where the explanation and the code disagree, and feedback that tolerates Indian English and Hinglish.

**Hidden depth.** Real-time streaming ASR, keystroke and code-snapshot sync, rubric scoring, and calibration for fairness across accents.

**Where it applies / for whom.**
1. **Daily users.** AICTE approved 14.90 lakh B.Tech seats for 2024-25 ([Indian Express](https://indianexpress.com/article/education/after-slump-aicte-data-shows-uptick-in-btech-seats-2024-25-records-8-year-high-9641917/)); that is intake, not graduates. India has 21.9 million developers on GitHub and the world more than 180 million ([GitHub Octoverse 2025](https://github.blog/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/)).
2. **Settings.** Campus placements, upskilling platforms, bootcamps.
3. **Who pays.** Edtechs such as Scaler (bundled), students (small amounts), employers for candidate preparation.
4. **Adjacent markets.** Viva and oral exams, system-design practice, spoken-English coaching for client-facing roles.

**Smallest demo-able slice.** One problem with a Monaco editor. Record voice and code snapshots, then show a timeline of talk, silence and edits with three pieces of feedback tied to timestamps. **Warning:** pitch it as an add-on that fits Scaler's existing tool, not a replacement for it.

### 5. Spoken-intent compiler for coding agents

**Problem.** Developers ramble into dictation and paste the result into agents. False starts, contradictions and mangled identifiers become literal instructions.

**Evidence.**
- AssemblyAI's four failure modes ([AssemblyAI](https://assemblyai.com/blog/voice-coding-dictate-to-coding-agents), vendor).
- The ramble-into-Wispr workflow ([HN 50346417](https://news.ycombinator.com/item?id=50346417)).
- A non-native accent hurting recognition, and the lost thinking pause ([LeadDev](https://leaddev.com/technical-direction/engineers-are-coding-out-loud)).

**What exists and the gap.**
- Cursor's voice chat ([changelog](https://www.cursor.com/changelog/voice-chat)) and Claude Code's voice mode (UNVERIFIED, [TechCrunch](https://techcrunch.com/2026/03/03/claude-code-rolls-out-a-voice-mode-capability/)).
- Wispr's Backtrack already applies spoken self-corrections ([Wispr docs](https://docs.wisprflow.ai/articles/5373093536-how-do-i-use-smart-formatting-and-backtrack)), and its dictionary covers custom words ([Wispr docs](https://docs.wisprflow.ai/articles/4052411709-teach-flow-your-words-with-the-dictionary)).
- RepoVoice already tackled codebase vocabulary at the last challenge ([WeMakeDevs](https://www.wemakedevs.org/wispr/projects/all)).
- What remains open: spotting contradictions and ambiguity and asking back before the agent runs, and turning a Hinglish ramble into a spec with acceptance criteria. None of the event's five tracks covers developer tools, which is why this ranks last.

**Hidden depth.** Contradiction detection, matching identifiers against a repo symbol index, spec generation and a clarifying-question loop.

**Where it applies / for whom.**
1. **Daily users.** India has 21.9 million developers on GitHub, projected to reach 57.5 million by 2030; there are more than 180 million worldwide ([GitHub Octoverse 2025](https://github.blog/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/), cross-checked in [ET](https://m.economictimes.com/tech/technology/github-projects-57-5-million-developers-in-india-by-2030-overtaking-us/articleshow/124905585.cms)).
2. **Settings.** Product engineering, students on Scaler projects, no-code builders.
3. **Who pays.** Developers and employers, who already pay for Cursor, Claude Code and Wispr. Coding-tool vendors, as a feature.
4. **Adjacent markets.** Voice-to-ticket (Jira and Linear), voice-to-spec for product managers, voice prompts for any agent.

**Smallest demo-able slice.** A side panel: dictate through Wispr, then show the "compiled" prompt next to the raw one (identifiers linked to real symbols, contradictions and open questions listed). Send the compiled prompt to Claude Code and show the naive prompt failing beside it.

### Considered but not ranked

- **Code-mixed script and vocabulary fidelity.** Users get the wrong script, for example Hinglish forced into Devanagari ([Google community](https://support.google.com/gemini/thread/441100232/the-gemini-was-typing-icon-is-changing-my-conversation-into-hindi-devnagri-script?hl=en)), or one voice language at a time in Gboard ([Oppo community](https://community.oppo.com/thread/1907653432756404228)). Wispr already ships Hinglish and plans more Indian languages ([TechCrunch](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)), so treat this as the input layer for #1, not a product.
- **Hinglish lecture to study notes.** No survey of student pain turned up, and vendors already sell Hindi lecture transcription ([Soniox](https://soniox.com/soniox-app/use-cases/hindi-lecture-transcription), vendor). Not recommended.

---

## Considered and already built (don't clone)

| Idea | Who already does it |
|---|---|
| Ambient clinical scribe for Indian doctors | EkaCare with NHA (UNVERIFIED, [AIM](https://analyticsindiamag.com/ai-news/nha-selects-ekacare-for-ai-voice-scribe-in-public-health-facilities)); a UCLA trial of DAX and Nabla (UNVERIFIED, [PubMed](https://pubmed.ncbi.nlm.nih.gov/41497288/)) |
| Court dictation and transcription | Adalat AI, ASR-SHRUTI (UNVERIFIED, [ThePrint](https://theprint.in/ground-reports/4000-indian-courts-have-done-away-with-typing-an-ai-revolution-is-on/2770297)) |
| FIR by voice | Pune, Kerala, Hyderabad, Delhi pilots ([FPJ](https://www.freepressjournal.in/pune/ai-to-speed-up-fir-registration-in-pune-pilot-begins-at-baner-police-station)) |
| Voice DCR for medical reps | Orange ([vendor](https://orangelab.co.in/modules/daily-call-reporting)) |
| Kirana khata and billing by voice | Khatabook, OkCredit, Dukaan AI; WisprDukaan and Hostel Khata at the last challenge ([WeMakeDevs](https://www.wemakedevs.org/wispr/projects/all)) |
| Hands-free OS control | NoHandsPilot, last challenge's winner ([WeMakeDevs](https://www.wemakedevs.org/wispr/projects)) |
| Voice editing of selected text | Wispr Command Mode ([docs](https://docs.wisprflow.ai/articles/4816967992-how-to-use-command-mode)) |
| Codebase vocabulary for dictation | RepoVoice ([WeMakeDevs](https://www.wemakedevs.org/wispr/projects/all)) |
| Voice mock interviews and pitch practice | Scaler AI mock interview (UNVERIFIED), Hot Seat ([WeMakeDevs](https://www.wemakedevs.org/wispr/projects)) |
| Voice chat with coding agents | Cursor ([changelog](https://www.cursor.com/changelog/voice-chat)), Claude Code (UNVERIFIED) |
| Hinglish dictation | Wispr Flow ([TechCrunch](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)) |

## Open gaps in this research

- No hour-level data on ASHA or teacher documentation time.
- No survey of Indian shopkeepers, gig workers or lawyers on typing or voice.
- No primary Reddit threads (they block automated reading); the MetaWhisp count is a competitor's secondary source.
- Several Indian figures (NSS ICT skills, NIEPA, Salesforce India) need the primary PDFs before they go on a slide.
