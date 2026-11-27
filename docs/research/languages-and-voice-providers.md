# Languages and voice providers

Researched 26 Nov 2026 from vendor docs (Sarvam docs and pricing pages, ElevenLabs model, pricing and agents pages, Wispr Flow API docs). The goal is for Daymark to work in every Indian language beyond Hindi and English, with speech in, speech out and a screen in the worker's own script.

## What each provider offers

### Sarvam AI

- Speech to text: Saaras v4 (`saaras:v4`). 23 languages: 22 Indian languages plus English (Indian and global accents).
  - Auto-detects the language and returns a confidence score.
  - Five output modes:
    - `transcribe` normalises numbers to digits.
    - `translate` gives English.
    - `verbatim` keeps every spoken word.
    - `translit` gives Roman letters.
    - `codemix` keeps English words in Latin and Indian words in their own script.
  - "Keyterms" take up to 50 names to bias recognition. That is where employer names and sites go.
  - The REST API takes up to 30 seconds per request, which fits Daymark's 28-second cap.
  - Price: ₹0.49 a minute pay-as-you-go, ₹0.41 on Growth, billed per second.
- Text to speech: Bulbul.
  - Bulbul v4 Flash and Bulbul v3 accept the same 11 languages: Hindi, English, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. Both read Hindi mixed with English.
  - v4 Flash has 200+ persona voices, with dedicated personas for nine languages; Malayalam and Odia work with any persona. It costs ₹2 per 1,000 characters. v3 has 37 named speakers and costs ₹3 per 1,000 characters.
  - A request takes up to 2,500 characters, over REST, HTTP streaming or WebSocket. (Language list checked on docs.sarvam.ai on 26 Nov.)
- Translation: Sarvam-Translate covers all 23 languages. Mayura covers 11.
- Language models: `sarvam-105b`, 11 languages.
- Voice agents: yes, Sarvam has one ("Samvaad", Sarvam Voice Agents). This is the ElevenLabs Agents equivalent.
  - It builds, tests, deploys and monitors voice agents in 11 Indian languages plus English: Hindi, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia and Assamese.
  - It handles code-mixed speech, interruptions and switching language mid-call.
  - Channels: phone (rent a number for ₹59 for 30 days, or bring your own), web widget, API and SDK. WhatsApp is enterprise-only.
  - Price: ₹3.50 a minute pay-as-you-go, down to ₹3 on Business. Telephony is billed separately.
  - Every model runs on Sarvam's own servers in India, so the data stays in India.
  - It has an MCP server, so agents can be built from Claude.
- New accounts get ₹100 of free credit.

### ElevenLabs

- Speech to text: Scribe v3. 90+ languages, keyterm prompting (up to 1,000 terms), numbers as digits or words, and a "secondary languages" setting for mixed speech. Scribe v3 Live is the real-time version. The per-hour price was not checked here.
- Text to speech.
  - Eleven v4 and v4 Turbo cover 90+ languages, including Assamese, Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Nepali, Odia, Punjabi, Sindhi, Tamil, Telugu and Urdu.
  - v4 Turbo has about 100ms median latency and costs $0.04 per 1,000 characters. v4 costs $0.08.
  - Flash v2.5 covers only 32 languages, and Hindi and Tamil are its only Indian ones.
- Agents: ElevenAgents.
  - 13+ Indian languages: Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Urdu, Assamese, Odia, Nepali, Sindhi and Indian English, with Hinglish code-switching.
  - Channels: phone, web, WhatsApp, SMS and email. It connects to Exotel, Ozonetel, Tata and Plivo.
  - Price: $0.08 a minute for the platform, with the LLM and telephony billed at cost on top.

### Wispr Flow (Voice Interface API)

- 100+ languages. The pages read here do not publish the list.
- Takes an optional `language` list of ISO 639-1 codes; a single code forces that language.
- `dictionary_context` takes names to get right, which is the same job Saaras keyterms do.
- Input is 16 kHz WAV, up to 6 minutes, over REST or WebSocket. The WebSocket takes 1-second chunks of 16-bit PCM.
- Access is by approval only.
- Its strength is turning speech into clean text (removing fillers, applying self-corrections, getting names right). That suits Hinglish and English well.

## Coverage across India's 22 scheduled languages plus English

| Language | Speech in | Speech out | Script and font |
|---|---|---|---|
| Hindi | Wispr, Saaras, Scribe | Bulbul v4 Flash, ElevenLabs Flash or v4 | Devanagari, Anek |
| English | Wispr, Saaras, Scribe | Bulbul, ElevenLabs | Latin, Anek |
| Bengali | Saaras, Scribe | Bulbul v4 Flash, ElevenLabs v4 | Bangla, Anek |
| Tamil | Saaras, Scribe | Bulbul v4 Flash, ElevenLabs | Tamil, Anek |
| Telugu | Saaras, Scribe | Bulbul v4 Flash, ElevenLabs v4 | Telugu, Anek |
| Marathi | Saaras, Scribe | Bulbul v4 Flash, ElevenLabs v4 | Devanagari, Anek |
| Gujarati | Saaras, Scribe | Bulbul v4 Flash, ElevenLabs v4 | Gujarati, Anek |
| Kannada | Saaras, Scribe | Bulbul v4 Flash, ElevenLabs v4 | Kannada, Anek |
| Punjabi | Saaras, Scribe | Bulbul v4 Flash, ElevenLabs v4 | Gurmukhi, Anek |
| Malayalam | Saaras, Scribe | Bulbul (any v4 Flash voice), ElevenLabs v4 | Malayalam, Anek |
| Odia | Saaras, Scribe | Bulbul (any v4 Flash voice), ElevenLabs v4 | Odia, Anek |
| Assamese | Saaras, Scribe | ElevenLabs v4 | Bangla script, Anek Bangla (to check: the letters ৰ and ৱ) |
| Urdu | Saaras, Scribe | ElevenLabs v4 | Perso-Arabic, Noto Nastaliq Urdu, right to left |
| Nepali | Saaras, Scribe | ElevenLabs v4 | Devanagari, Anek |
| Sindhi | Saaras, Scribe | ElevenLabs v4 | Perso-Arabic, Noto Nastaliq Urdu, right to left |
| Konkani, Maithili, Dogri, Sanskrit | Saaras | none found | Devanagari, Anek |
| Kashmiri | Saaras | none found | Perso-Arabic, right to left |
| Santali | Saaras | none found | Ol Chiki, Noto Sans Ol Chiki |
| Manipuri | Saaras | none found | Meetei Mayek, Noto Sans Meetei Mayek |
| Bodo | Saaras | none found | Devanagari, Anek |

Scribe's 90+ list was not checked line by line for each Indian language; where it says Scribe, confirm before routing to it. Wispr's list was not available.

So every scheduled language can be heard today (through Saaras). Fifteen languages, counting English, can also be spoken back. For the eight with no voice found (Konkani, Maithili, Dogri, Sanskrit, Kashmiri, Santali, Manipuri and Bodo), the read-back would be on-screen text plus fixed phrases recorded by native speakers. Names and amounts would need a voice partner or recorded number phrases. That is Later.

## The language engine

Adding a language should take one data row and a set of reviewed templates, with no new code.

1. One table, `languages.ts`. Each row holds:
   - the language code (BCP-47, e.g. `bn-IN`), script, text direction and font;
   - speech-to-text order, e.g. Hindi `[wispr, saaras]` and Tamil `[saaras, scribe]`;
   - the text-to-speech voice;
   - the yes and no words (हाँ, नहीं; Tamil ஆமா, இல்லை), to be checked by a native speaker;
   - the read-back templates and the UI strings.
2. Speech in. The router tries each provider in order behind one `transcribe()` function. The worker's employer names and sites go in as Saaras keyterms or Wispr `dictionary_context`. Saaras `transcribe` mode turns spoken numbers into digits, which removes most per-language number parsing. `codemix` handles Hinglish, Tanglish and the rest.
3. Language choice. The worker picks a language at first run from a spoken list. If Saaras detects a different language with high confidence, the app asks once whether to switch.
4. Understanding. Claude reads the transcript in its own script and returns events with the source words, as now.
   - Proposed, needs the owner's OK: the model also returns a canonical form from a closed set (`today`, `yesterday`, `day_before`, a weekday, a date, amounts as digits). Code turns that into a real date, does all arithmetic, and checks the source words appear in the transcript. This loosens stress-test rule E2 in section 17 of the design spec, where code resolves dates from its own word lists. The reason is that hand-written date-word lists for 22 languages do not scale. Until the owner agrees, E2 stands and each language needs its own date words.
5. Read-back. Code fills per-language templates. Templates are translated once with Sarvam-Translate and checked by a native speaker. Nothing is translated or written by a model at runtime.
6. Confirm. The per-language yes and no words, or the tick button, which needs no language.
7. Speech out. ElevenLabs stays the voice, as decided earlier: Flash for Hindi and Tamil, v4 Turbo for the other languages it covers.
   - Proposed, for the owner to decide: Bulbul for the 11 languages it covers, because it costs less and has Indian voices, with ElevenLabs v4 Turbo for Assamese, Urdu, Nepali and Sindhi.
   - Either way, fixed phrases are rendered once per language as static files.
8. Screen. One strings file per language, plus `Intl` for numbers and dates. A translation library can wait until there are three or more languages. Indian digit grouping is the same in every language (`en-IN` formatting), and digits stay Latin.

Each language needs ten recorded test sentences and a native speaker's sign-off on its templates before it ships.

## Cost per entry, speech only

These are model and speech API prices only, at ₹85 to $1.

- Sarvam.
  - A 10-second clip on Saaras costs about ₹0.08.
  - A 60-character read-back on Bulbul v4 Flash costs about ₹0.12.
  - Together that is about ₹0.20, or about $0.0024 an entry.
- ElevenLabs v4 Turbo. The same read-back costs $0.0024.
- Wispr. Pricing was not found.

## Where an agent platform fits

Both Sarvam and ElevenLabs sell hosted voice agents. They do not fit Daymark's main app flow. A hosted agent writes its own replies, and Daymark's core rule is that code writes every read-back and nothing is saved without a "haan" to that exact text.

An agent fits the phone channel, the missed-call line for workers with feature phones:
- The worker calls a number.
- The agent listens and calls Daymark's engine as a tool over the API.
- It speaks the read-back text the engine returns, word for word, and passes the yes or no back.
- The same engine and the same ledger sit underneath.

| | Sarvam Voice Agents | ElevenAgents |
|---|---|---|
| Indian languages | 11 plus English | 13+ plus English, including Urdu, Nepali and Sindhi |
| Price | ₹3 to ₹3.50 a minute (about $0.035 to $0.041), telephony extra | $0.08 a minute plus LLM plus telephony |
| Data | Stays in India, self-hosted | Not stated on the pages read |
| WhatsApp | Enterprise only | Yes |
| Indian telephony | Rents Indian numbers | Exotel, Ozonetel, Tata, Plivo |

Recommendation: Later. Use Sarvam for the phone line, because of the price, Indian voices and data staying in India. Use ElevenAgents if the phone line needs Urdu, Nepali or Sindhi, or WhatsApp voice without an enterprise contract.

## For the demo

- Hindi and English speech runs on Wispr if the key arrives by noon on 27 Nov, otherwise on Saaras. The same `transcribe()` function serves both, as section 17 of the design spec already says.
- Every other language runs on Saaras, which also gives the fallback the spec promised.
- The voice is ElevenLabs, as decided earlier. Its Flash model speaks only Hindi and Tamil among Indian languages, so a Bengali proof language needs v4 Turbo. Proposed: play Bulbul v4 Flash and ElevenLabs side by side on the demo sentences and pick by ear.
- One extra language goes in as proof: Bengali or Tamil, run through the same engine on screen in a new script with the same fonts. Seeing a second script work live makes the "every Indian language" claim visible. The owner picks which.
- All 22 language rows are in `languages.ts` from day one. Only the tested ones are switched on.

## Open questions

- Wispr's language list, and how it handles Hindi with Bhojpuri, Magahi and Rajasthani accents. Saaras faces the same question. Both should run through the recorded fixtures.
- Which voice to use for each language. Pick them by listening to each one.
- Whether Anek Bangla has the Assamese letters ৰ and ৱ.
- Scribe's exact list of Indian languages.
