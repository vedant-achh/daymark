# Scaler × Wispr Flow hackathon ("India Runs on Voice") and Wispr Flow as a platform

Researched 24 Nov 2026. Every claim links to its source. **UNVERIFIED** marks anything I could not confirm at a primary source. Where only a secondary source exists, I say so.

How the sources were read:

- **Official event page:** <https://hackos.scaler.com/wispr/>. I read it twice: once rendered with live data (Firecrawl, `maxAge: 0`) and once as raw HTML. They differ in places, and those places are noted below.
- **Participant dashboard source:** <https://hackos.scaler.com/wispr/dashboard.html>. The page is public, and its JavaScript embeds the round rules, rubrics and submission checklist as default text. That text is primary (Scaler's own code), but it is provisional in three ways:
  - The same code replaces its task defaults with data from the site's API at runtime.
  - The FAQ says each round's criteria are "shared in that round's details when it goes live".
  - The page ships a test-controls panel whose note reads: "Test controls only. Quality results and scores are simulated, not an AI assessment. Word limits for Activities 2 and 3 are proposed; the Activity 1 minimum, exact cutoff and timezone are TBD. Team changes lock when R2 starts. [...] The late first-choice Solo fallback also needs policy confirmation before production. Prize details remain unconfirmed."

  So treat anything sourced to "dashboard source" as **pre-release; re-check on 27 Nov**. I did not query the site's JSON API (`/api/hackathons/wispr/rounds`), which would have confirmed the live round config; the request was not permitted in this session.
- **Cross-checking:** I searched with both Exa and Firecrawl. The event page was read through Firecrawl (live render) and Exa (cached copy), and the press release through Exa (Business Standard copy) and Firecrawl (ThePrint copy, <https://theprint.in/ani-press-releases/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat/3102072/>). The two press-release copies match word for word on rounds, finale, prizes, team size and the registration close. The two event-page reads differ on the Round 1 close date, the age line and the "1 month of Flow Pro" line, which appear in the raw HTML but not the live render (see A2, A3 and A7). The page's JavaScript rewrites dates and the FAQ from live data, so the render is the more current read.

---

## Act now: deadlines that matter this week

| When | What | Source |
|---|---|---|
| **25 Nov, 8:00 pm IST** | Masterclass "From idea to prototype", 120 min on Zoom, with Rahul Mathur (founder-turned-VC, DeVC). "Strongly recommended, not required." RSVP on the dashboard. | dashboard source <https://hackos.scaler.com/wispr/dashboard.html> |
| **26 or 27 Nov** (treat **26 Nov, before midnight** as the safe deadline) | All three Round 1 activities must pass their quality checks, or you can't enter Round 2. (For teams, this applies to every member.) | Dashboard source: on 26 Nov the copy reads "Last day: [submit your idea / write your prompt / describe the impact] before midnight."; after that, "All three R1 activities had to pass their quality checks by 27 Nov. R1 forms are now closed."; the code's fallback R1 close is 27 Nov 23:59 IST. Live page: "27 Nov Round 1 closes". Raw HTML and press release: 26 Nov. |
| **27 Nov, 11:59 pm IST** | Registrations close. | <https://hackos.scaler.com/wispr/> |
| **27 Nov** (code default 00:00 IST) | Round 2 problem statement goes live. | <https://hackos.scaler.com/wispr/>; time from dashboard source fallback |
| **29 Nov** (code default 23:59 IST) | Round 2 build submission closes. "The submit button is disabled after the deadline and late submissions are not accepted." | <https://hackos.scaler.com/wispr/>; text and time from dashboard source |

Other gates:

- **Activities unlock in sequence.** "Each one opens only after the previous activity passes its quality check." ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html))
- **Activity 1 can be locked until you sign up for Wispr Flow.** The dashboard has a "Locked until Wispr sign-up" state ("Sign up on Wispr Flow to unlock Round 1."). The registration form asks for "the email you'll sign in to Wispr Flow with". ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html), [event page](https://hackos.scaler.com/wispr/))
- **Round 1 prizes need the Wispr sign-up before Activity 3.** "R1 prizes need a sign-up before you submit Activity 3. Sign-ups sync every 30 minutes." This affects prize eligibility only, not Round 2 access. ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html))
- **Solo entrants must still pick "Play solo" on the dashboard.** The dashboard asks for an explicit entry choice ("Choose solo or team on your dashboard", "Your first entry choice is still needed"). Once Round 2 starts, "your Solo entry is now final". ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html); details in A3)
- **Teams lock at the first submission.** "Once you submit anything (including your Round 1 idea), your team is locked and no members can be added or removed." ([event page FAQ](https://hackos.scaler.com/wispr/))

---

## Part A: The hackathon

### A1. Official listing

- **Name:** India Runs on Voice, "A Scaler × Wispr Flow hackathon". Official page: <https://hackos.scaler.com/wispr/>. Help: Discord <https://discord.gg/ppB3sFzDBV> and wispr.support@scaler.com (listed on the event page).
- **Internal or earlier name:** "Build Out Loud". The page's Wispr download link carries `utm_campaign=build-out-loud`, and the dashboard code uses a `BOL` prefix ([event page](https://hackos.scaler.com/wispr/)). A secondary listing uses that name: <https://www.startupgrantsindia.com/scaler-wispr-flow-build-out-loud-hackathon>.
- **Official social post:** Scaler on LinkedIn, 6 Nov 2026: <https://www.linkedin.com/posts/scalerofficial_voiceai-buildforindia-hackathon-activity-7524418111748648960-9-WG>.
- **Press release** (issued through ANI, published 18 Nov 2026): <https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html>. It quotes Scaler's CEO-Online and Group CPO and Wispr Flow's India Head. It also states a target of "more than one lakh registrations".
- **Other platforms:** no listing on Unstop, Devfolio, HackerEarth or Luma surfaced in my searches. Registration is on hackos.scaler.com ([event page](https://hackos.scaler.com/wispr/)).

### A2. Dates and format

From the event page (<https://hackos.scaler.com/wispr/>) unless noted. The page calls it "Three rounds, two online, one on campus. 5 Nov to 13 Dec 2026."

| Round | Format | Key dates |
|---|---|---|
| Round 1 · Warm-up | Online. "Three activities, done by voice. Build your idea one activity at a time." | 5 Nov Idea opens · 13 Nov Prompt opens · 20 Nov Impact opens · 27 Nov Round 1 closes (live render; raw HTML says 26 Nov) |
| Round 2 · The build | Online, solo or team of up to 3. "One problem statement for everyone, rooted in a real Indian need. Build your answer by voice." Includes an online master class with Wispr. | 27 Nov problem statement live · 29 Nov submit build · 2 Dec shortlist announced |
| Round 3 · Finale | In person, on campus. "Shortlisted teams build and demo in person, in front of Wispr leadership, AI founders and investors." | 13 Dec |

Finale details from the press release ([Business Standard/ANI](https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html)): "The top 1,000 teams will advance to the 24-hour finale on December 13 at Scaler's campus in Bengaluru", with investors Nexus Venture Partners and Together Fund taking part. The dashboard source agrees on the cut ("R2 results · Top 1,000", "You are invited to the in-person finale on 13 Dec at the Scaler campus") and says finalists must RSVP. If a team declines or misses the deadline, "your place may go to the next ranked participant". Attendance requirements ("ID, travel and the team members attending") are "still being finalised". The **Bengaluru venue and the 24-hour length appear only in the press release**. The event page says "on campus" without naming a city.

Masterclass, per the press release: it "will cover idea identification, followed by a one-hour hands-on build session to take an idea from concept to proof of concept, and guidance on evaluating prototypes." The dashboard source gives the time and speaker (see the table above). Attendance "does not affect your Round 2 access".

### A3. Eligibility and team

- **Who:** "Students and working professionals in India." No prior AI or voice experience needed. Free to enter. ([event page](https://hackos.scaler.com/wispr/)) The raw HTML adds "aged 18 or over". The live-rendered FAQ dropped that phrase, so the age rule is **UNVERIFIED** as current.
- **Team:** solo or up to 3. Register first, then pick "Register as a team" on the dashboard and invite teammates by email; each accepts with the email they registered with. ([event page FAQ](https://hackos.scaler.com/wispr/))
- **Team scoring:** "Teams use the average R1 score of their final members; every member must complete R1 by the cutoff." ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html))

**Solo participation (relevant: the entrant is a solo developer)**

- **Solo is allowed in every round, and there is no team-size minimum.**
  - Event page: "Solo or team? Both work. Join solo or in a team of up to 3." ([event page FAQ](https://hackos.scaler.com/wispr/))
  - Round 2: "Build your answer by voice, solo or in a team of up to 3." ([event page](https://hackos.scaler.com/wispr/))
  - Press release: "Participants can enter individually or in teams of up to three." (Exa copy: [Business Standard](https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html); Firecrawl copy: [ThePrint](https://theprint.in/ani-press-releases/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat/3102072/))
  - None of the sources sets a minimum team size.
- **Entry choice on the dashboard:** two options, "Play solo: Build on your own" and "Register as a team: You + up to 2 teammates". The dashboard asks you to make the choice ("Choose solo or team on your dashboard"). ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html))
- **Switching and locking for solo entries:** "You have selected Solo. You can switch to a team anytime before [the lock time]." After Round 2 starts: "Team changes closed when Round 2 started, so your Solo entry is now final." A team with nobody else joined ends up solo: "With no teammates joined, your final entry is solo." ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html))
- **Scoring for a solo entrant:** your own R1 score feeds the 10% component, with no averaging. The dashboard shows "Your R1 contribution to the final score" for solo entries. ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html))
- **Prizes:** cash amounts are stated per team ("₹1.25 L for 4th to 15th place, Per team"), and Flow Pro is "per member" ([event page](https://hackos.scaler.com/wispr/)). The press release calls winners "teams". My inference: a solo winner is treated as a one-person team and receives the full team amount. No source states this directly. **UNVERIFIED.**
- **Finale:** the cut is "the top 1,000 teams" ([press release](https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html)). Nothing suggests solo entries are excluded or ranked differently.
- **When the team lock happens is inconsistent:**
  - Event FAQ: at the first submission.
  - Dashboard code default: `team_lock || 'first_submit'`, with the copy "Your team locks when its first Round 1 activity is submitted".
  - Dashboard test-panel note: "Team changes lock when R2 starts", and "The late first-choice Solo fallback also needs policy confirmation".

  For a solo entrant the practical effect is small. Don't accept a team invite by mistake, and assume your solo entry is final from your first submission. ([event page FAQ](https://hackos.scaler.com/wispr/), [dashboard source](https://hackos.scaler.com/wispr/dashboard.html))

### A4. Theme and tracks (verbatim)

Theme: "Build voice-first tools for India. India Runs on Voice: tools where voice is the main way in, made for how India lives and works, and built hands-free with Wispr Flow. Pick one of five tracks." ([event page](https://hackos.scaler.com/wispr/))

| # | Track | Example (verbatim) | "Unlocks" (verbatim) |
|---|---|---|---|
| 01 | Civic services | Voice-based grievance filing | Public services for people who can't fill a form |
| 02 | Healthcare | Symptom intake in regional languages | Care for patients who think in their mother tongue |
| 03 | Education | Spoken quizzes in a student's own language | Learning for first-generation students |
| 04 | Small business | Voice bookkeeping for shopkeepers | Digital tools for India's kirana stores |
| 05 | Everyday access | Hands-free apps for older users | Independence for elders and people with disabilities |

The page also offers five city briefs, "Everyday problems from five cities, in the words people actually use. Pick a city and you have a brief." They are marked "Illustrative examples, not real users" ([event page](https://hackos.scaler.com/wispr/), the full text is in the HTML):

- **Bengaluru, Civic, Kannada + English:** "A voice-based grievance tool that files civic complaints in Kannada or English."
- **Madurai, Healthcare, Tamil + English:** "A symptom-intake tool where older patients speak in Tamil and doctors get an English summary."
- **Patna, Education, Hindi + Bhojpuri:** "A spoken quiz app for school students that works in Hindi and Bhojpuri."
- **Indore, Small business, Hindi + English:** "A voice ledger that lets kirana owners log customer credit by speaking in Hindi."
- **Kolkata, Everyday access, Bengali + English:** "A hands-free assistant that lets older users book a cab or pay a bill by speaking."

### A5. Round 1 activities and rubrics (verbatim, dashboard source)

Source: <https://hackos.scaler.com/wispr/dashboard.html> (pre-release defaults; see the method note).

| Activity | Ask | Limit | Points | Rubric |
|---|---|---|---|---|
| 1. Idea submission (opens 5 Nov) | "Pick one everyday task people in India do by typing, tapping or filling forms. Show how it could be done fully by voice." Cover the task, who does it and what is hard today, the voice-first steps, and why voice works better. | 500 words | 0 | "No points for this activity. It is complete once your idea passes the quality check." The check "looks for gibberish, duplication, copied questions and off-topic content." |
| 2. Prompt submission (opens 13 Nov) | "Turn your Activity 1 idea into a detailed prompt for an AI coding tool." Placeholder: "Describe your target users, core user journey, screens, voice interactions, languages and accents. Cover noise, low connectivity and error states." | 1,000 words | 50 | "Theme fit: 25%", "Prompt completeness: 25%", "Clarity and specificity: 20%", "Buildability: 15%", "Originality: 15%" |
| 3. Impact submission (opens 20 Nov) | "Describe how everyday life in India could change if your tool were widely adopted." Include before-and-after examples and what could slow adoption. | 1,000 words | 25 | "Theme fit: 25%", "Impact: 25%", "Specificity and reasoning: 20%", "Adoption feasibility: 15%", "Originality: 15%" |

How Round 1 feeds the final score: "Activities 2 and 3 make up your R1 score (75 points). It counts for 10% of your final Round 2 score." Separately, there are **Round 1 prizes for the cumulative top 10**. "R1 prizes need a sign-up before you submit Activity 3", and the amounts are "to be announced" ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html)). Each activity carries a helper line nudging you to dictate it with Flow, for example "Use Wispr Flow to voice your prompt."

### A6. Round 2 submission and judging (verbatim, dashboard source)

Source: <https://hackos.scaler.com/wispr/dashboard.html> (pre-release; the event page FAQ says "The evaluation criteria for each round are shared in that round's details when it goes live").

"Your 3-day build. Build a working voice-first product for India. Extend your R1 idea or start a new one." Another dashboard state says: "You can extend your Round 1 idea or start a new one. Say which when you submit."

**What you will submit**

- The pain point being solved
- Your solution's impact in India
- A 3-minute screen recording of the working app
- A GitHub project link
- A short note on how you used Wispr Flow to build

**How your build is evaluated**

- Voice-first experience: 30%
- India relevance: 25%
- Working product: 25%
- Originality: 20%

"AI reviews the pain point, impact and recording first. Judges then score the build on this rubric. Final score = 90% build + 10% R1 score."

The checklist asks for **no deployed/live URL**. The recording plus the GitHub repo are the evidence. ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html))

**Conflict to resolve on 27 Nov:** the event page says Round 2 is "One problem statement for everyone" ([event page](https://hackos.scaler.com/wispr/)), and the press release says "Problem statements will be released on November 27" ([press release](https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html)). The dashboard says you may "Extend your R1 idea or start a new one". Both can hold if the problem statement is broad, but don't over-invest in one idea until you've read it.

**Finale judging criteria:** not published. **UNVERIFIED.** The judges are "Wispr leadership, AI founders and investors" ([event page](https://hackos.scaler.com/wispr/)); the press release says "a jury comprising industry experts and leaders".

### A7. Prizes and perks

From the event page (<https://hackos.scaler.com/wispr/>; the amounts are animated counters in the HTML, `data-to="700000"` and similar) and the [press release](https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html):

- **₹30 L pool across 15 teams:** 1st ₹7 L, 2nd ₹5 L, 3rd ₹3 L, 4th to 15th ₹1.25 L per team (12 teams).
- **12 months of Flow Pro per member** for winners.
- **Pitch at the finale** "To leading investors and AI leaders".
- **International trip:** "A sponsored trip to Singapore" (event page). Who gets it is not stated. **UNVERIFIED.**
- **Interview access:** "An interview for a role at Wispr" (event page). The press release says winners "get the opportunity to interview with both organisations".
- **Round 1 participants:** "Every Round 1 builder gets 1 month of Wispr Flow Pro, free" (raw HTML of the [event page](https://hackos.scaler.com/wispr/); missing from the live render). The dashboard corroborates it ("1 month Flow Pro, free") and links a redemption URL with code `FLOW4SCALER` (`https://wisprflow.ai/info/redeem-promo?code=FLOW4SCALER&months=1`).
- **Round 1 top-10 prizes:** amounts TBD (dashboard source).

### A8. Must the build use Wispr Flow? How?

What the sources require or expect:

1. **Flow is the build tool.** Nothing says the shipped product has to depend on it. "built hands-free with Wispr Flow" ([event page](https://hackos.scaler.com/wispr/)). The press release says: "Participants will use Wispr Flow to develop ideas, draft specifications, interact with AI coding tools and document their work through speech. They will also build voice as the primary interface for the solutions they create." ([press release](https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html))
2. **Evidence of Flow use:** the Round 2 checklist item "A short note on how you used Wispr Flow to build" ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html)).
3. **Wispr account matching:** the dashboard checks your Wispr Flow sign-up against your email ("Matching refreshes every 30 minutes"). The copy says verification "only affects R1 prize eligibility" and that "Masterclass attendance and Wispr verification do not affect Round 2 access". The finale attendance text mentions "your verified Wispr Flow sign-up". A "Locked until Wispr sign-up" state exists for Activity 1. ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html))
4. **The product must be voice-first.** "Voice-first experience" carries the largest weight (30%).

What the sources do **not** say: nothing requires the shipped product to call a Wispr API, and nothing offers participants API access (see B4). Any editor or AI tool is allowed: "Use the editor, terminal and AI tools you like, such as ChatGPT, Claude or Cursor." ([event page FAQ](https://hackos.scaler.com/wispr/))

### A9. Sponsor APIs, credits and pre-built code

- **API keys or credits for participants:** none mentioned on the event page, the dashboard source or the press release. **UNVERIFIED** whether any will come with the Round 2 problem statement. Ask on the [Discord](https://discord.gg/ppB3sFzDBV).
- **Pre-built code rules:** not published. The page's "Terms" and "Privacy" links point to `#` ([event page](https://hackos.scaler.com/wispr/)). The only related rule: "Extend your R1 idea or start a new one" ([dashboard source](https://hackos.scaler.com/wispr/dashboard.html)). **UNVERIFIED.**

### A10. Related events (not the Scaler one)

- **No Hands: The Wispr Challenge** (WeMakeDevs × Wispr Flow), online, 16 to 31 Oct 2026, solo only, now closed. Builders and No-Code tracks; submissions were a project link, a demo video up to 2 minutes, a **Wispr usage card** screenshot, and a short write-up. There was also a word-count usage leaderboard. <https://www.wemakedevs.org/wispr>. These rules belong to No Hands only, not to the Scaler event.
- **Wispr Flow × Emergent hiring challenge** for Wispr's India growth team, 28 Oct to 4 Nov 2026. Applicants submitted a portfolio built by voice and "the email you use to sign in to Wispr Flow, which helps Wispr Flow verify that you used voice for your build". <https://emergent.sh/news/wispr-flow-launches-hiring-challenge-with-emergent-for-its-india-growth-team> (Emergent's own post, so secondary for Wispr's side).
- **Megathon "Wispr Flow" special track** (Fluxzero): seen only in a search snippet; the page failed to load. <https://megathon.fluxzero.io/tracks/wispr>. **UNVERIFIED.**

The pattern across Wispr's events: Wispr checks that you actually built by voice, matching on your Flow account email.

---

## Part B: Wispr Flow as a platform

### B1. What Flow does today

| Feature | What it is | Platforms | Source |
|---|---|---|---|
| System-wide dictation | "Start dictation, speak, then stop: Flow transcribes your words, cleans up the result and inserts it into the selected text field." Desktop inserts text after you stop, not word by word. Needs internet. | Mac, Windows, iPhone (Flow keyboard), Android (floating Flow Bubble) | <https://docs.wisprflow.ai/articles/2772472373-what-is-flow> |
| Shortcuts / hands-free | Default Fn on Mac, Ctrl+Win on Windows; a hands-free lock exists. An article titled "Longer dictation sessions — now up to 20 minutes" is listed in the help center (title only; article not read). | Mac, Windows, Android | <https://docs.wisprflow.ai/articles/6391241694-use-flow-hands-free>, [Using Wispr Flow collection](https://docs.wisprflow.ai/mn/collections/7303194563-using_wispr_flow) |
| Command Mode | Rewrite selected text, draft new text, or search the web (opens Perplexity) by spoken instruction. Off by default, under Settings → Experimental. Needs a paid plan or an active trial. iOS edit-in-place "not currently working". | Mac, Windows (partial iOS) | <https://docs.wisprflow.ai/articles/4816967992-how-to-use-command-mode> |
| Context Awareness | Uses "limited, relevant text from the app you're dictating in" to spell names and match casing and punctuation. Sorts apps into AI, Email, Work messaging, Personal messaging, Document and Other. On by default; Mac needs Accessibility permission. Screenshots are a separate opt-in. | Mac, Windows, iOS (focused field only) | <https://docs.wisprflow.ai/articles/4678293671-feature-context-awareness> |
| Styles / tones | Per-category writing styles: Formal, Casual, Very casual, Excited. Email apps use your Email style, and so on. | All, with Styles setup | <https://docs.wisprflow.ai/articles/4678293671-feature-context-awareness>, <https://docs.wisprflow.ai/articles/2368263928-how-to-setup-flow-styles> |
| Personal dictionary | Teach Flow names and jargon; syncs across devices. Teams get a shared dictionary on Pro. | All | <https://docs.wisprflow.ai/articles/4052411709-teach-flow-your-words-with-the-dictionary>, <https://wisprflow.ai/pricing> |
| Snippets | Spoken trigger expands to saved text; syncs across devices. | All | <https://docs.wisprflow.ai/articles/5784437944-create-and-use-snippets>, <https://docs.wisprflow.ai/articles/5284722493-sync-flow-across-your-devices> |
| Smart Formatting, Backtrack, Auto Cleanup | Removes fillers and false starts and applies spoken self-corrections. Auto Cleanup (beta) controls how much Flow edits. Coding-agent terminals and AI apps get unformatted text. | All | <https://docs.wisprflow.ai/articles/5373093536-how-do-i-use-smart-formatting-and-backtrack>, <https://docs.wisprflow.ai/articles/4283510616-auto-cleanup-control-how-much-flow-edits-your-dictation-beta> |
| Quiet / whisper dictation | A help article covers "Using Wispr Flow Discreetly", with whispering tips and mic choices. A named "Whisper mode" setting is **UNVERIFIED**. | All | <https://docs.wisprflow.ai/articles/9192039587-using-wispr-flow-discreetly-microphone-guide> |
| IDE use | Works in Cursor and VS Code. Turn on "Toggle Screen Reader Accessibility Mode" in the IDE so Flow can read context. | Mac, Windows | <https://docs.wisprflow.ai/articles/6434410694-use-flow-with-cursor-vs-code-and-other-ides> |
| Notetaker and Scratchpad | Meeting notes without a bot; MCP access to notes. Notetaker launched in Aug 2026. | Mac, Windows, iPhone (Android on roadmap) | <https://wisprflow.ai/pricing>, <https://wisprflow.ai/post/series-b> |

### B2. Languages, including Hindi, Hinglish and other Indic languages

- "Flow dictates in 100+ languages." **Flow detects one language per dictation, not per word.** ([docs](https://docs.wisprflow.ai/articles/3191899797-use-flow-with-multiple-languages))
- **Hinglish** "Writes Hindi in Latin letters and formats English normally." It must be **selected explicitly**: "Flow does not detect it automatically, and selecting Hindi plus English does not request Latin-script Hindi." Hindi and Hinglish replace each other as choices. ([docs](https://docs.wisprflow.ai/articles/3191899797-use-flow-with-multiple-languages))
- **Hindi** is one of 23 languages Flow can identify from speech. **Tamil and Bengali** (and Urdu) "cannot be identified from speech alone, so select them explicitly", and you should select only one such language at a time. ([docs](https://docs.wisprflow.ai/articles/3191899797-use-flow-with-multiple-languages))
- Telugu, Kannada, Marathi, Malayalam, Gujarati, Punjabi, Odia, Assamese and Bhojpuri: no primary doc lists these as dictation languages. **UNVERIFIED.** Notetaker's 21 languages include Bengali, Hindi, Marathi and Urdu ([docs](https://docs.wisprflow.ai/articles/3512887047-use-notetaker-with-multiple-languages)).
- **Conflict:** the hackathon FAQ says "Flow detects the language you're speaking, so you can switch mid-sentence" ([event page](https://hackos.scaler.com/wispr/)). Wispr's docs say one language per dictation, and Hinglish only when selected. Rely on the docs.
- **Roadmap:** CEO Tanay Kothari told TechCrunch Wispr "plans to expand its multilingual voice support over the next 12 months, allowing users to switch between English and other Indian languages beyond Hindi while speaking" (secondary, 9 May 2026: <https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/>). The Series B post previews a proprietary model built for noise and code-switching: "Hindi speakers usually write in Devanagari, but when they're speaking Hinglish they expect it back in romanized script" (<https://wisprflow.ai/post/series-b>).

### B3. Platforms

Mac, Windows, iPhone and Android (Android 13 or newer) ([India page](https://wisprflow.ai/india), [docs](https://docs.wisprflow.ai/articles/2772472373-what-is-flow)). Android launched 23 Feb 2026 together with the Hinglish model (<https://wisprflow.ai/post/flow-on-android>). Notetaker runs on Mac, Windows and iPhone ([pricing](https://wisprflow.ai/pricing)).

### B4. Developer surface: what exists, what is gated, what doesn't exist

**1. Open to anyone today: Flow types into any text field.**
Flow inserts text "into the selected text field" in any app ([docs](https://docs.wisprflow.ai/articles/2772472373-what-is-flow)). For a third-party app, that is the only open channel: a normal `<input>` or `<textarea>` in your web or mobile app receives Flow's cleaned-up text when the user dictates with Flow installed. Context Awareness reads surrounding on-screen text and classifies the app or site ([docs](https://docs.wisprflow.ai/articles/4678293671-feature-context-awareness)). Readable, labelled text fields therefore get better results. That last point is my inference from the docs.

**2. Exists but gated.**

- **Voice Interface API** (speech to cleaned text, the Flow pipeline as an API). Docs: <https://api-docs.wisprflow.ai/introduction>. It offers a WebSocket (`wss://platform-api.wisprflow.ai/api/v1/dash/ws`, plus a `client_ws` variant) and REST (`/api`, `/client_api`); 16 kHz base64 WAV, up to 25 MB or 6 minutes per REST request; "100+ languages"; optional `language` codes and a `context` object covering app `type` (`email` | `ai` | `other`), `dictionary_context`, user names, textbox contents, screen text or HTML, and conversation history ([REST client auth](https://api-docs.wisprflow.ai/client_api_transcribe), [WebSocket](https://api-docs.wisprflow.ai/websocket_api)). **Access:** "Flow API is only available by exclusive access. Your organization must be approved by the Flow team before you can use access the dashboard. Email us at enterprise@wisprflow.ai" ([quickstart](https://api-docs.wisprflow.ai/quickstart)). Nothing says hackathon teams get access. **UNVERIFIED**; ask on the Discord.
- **Enterprise API:** read-only REST for org admins over meetings members share (summaries, transcripts, calendar, attendees). Keys come from "your Wispr representative" (<https://developers.wisprflow.ai/>). Not useful for a hackathon product.
- **MCP server** (the "Wispr Flow" connector in Claude). Server URL `https://api.wisprflow.ai/connect/mcp`, OAuth, no API key ([GitHub, Wispr-AI/wispr-flow-plugin](https://github.com/Wispr-AI/wispr-flow-plugin)). It covers **Notetaker meetings, transcripts, calendar, Scratchpad notes and tasks. It does not cover dictation.** Wispr's doc says: "Access is read-only: clients cannot create, edit, share or delete content, change sharing settings, or read dictation history or Notetaker chat history." It "Requires Notetaker and MCP access" ([help doc](https://docs.wisprflow.ai/articles/9551372685-connect-an-mcp-client-to-wispr-flow-remote-mcp-server)). It is included on the Free plan ([pricing FAQ](https://wisprflow.ai/pricing)).
  - Tools listed in Anthropic's directory (<https://claude.com/marketplace/connectors/wispr-flow>): `add_task`, `get_account_info`, `get_calendar_event`, `get_meeting`, `get_meeting_by_calendar_id`, `get_scratchpad_note`, `get_task`, `get_upcoming_meeting`, `list_meeting_series`, `list_upcoming_meetings`, `resolve_calendar_link`, `search_calendar_events`, `search_meetings`, `search_scratchpad_notes`, `search_tasks`, `update_task`.
  - **Conflict:** the directory lists `add_task`/`update_task`, while Wispr's doc says read-only. One secondary test reported only 14 tools loading, all read-only, with no task tools (tl;dv, 25 Sep 2026: <https://tldv.io/blog/wispr-flow-notetaker-review/>). I did not connect the connector, since that would use your account.
  - Search matches titles, summaries and notes, not transcript text ([help doc](https://docs.wisprflow.ai/articles/5166327995-switching-to-wispr-flow-keep-all-your-notetakers-in-one-place-mcp)).

**3. Does not exist, or not found.**

- **Self-serve public SDK or API:** none. The API needs approval (above).
- **Webhooks, plugin or extension store, outbound integrations that push dictation to your app:** none found. Wispr's blog describes an extension store as future work: "eventually build an extension store (once we define how voice UX should work)" (<https://wisprflow.ai/post/voice-dictation-to-voice-interface>), and "From there, we open up a developer ecosystem for the hundreds of voice actions people want to do a few times a day" (<https://wisprflow.ai/post/the-master-plan>).
- **Developer program:** none found beyond the gated API (enterprise@wisprflow.ai).
- **Wispr's GitHub org** (<https://github.com/Wispr-AI>) has four public repos: the MCP plugin package (no server code), a launcher utility, website animations and a PR bot. No SDK.
- **Unofficial SDKs** exist and are reverse-engineered: `wisprflow-sdk` (Python; it patches the desktop app) and `wispr-flow-sdk-unofficial` (TypeScript; it takes your email and password). Both warn about breakage and account risk (<https://github.com/ThisisShashwat/wisprflow-sdk>, <https://www.npmjs.com/package/wispr-flow-sdk-unofficial>). **Not recommended** for a judged submission with Wispr leadership in the room.

**Inference:** unless the organisers grant Voice Interface API access, your product's own speech recognition has to come from another speech-to-text provider. Flow's role is how you build it, plus users dictating into your text fields if they happen to have Flow installed.

### B5. Pricing and free tier

- **Free:** $0. Desktop weekly limit "2,000-word allowance; 5,000-word maximum", reset Sunday 12 a.m. PT. Mobile has its own pooled weekly limit. Includes "names and jargon learning, dictionary additions". ([docs](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included))
- **Pro:** "$15/user/month or $144/user/year ($12/month equivalent)", unlimited dictation ([docs](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included)). India pricing: "Monthly: ₹400 per user/month · Annual: ₹320 per user/month (billed annually)" (<https://wisprflow.ai/india>). Students get 50% off Pro ([pricing FAQ](https://wisprflow.ai/pricing)).
- **Command Mode needs Pro or a trial** ([docs](https://docs.wisprflow.ai/articles/4816967992-how-to-use-command-mode)). Hackathon participants get 1 month of Pro (code `FLOW4SCALER`, per A7), so Command Mode should work during the build.
- Enterprise: custom pricing ([docs](https://docs.wisprflow.ai/articles/9559327591-flow-plans-and-what-s-included)).

### B6. Where Wispr says voice is going

Wispr's own statements on where they want voice to go. Judges from Wispr will probably favour ideas that fit them.

- **Mission:** "build the first voice interface that a billion people use every day as their primary interaction with their devices." Three phases: "1. Reliable voice input 2. Voice to action 3. Ubiquity through wearables." In early 2026 they say they are "at the inflection point between phase one and phase two". (Co-founder Sahaj Garg, "The Master Plan", 3 Mar 2026: <https://wisprflow.ai/post/the-master-plan>)
- **"Zero edit rate":** "you shouldn't have to edit anything before hitting send". "Once you correct the same mistake twice, you should never have to correct it again." ([Master Plan](https://wisprflow.ai/post/the-master-plan), [Series B](https://wisprflow.ai/post/series-b))
- **Voice to action as a spectrum:** "High-clarity intent → transactional actions" to "Low-clarity intent → a second brain that works while you rest". "Most of what people say falls somewhere in between, and nobody has built for that middle." "Nobody wants an 'AI operating system' — they want their life to be a little easier." ([Master Plan](https://wisprflow.ai/post/the-master-plan))
- **Frequent workflows beat one-off demos:** "You'll notice we skipped the most common demo of a voice assistant: booking an Uber or flight with voice. We've built that before, and while it seems cool, it's basically…. useless?" They focus on "workflows that people repeat many times a day". (<https://wisprflow.ai/post/voice-dictation-to-voice-interface>)
- **Real-world conditions and code-switching:** the new model targets "background noise, wind, or music", cutting error rates "from more than 30% of words to somewhere between 5 and 10%". "Roughly half the world moves between languages during a normal day, often inside a single sentence." (<https://wisprflow.ai/post/series-b>)
- **Outcomes over text:** "systems that understand what you meant, hold the context of what you're doing, and turn that into an outcome rather than a block of text." (<https://wisprflow.ai/post/series-b>) The CEO calls their actions project "Wispr Actions" (Computerworld interview, secondary: <https://www.computerworld.com/article/4107331/wispr-ceo-interview-post-keyboard-office.html>).
- **Accessibility:** Flow "increasingly... includes people for whom typing is painful or impossible, from individuals suffering from Parkinson's to those with arthritis and age-related mobility and vision changes." (<https://wisprflow.ai/new-funding>)
- **India:** "I want every single person in the country to be able to use Wispr Flow" (Kothari to TechCrunch, secondary). India is Wispr's second-largest market. They are pushing personal-app use (WhatsApp) and want to bring pricing down to "as low as ₹10 to ₹20" per month (<https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/>). India launch with Hinglish and Android: 27 Apr 2026 (Kothari on LinkedIn: <https://www.linkedin.com/posts/tankots_i-grew-up-in-delhi-dreaming-of-building-technology-activity-7454371393615421440-nlsx>).
- **Hackathon framing** by Wispr's India Head: "Voice is changing more than how people interact with technology; it is changing how technology gets made." ([press release](https://www.business-standard.com/content/press-releases-ani/scaler-and-wispr-flow-launch-india-runs-on-voice-a-nationwide-hackathon-to-build-voice-first-solutions-for-bharat-126111800911_1.html))

---

## What this means for picking an idea

1. **Clear the gates first.** As a solo entrant you need three things: a Wispr Flow account on your registration email, "Play solo" selected on the dashboard, and all three Round 1 activities passed by end of 26 Nov to be safe. Solo is fully allowed, there is no minimum team size, and your R1 score counts on its own with no averaging. Attend or watch the 25 Nov masterclass.
2. **The idea you pick now is your Round 1 idea plus a reusable build core.** The Round 2 brief drops on 27 Nov, and you get 3 days, alone. Choose a track and user you can bend toward any civic, health, education, kirana or access brief, and pre-build the reusable parts (voice capture, speech-to-text in Indic languages, a structured-output step, a simple UI) so the 3-day window goes into the brief itself. Check this against the rules first: nothing published says whether code written before 27 Nov is allowed (A9), and the GitHub link exposes your commit history. Ask on the Discord before relying on pre-built code. Working alone, scope is the main risk. One voice loop that works end to end on camera is worth more than several half-built features, because "Working product" is 25% and the 3-minute recording is the evidence.
3. **Score to the rubric.**
   - **Voice-first (30%):** voice has to be the main input. A typed form with a mic icon added is the weak version of this.
   - **India relevance (25%):** a named Indian user, an Indian language (ideally code-mixed), and Tier 2/3 constraints.
   - **Working product (25%):** a live 3-minute screen recording of the real loop working.
   - **Originality (20%).**
   - An AI pre-screens the pain point, impact and recording before humans see them, so write those three crisply and make the recording show the product working end to end.
4. **Build for something people do every day.** Wispr's own blog says of voice-booking an Uber or flight: "it's basically…. useless?" That is Wispr's product view, not an event rule; Scaler's own Kolkata brief is booking a cab or paying a bill by voice. Still, it tells you what Wispr's judges value. Good fits: a kirana owner logging credit 50 times a day, a clinic doing symptom intake per patient, a student answering daily spoken quizzes. Their "messy middle" framing also rewards turning rambling, half-formed speech into a structured outcome, such as a complaint, a ledger entry or a doctor's summary.
5. **Show the hard parts Wispr cares about:** code-mixed speech (Hinglish written in romanized script, Tamil + English), noisy environments, low connectivity and error states. The Activity 2 prompt guidance asks for exactly these.
6. **Be honest about the Flow integration.** Flow is the build tool: dictate specs, prompts to Claude or Cursor, docs and commit notes, and keep evidence for the "how you used Wispr Flow" note. The product's own voice layer needs another speech-to-text provider unless the organisers grant Voice Interface API access, so ask on the Discord early. Don't use the reverse-engineered SDKs. If the app takes typed input anywhere, make sure Flow users can dictate into it cleanly.
7. **Plan for the finale:** in person on 13 Dec at the Scaler campus (Bengaluru per the press release; 24 hours per the press release), with RSVP and ID/travel details still to come. The event page also lists a sponsored Singapore trip and a Wispr interview as perks, without saying who receives them.
