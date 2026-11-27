# Round 2 and provider checks

Checked on 27 Nov 2026. This rechecks only the cells `languages-and-voice-providers.md` marks unchecked, and builds on part B4 of `hackathon-and-wispr-flow.md`. It used about 45 searches and fetches against a budget of about 40.

Tags: [API] is the hackathon's live JSON, which drives the submission form. [Dashboard] is text in the dashboard page's code, and it matches the checklist the user pasted. [Preview] marks sample or placeholder strings in that code that may never show on screen. [Secondary] is anything that isn't a vendor page. [Inference] is my own reading, [Derived] is arithmetic on published numbers, and [Not checked] means from memory, not checked this session.

## Round 2 rules and scoring

### The gate and the deadline

One rule decides whether a build counts at all: "We start your app from this code. If it does not start, your build cannot move ahead" ([dashboard](https://hackos.scaler.com/wispr/dashboard.html)) [Dashboard].

The form closes on 30 Nov at 23:59 IST. The API opens Round 2 at `2026-11-26T18:30:00Z` (27 Nov, 00:00 IST) and closes it at `2026-11-30T18:29:00Z` ([rounds API](https://hackos.scaler.com/api/hackathons/wispr/rounds)) [API]. The dashboard agrees: "You can submit only once, by 30 Nov, 11:59 pm" [Dashboard]. This replaces the 29 Nov code default recorded in `hackathon-and-wispr-flow.md`.

The public event page still disagrees. Its key dates read "29 Nov Submit your build", and its script rewrites only the registration close, so 29 Nov is what visitors see ([event page](https://hackos.scaler.com/wispr/)). Submitting by 29 Nov at 23:59 IST meets both dates [Inference].

### What the live form asks for

Every row comes from the [rounds API](https://hackos.scaler.com/api/hackathons/wispr/rounds) [API]. The round's `instructions_md` field is empty.

| Field | Required | Rule |
|---|---|---|
| Project name | Yes | Text |
| Basis | Yes | "An extension of my Round 1 idea" or "A new idea" |
| Theme | Yes | Public infrastructure and civic services, Healthcare access, Inclusive education, Livelihoods and small business, or Everyday access for all |
| State | Yes | One of the 28 states and 8 union territories |
| GitHub repo | Yes | `must_be_public: true` |
| Demo video | Yes | `max_seconds: 180`, `must_be_public: true` |
| Pitch deck | Yes | PDF, `max_pages: 30` |
| Live link | No | A URL |

The form has no field for a Wispr Flow note, a problem statement or an impact line.

### The rules text

The dashboard's "How builds are evaluated" button opens a sheet called "Build requirements" ([dashboard](https://hackos.scaler.com/wispr/dashboard.html)) [Dashboard]. It lists requirements and gives no weights.

| Item | What the dashboard says |
|---|---|
| Scope | "Build a working prototype, not a full product. You will build the full version at the finale." Elsewhere: "One core flow that works end to end is enough." |
| GitHub | "Keep your GitHub project public" |
| Docker | "Add a Docker setup file (docker-compose.yml). It lets us start your app with one command." |
| Keys | "Your app must start and show its main screen without any secret keys (like an OpenAI or Google key). We do not add keys for you. If a feature needs one, it can show a “key not set” message." |
| Your own code | "Write your own code during the hackathon, about 300 lines or more. A starter template with only small changes will not pass." |
| Start test | "We start your app from this code. If it does not start, your build cannot move ahead." Its tip: "ask a friend to download your code from GitHub and start it." |
| Video | "Public or unlisted, 3 minutes or less. Show your product working." The form check adds: "Videos on Google Drive or other sites are not accepted." |
| Deck | "We read the words in your deck, not the pictures, so write your key points as text." It must cover the problem and solution, who it is for and how many users there could be, "What it depends on: the voice tools, AI models or other services you use, and what happens if they get costly or stop working", and the launch plan. |
| Live link | "You get a small bonus if it works. Not having one never counts against you. You host it yourself." |
| After submitting | "Submitted. Results on 2 Dec." and "Submissions are final." |

Two tiles in the same code look like previews or leftovers [Preview]. One says "On the Docker template", next to a button that reads "Template link to be shared by the organisers". The other says "Working until 2 Dec" for the live link.

### Scoring

"Final score = 90% build + 10% R1 score", with the Round 1 score out of 75 scaled to 10 points ([dashboard](https://hackos.scaler.com/wispr/dashboard.html)) [Dashboard].

The build's weights are not published. `instructions_md` is empty ([rounds API](https://hackos.scaler.com/api/hackathons/wispr/rounds)), and the FAQ still says "The evaluation criteria for each round are shared in that round's details when it goes live" ([event page](https://hackos.scaler.com/wispr/)). The 26 Nov rubric in `hackathon-and-wispr-flow.md` (voice-first 30%, India relevance 25%, working product 25%, originality 20%) is gone from the dashboard code. The only percentages left belong to Round 1 activities, such as "Theme fit: 25%" and "Impact: 25%" [Dashboard].

### Wispr Flow, keys, credits and earlier code

Wispr Flow appears here as a build tool: "Use a coding tool and Wispr Flow to build one narrow use case that actually works", and "Masterclass attendance and Wispr verification are not required" ([dashboard](https://hackos.scaler.com/wispr/dashboard.html)) [Dashboard]. The form asks for no Wispr note. Only the preview sample still has one: "Used Wispr Flow to dictate prompts, commit notes and this write-up while building" [Preview].

Nothing mentions sponsor API keys or credits. The event page, the dashboard and both API responses have no hits for "credits", "API key", "API access" or "Voice Interface". "Sponsor" appears only as a prize, "A sponsored trip to Singapore", and in the code that loads sponsor logos ([event page](https://hackos.scaler.com/wispr/), [hackathon API](https://hackos.scaler.com/api/hackathons/wispr)).

On earlier code, the only rule is the 300 lines written during the hackathon, plus the warning about lightly changed starter templates ([dashboard](https://hackos.scaler.com/wispr/dashboard.html)). Nothing bans reusing code you wrote before, but it would not count toward the 300 lines [Inference].

### Other date conflicts

| What | Live API | Pages |
|---|---|---|
| Round 1 close | 29 Nov, 23:59 IST ([rounds API](https://hackos.scaler.com/api/hackathons/wispr/rounds)) | The Round 1 text in the same API says "Complete all three by 26 Nov, 11:59 PM", and the event page says 26 Nov ([event page](https://hackos.scaler.com/wispr/)) |
| Registration close | 29 Nov, 23:59 IST ([hackathon API](https://hackos.scaler.com/api/hackathons/wispr)) | The event page text says 27 Nov; its script swaps in the API value ([event page](https://hackos.scaler.com/wispr/)) |
| Video visibility | `must_be_public: true` ([rounds API](https://hackos.scaler.com/api/hackathons/wispr/rounds)) | "Public or unlisted" ([dashboard](https://hackos.scaler.com/wispr/dashboard.html)) |
| What comes next | Nothing | "2 Dec Shortlist announced", and "The finale stops on campus on 13 Dec" ([event page](https://hackos.scaler.com/wispr/)) |

A public video sidesteps the visibility question [Inference].

## ElevenLabs Agents

### Speech in and speech out, line by line

Speech in is from the [speech to text page](https://elevenlabs.io/docs/overview/capabilities/speech-to-text), which lists the languages for Scribe v3 and v2 and gives accuracy tiers measured on Scribe v2. Speech out is from the language lists on the [models page](https://elevenlabs.io/docs/overview/models).

| Language | Speech in: Scribe (v2 accuracy) | Speech out: v4 Turbo, v4, Realtime v1 | Speech out: Flash v2.5, Multilingual v2 |
|---|---|---|---|
| English | Yes, excellent | Yes | Yes |
| Hindi | Yes, high | Yes | Yes |
| Tamil | Yes, high | Yes | Yes |
| Bengali | Yes, high | Yes | No |
| Gujarati | Yes, high | Yes | No |
| Marathi | Yes, high | Yes | No |
| Nepali | Yes, high | Yes | No |
| Odia | Yes, high | Yes | No |
| Telugu | Yes, high | Yes | No |
| Kannada | Yes, excellent | Yes | No |
| Malayalam | Yes, excellent | Yes | No |
| Assamese | Yes, good | Yes | No |
| Punjabi | Yes, good | Yes | No |
| Sindhi | Yes, moderate | Yes | No |
| Urdu | Yes, moderate | Yes | No |
| Bodo | No | No | No |
| Dogri | No | No | No |
| Kashmiri | No | No | No |
| Konkani | No | No | No |
| Maithili | No | No | No |
| Manipuri | No | No | No |
| Sanskrit | No | No | No |
| Santali | No | No | No |

Excellent means a word error rate of 5% or less, high over 5% up to 10%, good over 10% up to 20%, and moderate over 25% up to 50% ([speech to text page](https://elevenlabs.io/docs/overview/capabilities/speech-to-text)). Agents transcribe with Scribe v3 Live by default, going by the ElevenLabs connector's schema [Secondary]. The docs give no separate language list for v3 Live.

### Which voice an agent uses in practice

Three sources disagree. The [agent language page](https://elevenlabs.io/docs/eleven-agents/customization/voice/customization/language) says new agents start on the "Flash v2 model for fast, English-only responses", that "Additional languages switch the agent to use the v2.5 Multilingual model", and that the "All" option covers 31 languages. The [models page](https://elevenlabs.io/docs/overview/models) says agents can use `eleven_v4_turbo`, `eleven_flash_v2_5`, `eleven_flash_v2` or `eleven_multilingual_v2`, and to use `eleven_v4_turbo` "for the most expressive delivery". The connector's schema defaults the agent's voice model to `eleven_v4_turbo` and also accepts `eleven_v4` and `eleven_v3_conversational` [Secondary].

So Hindi, Tamil and English are safe on v4 Turbo, Flash v2.5 or Multilingual v2. Flash v2, the default for new agents, speaks English only. The other twelve Indian languages should work once v4 Turbo is selected, but the language page doesn't confirm that an agent accepts those language codes [Inference]. Testing costs nothing, since "There is no cost to create your agent" ([cost help page](https://elevenlabs.io/docs/help-center/product/eleven-agents/how-much-does-eleven-agents-cost)).

### Models an agent can speak with

| Model | Indian languages | Notes |
|---|---|---|
| `eleven_v4_turbo` | All 14 in the table | About 100 ms; the models page's pick for agents ([models page](https://elevenlabs.io/docs/overview/models)) |
| `eleven_flash_v2_5` | Hindi, Tamil | ([models page](https://elevenlabs.io/docs/overview/models)) |
| `eleven_multilingual_v2` | Hindi, Tamil | ([models page](https://elevenlabs.io/docs/overview/models)) |
| `eleven_flash_v2` | None, English only | The default for new agents ([agent language page](https://elevenlabs.io/docs/eleven-agents/customization/voice/customization/language)) |
| Eleven Realtime v1 Mini and Max | All 14 | A "Complete voice agent with speech recognition, turn-taking, LLM, and voice, tuned as one" ([models page](https://elevenlabs.io/docs/overview/models)). Mini costs $0.20 input and $6.00 output per 1M tokens, Max $1.80 and $9.00 ([API pricing](https://elevenlabs.io/pricing/api)). "A custom LLM can't be used with a Realtime model" ([custom LLM page](https://elevenlabs.io/docs/eleven-agents/customization/llm/custom-llm)), so a Realtime agent would not run Claude [Inference]. |

As standalone APIs, Scribe v3 costs $0.20 an hour and Scribe v3 Live $0.22 an hour ([API pricing](https://elevenlabs.io/pricing/api)). Keyterm prompting works on Scribe v3, v3 Live and v2 ([speech to text page](https://elevenlabs.io/docs/overview/capabilities/speech-to-text)).

### How Claude is billed

Claude is billed per token, not per minute. The [LLM page](https://elevenlabs.io/docs/eleven-agents/customization/llm) says: "ElevenLabs passes through third-party LLM costs at the provider's published rate, with no markup. Select Gemini and Claude models are aligned with Vertex AI regional (non-global) pricing", which it calls "a 10% increase on input, output, and cache tokens, matching Vertex regional rates". LLM fees are "billed separately from call minutes" and "deducted from your credits" ([agents pricing](https://elevenlabs.io/pricing/agents)). Each agent's estimate sits behind the "Detailed costs" button in the "Primary LLM" selector ([cost help page](https://elevenlabs.io/docs/help-center/product/eleven-agents/how-much-does-eleven-agents-cost)).

Neither ElevenLabs page lists per-model rates, and neither says whether Opus 5.5 and Sonnet 5.5 are among the "select" Claude models. The table gives Anthropic's prices and what they come to if the 10% applies.

| Per 1M tokens | Opus 5.5 | Opus 5.5 plus 10% | Sonnet 5.5 | Sonnet 5.5 plus 10% |
|---|---|---|---|---|
| Input | $4 | $4.40 | $2 | $2.20 |
| Output | $20 | $22 | $10 | $11 |
| Cache read | $0.20 | $0.22 | $0.10 | $0.11 |
| 5-minute cache write | $5 | $5.50 | $2.50 | $2.75 |

The base prices are from [Anthropic's pricing page](https://platform.claude.com/docs/en/about-claude/pricing). The same page says cache hits on these two models cost 0.05x the base input price, and that "Regional and multi-region endpoints include a 10 percent premium over global endpoints", which fits ElevenLabs' 10%. The plus-10% columns are [Derived]. ElevenLabs defines cache writes but doesn't say whether it bills them. A voice minute is therefore $0.08 of platform time plus that minute's Claude tokens ([agents pricing](https://elevenlabs.io/pricing/agents)).

### Text-only conversations

"Text messages are $0.010 each" ([agents pricing](https://elevenlabs.io/pricing/agents)), and text-only calls pay per message, with LLM costs passed through on top ([cost help page](https://elevenlabs.io/docs/help-center/product/eleven-agents/how-much-does-eleven-agents-cost)). An agent goes text-only with `conversation_config.conversation.text_only`, and "Chat-only conversations have 25x higher concurrency limits than voice conversations" ([chat mode guide](https://elevenlabs.io/docs/eleven-agents/guides/chat-mode)). In a voice call, `sendUserMessage` lets the user type instead of speak ([JS SDK](https://elevenlabs.io/docs/eleven-agents/libraries/java-script)).

For comparison, voice costs $0.08 a minute on every plan, including beyond quota, and burst calls cost $0.16 a minute ([agents pricing](https://elevenlabs.io/pricing/agents)). Multimodal calls get "a 95% discount for periods of silence longer than 10 seconds" ([cost help page](https://elevenlabs.io/docs/help-center/product/eleven-agents/how-much-does-eleven-agents-cost)), and telephony is billed at cost ([agents pricing](https://elevenlabs.io/pricing/agents)). The pricing page's table also puts "$0.010" under an "Additional Call (per minute)" heading, which contradicts its own FAQ. I read it as the per-message price [Inference].

### Client tools and procedures

[Client tools](https://elevenlabs.io/docs/eleven-agents/customization/tools/client-tools) run in the user's browser or app. To get a value back to the agent, tick "Wait for response" in the tool's settings. The page warns: "To call server-side APIs, or for anything whose result must be trusted, use webhook tools instead."

[Procedures](https://elevenlabs.io/docs/eleven-agents/customization/procedures) come in two kinds. Free-form procedures "are written as natural-language instructions the agent interprets and adapts to the situation", and structured procedures "are an ordered list of typed steps the agent runs the same way every time". They can call each other. "The dashboard is the recommended way to author procedures", and the CLI and API manage them from code.

### Keeping the user's microphone audio

During a call, the SDK documents no way to read the mic audio. It offers `getInputVolume`, `getInputByteFrequencyData`, `setMicMuted` and `changeInputDevice`. Its callbacks are `onConnect`, `onDisconnect`, `onMessage`, `onError`, `onStatusChange`, `onModeChange`, `onCanSendFeedbackChange` and `onAudioAlignment`, and `onMessage` carries the transcribed words, not sound ([JS SDK](https://elevenlabs.io/docs/eleven-agents/libraries/java-script)).

After the call, `GET /v1/convai/conversations/{conversation_id}/audio` returns the recording ([get audio](https://elevenlabs.io/docs/eleven-agents/api-reference/conversations/get-audio)). Audio saving is on by default ([audio saving](https://elevenlabs.io/docs/eleven-agents/customization/privacy/audio-saving)). Saved data covers "Voice recordings from both the user and agent", kept for 2 years by default ([retention](https://elevenlabs.io/docs/eleven-agents/customization/privacy/retention)). The same API page lists an India data-residency host, `api.in.residency.elevenlabs.io` ([get audio](https://elevenlabs.io/docs/eleven-agents/api-reference/conversations/get-audio)). In zero retention mode, "No call recordings will be stored" ([zero retention](https://elevenlabs.io/docs/eleven-agents/customization/privacy/zrm)).

That leaves two ways to keep only what the user said [Inference, untested]. The app can record the mic itself with `getUserMedia` and `MediaRecorder` alongside the SDK; the SDK page already calls `getUserMedia` before a session starts. Or it can download the recording after the call and cut out the user's turns. No page says whether the recording keeps the two speakers on separate channels.

### WhatsApp, custom LLM, retention and zero retention

WhatsApp ([WhatsApp page](https://elevenlabs.io/docs/eleven-agents/whatsapp)): you connect a WhatsApp Business account through Meta's authorization flow. "A number registered with another WhatsApp provider, or active in the WhatsApp Business app, cannot be imported." Outbound conversations open with a Meta-approved message template, and outbound calls need a payment method and a call permission request. Inbound voice notes are transcribed, and "Audio messages result in extra charges for speech-to-text and text-to-speech."

Custom LLM: the server must accept OpenAI's Chat Completions (`/v1/chat/completions`) or Responses (`/v1/responses`) format, and it can't be used with a Realtime model ([custom LLM page](https://elevenlabs.io/docs/eleven-agents/customization/llm/custom-llm)). Its credentials go in ElevenLabs' secret storage ([LLM page](https://elevenlabs.io/docs/eleven-agents/customization/llm)).

Retention is 2 years by default and can be changed ([retention](https://elevenlabs.io/docs/eleven-agents/customization/privacy/retention)), and audio saving can be turned off ([audio saving](https://elevenlabs.io/docs/eleven-agents/customization/privacy/audio-saving)). Zero retention stores no recordings, call data has to come through post-call webhooks, and "Eleven Realtime v1 Max is the only available Realtime model, and only in the US and EU" ([zero retention](https://elevenlabs.io/docs/eleven-agents/customization/privacy/zrm)).

### SDK versions

`@elevenlabs/client` is at 1.38.0 and `@elevenlabs/react` at 1.24.0, both published on 23 Nov 2026 ([client on npm](https://registry.npmjs.org/@elevenlabs/client), [react on npm](https://registry.npmjs.org/@elevenlabs/react)).

## Sarvam Samvaad

| Question | Answer | Source |
|---|---|---|
| (a) Tools that run in the browser or app | None documented on the pages read (the tools index and the web SDK page), and the web SDK has no tool callback. The tool subpages were not opened. | [tools](https://docs.sarvam.ai/voice-agents/build/tools), [web SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) |
| (a) Webhook tools | Yes. The "API tool" calls your HTTPS endpoints. There are also built-in core tools, call transfer, data validation and mocks, set for the whole agent or per state. | [tools](https://docs.sarvam.ai/voice-agents/build/tools) |
| (b) Typed text chat in the same agent | Not by default. The platform covers "conversational agents (voice and text)", but "Text agents, and voice agents on WhatsApp, are available to enterprise customers on request." The web SDK has no method for sending text. | [overview](https://docs.sarvam.ai/voice-agents/overview), [web SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) |
| (c) Procedures, playbooks or workflows | Yes. Multi-state agents "Split a conversation into phases with gated tools and transitions." | [build overview](https://docs.sarvam.ai/voice-agents/build/overview) |
| (d) An outside LLM such as Claude | No. "Voice Agents does not support bringing your own models at any part of the stack (ASR, LLM, or TTS)." | [models](https://docs.sarvam.ai/voice-agents/build/models) |

There is a web SDK, `sarvam-conv-ai-sdk/browser`. It takes raw PCM through `sendAudio(data)` and plays the agent's voice through `audioCallback`. It warns, "Never embed your API key in client-side code", and says to point `baseUrl` at a backend you control ([web SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web)). If the app is what feeds the SDK the mic audio, it can keep a copy of what the user said [Inference].

The agents use Saaras v4 to hear, Bulbul v3 or v4 to speak, and `sarvam-105b-conversations` for dialogue ([models](https://docs.sarvam.ai/voice-agents/build/models)). Bulbul V3 "reaches end of life on Voice Agents on November 25, 2026", so plan on V4 ([voice and language](https://docs.sarvam.ai/voice-agents/build/voice-language)). Voice cloning is for enterprise customers only (same page).

The overview lists 11 Indian languages, Assamese among them, plus English ([overview](https://docs.sarvam.ai/voice-agents/overview)). But Bulbul v3 and v4 Flash list ten Indian languages plus English, with no Assamese ([Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul)), and the models page gives TTS coverage as "11 languages" ([models](https://docs.sarvam.ai/voice-agents/build/models)). So whether a Samvaad agent can speak Assamese is an open question.

Pricing, per minute and excluding GST ([pricing page](https://www.sarvam.ai/products/voice-agents/pricing)):

| Plan | Per minute | Concurrent calls, calls a minute | Notes |
|---|---|---|---|
| Pay as you go | ₹3.50 | 4, 20 | No minimum |
| Pro | ₹3.25 | 10, 50 | |
| Growth | ₹3.15 | 30, 150 | ₹49,999 monthly minimum, returned as credits |
| Business | ₹3.00 | 200, 800 | |
| Enterprise | Custom | | From 2 lakh minutes a month, postpaid |

The rate is "end-to-end pricing" for the speech, language and voice models, with "no separate model or token charge". Minutes are metered in 60-second pulses, rounded up per call, and "Only calls that connect are charged." Telephony is billed separately in 30-second pulses: ₹0.20 on Sarvam's telephony, ₹0.40 to forward to a phone number, ₹0.35 to a SIP destination, and free if you bring your own. A number rents for ₹59 per 30 days, and a simulated test run costs ₹2 ([pricing page](https://www.sarvam.ai/products/voice-agents/pricing)). The page gives no text-agent price.

## Saaras v4 and Bulbul v4

### Saaras v4

Saaras v4 hears 23 languages, all 22 scheduled languages plus English, with automatic detection and code-mixed audio ([Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras)). The codes are Hindi `hi-IN`, Bengali `bn-IN`, Kannada `kn-IN`, Malayalam `ml-IN`, Marathi `mr-IN`, Odia `od-IN`, Punjabi `pa-IN`, Tamil `ta-IN`, Telugu `te-IN`, English `en-IN`, Gujarati `gu-IN`, Assamese `as-IN`, Urdu `ur-IN`, Nepali `ne-IN`, Konkani `kok-IN`, Kashmiri `ks-IN`, Sindhi `sd-IN`, Sanskrit `sa-IN`, Santali `sat-IN`, Manipuri `mni-IN`, Bodo `brx-IN`, Maithili `mai-IN` and Dogri `doi-IN`. v4 also recognises Global English accents.

| Feature | Detail |
|---|---|
| Output modes | `transcribe` (default), `translate` (always to English), `verbatim`, `translit` and `codemix`, which writes "English words in English and Indic words in native script" ([Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras)) |
| Keyterms | "Pass up to 50 names, places, brands, or technical terms as `keyterms`" ([Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras)) |
| REST | Up to 30 seconds per request; raw PCM needs `input_audio_codec` and must be 16 kHz ([Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras)) |
| Batch | Up to 2 hours per file, with speaker diarization ([Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras)) |
| Streaming | Realtime streaming over WebSocket with "true partial transcripts, mid-call reconfiguration, and simplified VAD tuning", raw PCM only (`linear16`, `linear32`, `mulaw`, `alaw`). A legacy WebSocket takes WAV or raw PCM at 16 kHz or 8 kHz ([speech to text overview](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview)) |
| Timestamps | Per chunk only; "Word-level timestamps are not supported" ([Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras)) |
| Price | Per minute, billed per second: ₹0.49 pay as you go, ₹0.45 Pro, ₹0.41 Growth. With diarization (batch): ₹0.59, ₹0.54 and ₹0.50 ([API pricing](https://docs.sarvam.ai/api/getting-started/pricing)) |

### Bulbul v4 Flash

Bulbul v4 Flash speaks 11 languages, ten Indian plus English ([Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul)). Hindi, English, Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil and Telugu have dedicated personas, while Malayalam and Odia "work with any v4 persona". Bulbul v3 accepts the same 11. There are 200+ personas, each named by voice, language tag and style, and the language tags are `hi`, `en`, `bn`, `ta` and `enhi` (English and Hindi mixed). A REST request or WebSocket message takes up to 2,500 characters, an HTTP stream request 3,500. Per 1,000 characters, v4 Flash costs ₹2.00, ₹1.85 and ₹1.70, and v3 costs ₹3.00, ₹2.85 and ₹2.70, on pay as you go, Pro and Growth respectively ([API pricing](https://docs.sarvam.ai/api/getting-started/pricing)).

## Bhashini

To register, sign up on the ULCA [registration page](https://bhashini.gov.in/ulca/user/register), confirm the email and log in. Then open "My Profile" and press "Generate" to create an API key, naming the app in lower-case words with underscores. One account can hold 5 keys. The same page shows your User ID, which goes with the key on the Pipeline Config call ([onboarding](https://bhashini.gitbook.io/bhashini-apis/pre-requisites-and-onboarding)).

On cost, the docs say "Usage of these APIs shall be for the purposes of PoC only". For production or charging end users, they say to "reach out to Bhashini team for the paid version of the APIs and exploring Pricing Plans" ([API docs](https://bhashini.gitbook.io/bhashini-apis/)). No price is given for proof-of-concept use, so it reads as unpaid but limited to prototypes [Inference]. No usage limits are given.

A request takes three calls: Pipeline Search (optional), Pipeline Config, which returns the languages available for the task sequence you ask for, and Pipeline Compute ([API docs](https://bhashini.gitbook.io/bhashini-apis/), [config response](https://bhashini.gitbook.io/bhashini-apis/pipeline-config-call/response-payload)). Community clients send config calls to `meity-auth.ulcacontrib.org` and compute calls to `dhruva-api.bhashini.gov.in` ([Glific guide](https://glific.github.io/docs/docs/Integrations/Bhashini%20ASR)) [Secondary]. A WebSocket ASR page exists in a second copy of the docs ([WebSocket ASR](https://dibd-bhashini.gitbook.io/bhashini-apis/websocket-asr-api)) [Secondary, not opened].

The docs publish no language list. They use ISO 639 codes and point to the [ULCA model catalogue](https://bhashini.gov.in/ulca/model/explore-models) ([API docs](https://bhashini.gitbook.io/bhashini-apis/)). The example config response covers ASR, TTS and translation in Assamese, Bengali, English, Gujarati and Hindi only, and it is only an example ([config response](https://bhashini.gitbook.io/bhashini-apis/pipeline-config-call/response-payload)). Nothing I read confirms a Bhashini voice for Konkani, Maithili, Dogri, Sanskrit, Kashmiri, Santali, Manipuri or Bodo. A Bhashini feature needs a key, so under the Round 2 rules it has to show "key not set" when there isn't one [Inference].

## Wispr Flow API

I found no public sign that entrants get Voice Interface API access. The event page, the dashboard and both API responses never mention the Voice Interface API, API access, API keys or credits ([event page](https://hackos.scaler.com/wispr/), [dashboard](https://hackos.scaler.com/wispr/dashboard.html), [hackathon API](https://hackos.scaler.com/api/hackathons/wispr)). The rules ask entrants to use Wispr Flow only as a build tool. Access is still by approval, as part B4 of `hackathon-and-wispr-flow.md` recorded from the [API docs](https://api-docs.wisprflow.ai/introduction). No API pricing is published. The [pricing page](https://wisprflow.ai/pricing) covers the dictation app's plans only, going by a search snippet; I did not open it [Secondary].

## Next.js 16 in Docker with Postgres

Next.js 16 needs Node 20.9 or later, and Node 18 is no longer supported ([upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16)). The official Docker example pins `node:24.13.0-slim` and says to keep `NODE_VERSION` on the latest LTS ([Docker example](https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile)). Use Node 24 on the slim image, as the example does. I did not check whether a newer LTS line has come out.

| Gotcha | What to do | Source |
|---|---|---|
| The standalone `server.js` does not serve `public` or `.next/static` | Copy `public` to `./public` and `.next/static` to `./.next/static` in the image | [output docs](https://nextjs.org/docs/app/api-reference/config/next-config-js/output), [Docker example](https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile) |
| The server has to listen on all interfaces | Set `HOSTNAME="0.0.0.0"` and `PORT=3000`, and start with `node server.js`, not `next start` | [output docs](https://nextjs.org/docs/app/api-reference/config/next-config-js/output), [Docker example](https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile) |
| `NEXT_PUBLIC_` values are baked in at build time | Read per-environment values on the server; call `await connection()` before reading `process.env` so the value is read at request time | [self-hosting](https://nextjs.org/docs/app/guides/self-hosting), [upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| `serverRuntimeConfig` and `publicRuntimeConfig` are gone | Use environment variables | [upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| `.env` and `.env.production` are copied into `.next/standalone` and used as defaults | Keep only non-secret defaults in them, or delete the copies after `next build` | [output docs](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) |
| Postgres is not running during `docker build`, so a page that queries it while prerendering breaks the build | Make database pages dynamic, for example with `await connection()`, and run migrations when the container starts | [Inference]; `connection()` is in the [upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| The app can start before Postgres takes connections | Give the `db` service a `pg_isready` healthcheck and make the app `depends_on` it with `condition: service_healthy`. Inside compose, `DATABASE_URL` uses the service name as host, not `localhost` | [Not checked]; see [Docker startup order](https://docs.docker.com/compose/how-tos/startup-order/) |
| Judges add no keys | Put the Postgres user, password, database and `DATABASE_URL` in `docker-compose.yml` itself, so `docker compose up` needs no `.env`, and keep third-party keys optional | [Inference] from the [dashboard](https://hackos.scaler.com/wispr/dashboard.html) rule |
| `next build` uses Turbopack, and fails if there is a custom `webpack` config | Remove the webpack config or opt out of Turbopack | [upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| `next lint` is removed, and `next build` no longer lints | Run ESLint or Biome directly | [upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| `middleware.ts` is deprecated | Rename it to `proxy.ts` and the export to `proxy` | [upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| `next/image` refuses to optimize images from local IPs by default | Set `images.dangerouslyAllowLocalIP` only on a private network, for example when images come from another container | [upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| On Windows, building standalone output outside Docker can need Developer Mode for symlinks | Build inside the container | [output docs](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) |
| Running as root | The example switches to `USER node` | [Docker example](https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile) |

Two more from memory [Not checked]: Prisma on slim images needs OpenSSL installed, and shell scripts saved with Windows line endings fail inside Linux containers.

## Changes to the coverage table

These are changes against the table in `languages-and-voice-providers.md`.

1. Scribe is now checked line by line. It covers the 14 Indian languages the table credits it with and none of the other eight ([speech to text page](https://elevenlabs.io/docs/overview/capabilities/speech-to-text)). Accuracy varies: Sindhi and Urdu are "moderate", over 25% up to 50% word error rate on Scribe v2, and Assamese and Punjabi are "good". Put Saaras first for those four [Inference].
2. Scribe's price, which the table left open, is $0.20 an hour for v3 and $0.22 for v3 Live ([API pricing](https://elevenlabs.io/pricing/api)).
3. ElevenLabs' voice cells are right for v4 and v4 Turbo. Inside an agent, though, only Hindi, Tamil and English are safe until tested, and only on a multilingual model, because the agent language page still describes Flash v2, a "v2.5 Multilingual model" and a 31-language list ([agent language page](https://elevenlabs.io/docs/eleven-agents/customization/voice/customization/language)).
4. Bulbul is unchanged at 11 languages, but V3 has reached end of life on Voice Agents, so Samvaad agents should now be on V4 ([voice and language](https://docs.sarvam.ai/voice-agents/build/voice-language)).
5. Samvaad's Assamese is now in doubt: the overview lists it, and Bulbul does not ([overview](https://docs.sarvam.ai/voice-agents/overview), [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul)).
6. The eight languages with no voice still have none, and Bhashini could not be confirmed as a fallback ([config response](https://bhashini.gitbook.io/bhashini-apis/pipeline-config-call/response-payload)).

## Could not verify

- The weights for the Round 2 build score. None are published, and `instructions_md` is empty. I read only the public API and page code, so open "How builds are evaluated" in your own signed-in dashboard to confirm nothing more shows there.
- Samvaad tools that run in the browser or app. The tool subpages were not opened.
- The organisers' Docker template link, still "to be shared".
- Which deadline the organisers will hold to, given the event page's 29 Nov and the API's 30 Nov.
- Whether an unlisted YouTube video passes the form's `must_be_public` check.
- Which Indian languages an ElevenLabs agent offers in its language list with v4 Turbo selected, against the 31 under "All".
- Scribe v3 Live's own language list. The per-language table is for Scribe v2, and the agent's default `scribe_v3_live` comes from the connector schema only.
- ElevenLabs' exact Claude rates: whether Opus 5.5 and Sonnet 5.5 get the 10% uplift, and whether cache writes are billed.
- How a custom LLM is billed on ElevenLabs, and which plans can turn on zero retention.
- Whether the ElevenLabs recording keeps the user and agent on separate channels, and whether a second `getUserMedia` recorder works beside the SDK.
- For Samvaad: Assamese speech, text-agent pricing, and whether the web SDK expects the app to capture the mic.
- For Bhashini: the full language list, usage limits, whether proof-of-concept use is free of charge, and the API host names.
- Wispr Flow API pricing. The app's plans came from a search snippet.
- The Postgres compose items marked [Not checked], and the newest Node LTS line.
