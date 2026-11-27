# Voice layer for Apni Hazri: capture, speech-to-text, read-back (as of 2026-11-24)

Scope: a PWA on mid-range Android phones in Chrome. Workers speak Hindi or Hinglish for 5 to 30 seconds, often on a noisy construction site. The app transcribes the clip, an LLM extracts ledger entries, and the app reads a confirmation back in Hindi.

Method: Wispr and Sarvam pages were downloaded as Markdown (`.md` suffix) on 24 Nov 2026 and read in full. Browser facts come from specs, MDN, Chromium source and the Chromium issue tracker. Each claim links to its source. "Vendor claim" marks numbers a company published about its own product. "Competitor-run" marks tests published by a rival product. "UNVERIFIED" marks things no primary source settles; test them on a real phone.

---

## 1. Wispr Flow Voice Interface API

### 1.1 Access, base URLs, auth

- **Access is gated.** "Flow API is only available by exclusive access. Your organization must be approved by the Flow team before you can use access the dashboard." Keys are created at `https://platform.wisprflow.ai` under API Keys and shown once. ([quickstart](https://api-docs.wisprflow.ai/quickstart.md))
- **Base URL for everything:** `https://platform-api.wisprflow.ai/api/v1/dash` ([OpenAPI rest_api_v2](https://api-docs.wisprflow.ai/openAPI/rest_api_v2.yaml), [client_side](https://api-docs.wisprflow.ai/openAPI/cilent_side.yaml)). One sample in the warm-up page instead posts to `https://api.flowvoice.ai/api/v1/dash/api` ([warm_up_rest_api](https://api-docs.wisprflow.ai/warm_up_rest_api.md)). Treat that as a stale host and use `platform-api.wisprflow.ai`.

| Purpose | Method and path | Auth |
| --- | --- | --- |
| Transcribe, server key | `POST /api` | `Authorization: Bearer <org API key>` ([rest_api_transcribe](https://api-docs.wisprflow.ai/rest_api_transcribe.md)) |
| Transcribe, client token | `POST /client_api` | `Authorization: Bearer <JWT>` ([client_api_transcribe](https://api-docs.wisprflow.ai/client_api_transcribe.md)) |
| Stream, server key | `wss://platform-api.wisprflow.ai/api/v1/dash/ws?api_key=Bearer%20<KEY>` | query param ([websocket_api](https://api-docs.wisprflow.ai/websocket_api.md)) |
| Stream, client token | `wss://platform-api.wisprflow.ai/api/v1/dash/client_ws?client_key=Bearer%20<JWT>` | query param ([websocket_api](https://api-docs.wisprflow.ai/websocket_api.md)) |
| Warm-up | `GET /warmup_dash` → `{"status":"warmed"}` | the curl sample sends `Authorization: Bearer <key>` ([warm_up_api](https://api-docs.wisprflow.ai/warm_up_api.md)) |
| Mint client token | `POST /generate_access_token` | org key ([generate_access_token](https://api-docs.wisprflow.ai/generate_access_token.md)) |
| Revoke one token | `POST /revoke_token` `{access_token}` → `{status:"success", message}`; 404 if unknown | org key ([revoke_token](https://api-docs.wisprflow.ai/revoke_token.md)) |
| Revoke a client's tokens | `POST /revoke_client_tokens` `{client_id}`; 404 if none | org key ([revoke_client_tokens](https://api-docs.wisprflow.ai/revoke_client_tokens.md)) |

**Client tokens.** Request `{"client_id": "client123", "duration_secs": 3600, "metadata": {...}}` (client_id and duration_secs required); response `{"access_token": "eyJ...", "expires_in": 3600}`. "The client ID should be consistent for every user of your application." Tokens expire on their own and can be revoked. No maximum `duration_secs` is documented. Every auth error returns 401 with a `{"detail": "..."}` body, for example `"Token has expired"` or `"Token has been revoked"`. ([generate_access_token](https://api-docs.wisprflow.ai/generate_access_token.md), [client_side_auth_basics](https://api-docs.wisprflow.ai/client_side_auth_basics.md))

Wispr calls client tokens the "recommended" option because the browser talks to Wispr directly, which lowers latency ([introduction](https://api-docs.wisprflow.ai/introduction.md)).

### 1.2 Audio format and limits

- "Base64 encoded, 16kHz wav audio" of PCM16, "Maximum size is 25MB or 6 minutes of audio" ([request_schema](https://api-docs.wisprflow.ai/request_schema.md), [rest_api_v2](https://api-docs.wisprflow.ai/openAPI/rest_api_v2.yaml)). The WebSocket wants "base64-encoded single-channel 16-bit (int16) PCM wav data sampled at 16 KHz" ([websocket_api](https://api-docs.wisprflow.ai/websocket_api.md)).
- Their stated gotcha: "Web apps by default record `.webm` and not `.wav`. Make sure you convert it to wav and encode it as base64 before sending." They recommend `wavtools` ([quickstart](https://api-docs.wisprflow.ai/quickstart.md)).

### 1.3 REST request and response

Request (`POST /api` or `/client_api`, JSON) ([rest_api_transcribe](https://api-docs.wisprflow.ai/rest_api_transcribe.md), [request_schema](https://api-docs.wisprflow.ai/request_schema.md)):

```json
{
  "audio": "UklGRiQA....",
  "language": ["hi"],
  "context": {
    "app": { "name": "Apni Hazri", "type": "other" },
    "dictionary_context": ["Ramesh", "Sharma ji", "sariya", "cement", "dihadi"],
    "user_identifier": "worker-123",
    "user_first_name": "...",
    "textbox_contents": { "before_text": "", "selected_text": "", "after_text": "" },
    "content_text": null,
    "conversation": null
  }
}
```

- `language`: "list of (ISO 639-1) language codes ... Setting the list size to 1 forces the transcription into the specified language. Not providing an input attempts autodetection on full list of languages (less accurate)." ([request_schema](https://api-docs.wisprflow.ai/request_schema.md))
- `app.type` is one of `email`, `ai`, `other`. `dictionary_context` is a list of "uncommon names or words relevant to the context". `conversation` = `{id (required), participants[], messages[{role: user|human|assistant, content}]}`. Also `user_last_name`, `screenshot`, `content_html`. ([request_schema](https://api-docs.wisprflow.ai/request_schema.md))
- The old `properties` object is deprecated and ignored when `context` is present ([request_schema](https://api-docs.wisprflow.ai/request_schema.md)).
- **Required fields conflict.** The prose says `audio` "is the only required field" ([request_schema](https://api-docs.wisprflow.ai/request_schema.md)). OpenAPI v2 lists `audio`, `language` and `context` as required ([rest_api_v2](https://api-docs.wisprflow.ai/openAPI/rest_api_v2.yaml)). The older spec requires `audio` and `properties` ([rest_api.yaml](https://api-docs.wisprflow.ai/openAPI/rest_api.yaml)). Always send `language` and `context`.

Response 200 ([rest_api_transcribe](https://api-docs.wisprflow.ai/rest_api_transcribe.md)):

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "text": "Testing testing 1, 2, 3",
  "detected_language": "en",
  "total_time": 432,
  "generated_tokens": 9
}
```

`total_time` is "Total processing time in milliseconds". Errors: 400 `{"detail":"No audio data provided!"}`, 401, 413 `{"detail":"Audio file size exceeds 25MB limit"}`, 500 `{"detail":"Error running inference"}` ([rest_api_v2](https://api-docs.wisprflow.ai/openAPI/rest_api_v2.yaml)).

**What the response does not have:** no confidence score, no word timings, and no raw (unedited) transcript. Only the formatted `text` comes back. ([rest_api_v2](https://api-docs.wisprflow.ai/openAPI/rest_api_v2.yaml))

### 1.4 Auto-edits

"Auto edits: 'Let's meet at 6pm, actually let's do 7' -> 'Let's meet at 7pm'"; filler removal ("Search for, um, what's it called, my flight tickets" -> "Search for my flight tickets"); name fixing ([introduction](https://api-docs.wisprflow.ai/introduction.md)). For a ledger this helps and hurts. "Teen sau, nahi, saade teen sau" comes back as the corrected amount, which is the number to log, but the text no longer shows that the speaker corrected themselves, and Wispr returns nothing else.

### 1.5 WebSocket protocol (three inconsistent versions)

The WebSocket page and the OpenAPI spec describe different message shapes. Summary:

| | WebSocket page prose and sample ([websocket_api](https://api-docs.wisprflow.ai/websocket_api.md), [websocket_quickstart](https://api-docs.wisprflow.ai/websocket_quickstart.md)) | OpenAPI `client_ws` ([cilent_side.yaml](https://api-docs.wisprflow.ai/openAPI/cilent_side.yaml)) |
| --- | --- | --- |
| First message | `{"type":"auth","access_token":"...","language":["en"],"context":{...}}`. The prose calls it a "start message" | `{"type":"start","properties":{language, app_type, dictionary, ...}}` |
| Audio | `{"type":"append","position":0,"audio_packets":{"packets":[b64...],"volumes":[...],"packet_duration":s,"audio_encoding":"wav","byte_encoding":"base64"}}` | `{"type":"append","audio":"<b64>","chunk_number":n,"volume":x}`; "First chunk should include WAV header (44 bytes), subsequent chunks should only include PCM data." |
| End | `{"type":"commit","total_packets":n}` (the prose also says "send a final append message with `final: true`") | `{"type":"commit"}` |
| Responses | `{"status":"auth"}`; `{"status":"info","message":{"event":"commit_received"}}`; `{"status":"text","position":180,"final":false,"body":{"text":"...","detected_language":"en"}}`; `{"status":"error"}` | `success` (`transcript_id`, `text`, `total_time` in seconds, `tokens_used`, `detected_language`), `partial`, `chunk_received`, `session_started`, `error` |

Other WebSocket facts ([websocket_api](https://api-docs.wisprflow.ai/websocket_api.md)):
- Chunking: "ideally 1-second chunks". "Make sure the chunks you send are of the same duration. Varying durations can cause unexpected failures." `position` counts packets: after two appends of 4 packets, the third starts at `position: 8`. The official browser sample sends 50 ms packets (`BUFFER_SIZE = 2400` at 48 kHz) ([websocket_quickstart](https://api-docs.wisprflow.ai/websocket_quickstart.md)).
- Interim results arrive "roughly every 30 seconds". On a final result "websocket will close", and an error is "unrecoverable (websocket will close)". The sample labelled "Final Transcription" shows `"final": false`, which looks like a doc typo.
- MessagePack binary mode needs an `Encoding: 'msgpack'` header on the socket. A browser `WebSocket` cannot set custom headers, so this mode is for server clients only.

**What this means for 5 to 30 s clips:** with interim text only every ~30 s, the socket shows no live words during a short clip. Its only gain is uploading while the person speaks. Given the conflicting docs, use REST for the first build and try the socket only once a key exists and you can check which schema the server actually accepts.

### 1.6 Warm-up, latency, rate limits, billing

- Warm-up pre-allocates server resources and keeps the connection warm. "As soon as the user starts a dictation, send a request to the warmup endpoint ... A recommended keep-alive timeout is 60 seconds. When the keep-alive period ends, send another warmup request." ([warm_up_api](https://api-docs.wisprflow.ai/warm_up_api.md), [warm_up_rest_api](https://api-docs.wisprflow.ai/warm_up_rest_api.md)). For us: call it when the mic button goes down.
- Latency: no SLA or number beyond "blazing fast API" ([introduction](https://api-docs.wisprflow.ai/introduction.md)) and the example `total_time: 432` ms. REST is labelled "slower" than the socket ([rest_api](https://api-docs.wisprflow.ai/rest_api.md)).
- Rate limits: none documented. Billing is by "usage tokens". "At this moment we don't have support to add API limits directly in the dashboard, make sure you use the API in your code responsibly." ([usage_billing](https://api-docs.wisprflow.ai/usage_billing.md))

### 1.7 Hindi support and output script

- The API docs list no languages. They say "100+ languages" ([introduction](https://api-docs.wisprflow.ai/introduction.md)) and take ISO 639-1 codes, so Hindi would be `hi`.
- Wispr's help center (app, not API) says accuracy "is strongest in widely spoken languages such as English, Cantonese, Chinese, Hindi, ..." and "One language is recorded per dictation, not per word: mixed-language speech is less reliable" ([help: accuracy](https://docs.wisprflow.ai/articles/4048537120-what-to-expect-from-flow-accuracy-and-known-limitations)).
- In the app, **Hinglish** is a separate variant that "Writes Hindi in Latin letters and formats English normally". "Flow does not detect it automatically, and selecting Hindi plus English does not request Latin-script Hindi." ([help: multiple languages](https://docs.wisprflow.ai/articles/3191899797-use-flow-with-multiple-languages))
- **The API documents no way to ask for Hinglish/Latin output.** ISO 639-1 has no Hinglish code. App tests by competitors show Flow writing Devanagari with English words in Latin for Hinglish speech, for example `Team को बोलो: Reel का first cut आज रात तक चाहिए` ([speech.si, competitor-run](https://speech.si/compare-wispr-flow.html); [Mumble, competitor-run](https://heymumble.com/tests/multilingual-dictation-2026-09)). Expect the same from the API with `language: ["hi"]`. **UNVERIFIED** until the first real call.

---

## 2. Sarvam AI (fallback STT, TTS, translation)

All Sarvam endpoints authenticate with the `api-subscription-key` header ([STT REST](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api.md)). Dictate also accepts `Authorization: Bearer <key>` ([Dictate overview](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview.md)). New accounts get "₹100 worth of free credits" that never expire ([pricing](https://docs.sarvam.ai/api/getting-started/pricing.md)). Prices below are pay-as-you-go, excluding GST.

### 2.1 Speech-to-text: Saaras v4

**REST** `POST https://api.sarvam.ai/speech-to-text`, `multipart/form-data`, "Max duration 30 seconds per request". Formats: WAV, MP3, AAC, FLAC, OGG/Opus, M4A/MP4, AIFF, AMR, WMA, WebM. Default model `saaras:v4`. ([STT REST](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api.md))

Form fields: `file`, `model` (`saaras:v4`), `mode`, `language_code` (`hi-IN`, or `unknown` to auto-detect), `keyterms` (JSON array, up to 50 terms of 64 characters, v4 only), `with_timestamps` (sentence-level chunks, no word timings), and `input_audio_codec` (only for raw PCM, which "must be 16 kHz") ([STT REST](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api.md), [Saaras model](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras.md), [language codes](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/specify-language-codes.md)).

```bash
curl -X POST https://api.sarvam.ai/speech-to-text \
  -H "api-subscription-key: $SARVAM_API_KEY" \
  -F model="saaras:v4" -F mode="codemix" -F language_code="hi-IN" \
  -F 'keyterms=["Ramesh","sariya","dihadi"]' \
  -F file=@clip.wav
```

Response ([Saaras model](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras.md)):

```json
{
  "request_id": "20260209_abc123-...",
  "transcript": "नमस्ते, आप कैसे हैं?",
  "timestamps": null,
  "diarized_transcript": null,
  "language_code": "hi-IN",
  "language_probability": 0.95
}
```

`language_probability` is filled only when you auto-detect; it is `null` when you send a language code. There is no transcript confidence. ([Saaras model](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras.md))

**Modes**, for audio saying "मेरा फोन नंबर है 9840950950" ([output modes](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/select-output-mode.md)):

| `mode` | Output |
| --- | --- |
| `transcribe` (default) | `मेरा फोन नंबर है 9840950950` (numbers normalised) |
| `translate` | `My phone number is 9840950950` (English only) |
| `verbatim` | `मेरा फोन नंबर है नौ आठ चार zero नौ पांच zero नौ पांच zero` (fillers and spoken numbers kept) |
| `translit` | `mera phone number hai 9840950950` |
| `codemix` | `मेरा phone number है 9840950950` |

**Streaming:** `GET wss://api.sarvam.ai/speech-to-text-realtime/ws?language_code=hi-IN&...`. Query params include `model`, `mode` (applies to the final transcript only), `stream_type` (`fast` / `balanced` / `simulated`), `endpointing` (`vad` or `manual`), `encoding` (`linear16` and others, mono), `sample_rate` (8000 or 16000 only), VAD settings `threshold` 0.3, `silence_duration_ms` 1000 and `min_speech_duration_ms` 250, plus `keyterms`. Client sends `{"event":"audio_input","audio":"<base64>"}` and later an `end` event. Server sends `transcript.partial`, `transcript.final` and `error` (`code`, `is_fatal`, `message`). ([realtime streaming](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming.md)) The key goes in a header, which a browser WebSocket cannot set, so the socket has to be opened from a server ([Dictate live](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/live-dictation.md) states this for the Dictate socket).

**Price and limits:** ₹0.49 per minute, billed per second. Pay-as-you-go REST limit is 60 requests/min; streaming allows 20 concurrent sockets ([pricing](https://docs.sarvam.ai/api/getting-started/pricing.md)).

### 2.2 Sarvam Dictate (launched 2026-11-23)

Routes: clip `POST https://api.sarvam.ai/v2/dictate` (≤30 s, ≤10,000,000 bytes), job `POST /v2/dictate/jobs` (≤1 h), live `WSS /v2/dictate/ws` ([Dictate overview](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview.md), [limits](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/limitations.md)).

Clip request: multipart. `file` plus optional `language_code`, `mode` (`codemix`, `transcribe` (default), `translit`, `verbatim`), `style` (JSON: `preset` = `clean` (default) | `light` | `none`, `rules` ≤2,000 chars), `vocabulary` (JSON list of ≤1,000 `{word, sounds_like[], description}`), `context` (JSON: `reference` ≤50,000 chars, `text` ≤2,000), `output_rules` (≤4,000 chars), `model` (a pinned snapshot) ([clip reference](https://docs.sarvam.ai/api-reference/dictate/clip.md), [limits](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/limitations.md)).

Clip response (example from the [clip reference](https://docs.sarvam.ai/api-reference/dictate/clip.md)):

```json
{
  "request_id": "20261107_3e2d9211-...",
  "model": "dictate-v1-2026-11-04",
  "transcript": "कल तक Centrix का invoice भेजना है और client को call करना है।",
  "text": "- कल तक Zentrix का invoice भेजना है।\n- और client को call करना है।",
  "language_code": "hi-IN",
  "corrections": [{ "heard": "Centrix", "wrote": "Zentrix", "source": "vocabulary" }],
  "degraded": null,
  "usage": { "audio_duration_s": 4.306, "words": 13, "llm_input_tokens": 5988, "llm_output_tokens": 20 }
}
```

- `transcript` is "The words that speech recognition heard. Dictate does not change this text." `text` is the finished version. If `degraded` is not null (`llm_timeout`, `llm_error`, `llm_guard_failed`, `llm_context_limit`, `asr_error`, `asr_timeout`), `text` is the raw transcript and the clip is not billed. ([clip reference](https://docs.sarvam.ai/api-reference/dictate/clip.md))
- `output_rules` returns one extra `output.text` built from the whole clip, for example a JSON record with keys you describe. Sarvam's advice: "Use null for a value that was not said", "Write every value in English" for Indian-language audio, and "Do sums in your own code" because "The model's sums are not reliable". ([structured output](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/structured-output.md))
- Money formatting can be set in `style.rules`, for example "Write money amounts as the ₹ sign and digits with Indian digit grouping, for example ₹1,25,000." ([style rules](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/style-rules.md))
- Vocabulary: "Send the names of this recording, not your catalogue." `sounds_like` is for a name recognition keeps getting wrong in the same way. "`vocabulary` corrects words that recognition wrote. It cannot bring back a word that recognition lost." ([custom vocabulary](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/custom-vocabulary.md))
- Latency (vendor claim): "the finished text arrives about half a second after the audio ends. The median is 0.51 s, and 95 in 100 clips finish within 0.91 s." ([Dictate product page](https://www.sarvam.ai/apis/dictate))
- Accuracy (vendor-run benchmark on Kivi user dictations): Hinglish needed 6.6% character edits, against 17.0% for Gemini 3.5 Transcribe and 14.7% for AssemblyAI Dictation ([Dictate blog](https://www.sarvam.ai/blogs/sarvam-dictate)).
- Price: ₹0.50 per minute, silence included. A failed call or a degraded clip is not billed; a repeated request is billed again ([pricing](https://docs.sarvam.ai/api/getting-started/pricing.md)).

Dictate gotchas, all from the [clip reference](https://docs.sarvam.ai/api-reference/dictate/clip.md) and [audio and languages](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/audio-and-languages.md):
- Every option must be a form field. "A query parameter, such as `?language_code=hi-IN`, is ignored, and it does not return an error."
- A trailing slash (`/v2/dictate/`) "is answered with `307` to an `http://` address", so a client that follows it sends the key unencrypted.
- A wrong `language_code` is not an error: "English audio sent as `hi-IN` comes back as English words written in Devanagari, with no warning."
- A noise-only clip returns 200 with empty `text`.
- "There are no short-lived tokens, so a browser or app cannot open the socket safely." ([Dictate overview](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview.md))
- The default alias `dictate-v1` moves to newer snapshots after 30 days' notice. Snapshots changed how amounts are written: `-04` wrote "550,000 rupees" and `-05` writes "₹5,50,000". "Even with a pinned snapshot, results vary a little between runs." ([pin model version](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/pin-model-version.md))
- The docs' SDK examples use pre-release SDKs (`sarvamai` 0.1.49a1, JS 1.1.22-alpha.1) ([Dictate overview](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview.md)). A plain `fetch` with `FormData` avoids that dependency.

**Dictate or raw Saaras for us?** Dictate fits better, for three reasons:
1. One call returns both the unedited ASR `transcript` and the cleaned `text`. Sarvam's own guidance: "keep the Speech-to-Text transcript for your records, and use Dictate for the text you show" ([Dictate overview](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview.md)). Dictate gives you both in one response for ₹0.01/min more than Saaras.
2. `vocabulary` with `sounds_like` (1,000 entries) is stronger than Saaras `keyterms` (50 terms), and `corrections` shows exactly which words were swapped.
3. `output_rules` could replace the separate LLM extraction call on this path.

**Is "the text the speaker meant" good or bad for evidence?** Bad as the only record, fine next to the raw one. `style.preset=clean` "keeps only the corrected version of a self-correction" ([style rules](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/style-rules.md)). The clean text is a good input for extraction but should never be the evidence. Two cautions about `transcript`:
- It is the ASR output in the chosen mode, so in `codemix` or `transcribe` mode spoken numbers are already turned into digits. Only `verbatim` keeps "numbers as words, no edits" ([choose script](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/choose-script.md)).
- The audio file is the only true primary evidence. Every transcript is derived from it.

### 2.3 Text-to-speech: Bulbul

- **Latest model:** `bulbul:v4-flash` ("recommended for new integrations"). `bulbul:v3` is still the default when `model` is omitted. 11 languages including `hi-IN`. ([Bulbul model](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul.md))
- **Hindi voices:** 116 Hindi voices on v4 Flash ([voices](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices.md)), for example `aparna_hi_customer`, `amit_hi_conversational`, `kavya_hi_conversational` and `ishita_hi_numbers`. `_enhi_` personas (such as `shubh_enhi_banking`) are for mixed English and Hindi text. The default is `shubh_enhi_ads`. v3 names (`shubh`, `priya`, ...) are invalid on v4 Flash and return 400. ([Bulbul model](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul.md), [best practices](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/best-practices.md))
- **Script matters:** "Romanised Indic input degrades quality ... Always use native script for Indic words (e.g., `आपका order confirm हो गया है`)" ([Bulbul model](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul.md)). The LLM must write the confirmation in Devanagari.
- **Numbers and currency:** set `enable_preprocessing: true` (default `false`) and "write numbers, dates and currency the way they appear in print. Standard digit grouping such as `10,000` or `5,00,000` is fine." Example: `"आपका bill ₹5,00,000 है, due date 15/03/2026 है।"` with `language_code: "hi-IN"`. ([best practices](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/best-practices.md), [preprocessing](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/enable-text-preprocessing.md)). Unknown fields are ignored silently, so a misspelt `enable_preprocessing` does nothing ([preprocessing](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/enable-text-preprocessing.md)).
- **Endpoints** ([which TTS API](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/which-api-to-use.md)): REST `POST /text-to-speech` (≤2,500 chars; JSON `{request_id, audios:[base64]}`, WAV by default), HTTP stream `POST /text-to-speech/stream` (≤3,500 chars; raw audio, MP3 by default), WebSocket `wss://api.sarvam.ai/text-to-speech/ws`. Controls: `pace` 0.5 to 2.0, `pitch` -0.5 to 0.5, `loudness` 0.1 to 2.5, `speech_sample_rate`, `output_audio_codec`. No SSML. ([Bulbul model](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul.md))
- **Latency (vendor claim):** "under 250 ms time-to-first-audio in production" for v4 Flash, "upto 40% faster than V3" ([Bulbul v4 Flash blog](https://www.sarvam.ai/blogs/bulbul-v4-flash)).
- **Price:** v4 Flash ₹2.00 per 1,000 characters, v3 ₹3.00. Rate limit 60 req/min on pay-as-you-go. ([pricing](https://docs.sarvam.ai/api/getting-started/pricing.md)) A 100-character confirmation costs about ₹0.20, which is close to the STT cost of a 30 s clip (₹0.25).

```json
POST https://api.sarvam.ai/text-to-speech
{ "text": "रमेश की आज की हाज़िरी लग गई। दिहाड़ी ₹650।",
  "language_code": "hi-IN", "model": "bulbul:v4-flash",
  "speaker": "aparna_hi_customer", "enable_preprocessing": true,
  "pace": 0.9, "loudness": 1.5, "output_audio_codec": "mp3" }
```

(Request shape from [Bulbul model](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul.md) and [best practices](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/best-practices.md). The `pace` and `loudness` values are starting guesses for a noisy site, not documented recommendations.)

### 2.4 Translation (documents in another Indian language)

- Endpoint `POST https://api.sarvam.ai/translate`, JSON `{input, source_language_code, target_language_code, model?, mode?, output_script?, numerals_format?, speaker_gender?}` → `{request_id, translated_text, source_language_code}` ([translation API](https://docs.sarvam.ai/api/api-guides-tutorials/text-processing/translation.md), [Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura.md)).
- `mayura:v1`: 11 languages, 1,000 chars per request, modes `formal`, `modern-colloquial`, `classic-colloquial`, `code-mixed`, `output_script` (`roman`, `fully-native`, `spoken-form-in-native`), `numerals_format` (`international`, `native`) ([Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura.md)).
- `sarvam-translate:v1`: all 22 scheduled languages, 2,000 chars, formal style only, no `output_script` ([Sarvam Translate](https://docs.sarvam.ai/api/api-guides-tutorials/models/sarvam-translate.md)).
- Price: ₹2.00 per 1,000 characters. The Document Translation API (PDF, Word, spreadsheet, presentation and other files, original layout kept; [doc index](https://docs.sarvam.ai/api/llms.txt)) is ₹5.00 per 1,000 characters per target language ([pricing](https://docs.sarvam.ai/api/getting-started/pricing.md), [doc translation](https://docs.sarvam.ai/api/api-guides-tutorials/doc-translation/overview.md)).

---

## 3. Browser audio capture on Android Chrome

### 3.1 Getting 16 kHz mono PCM WAV

**Option A (recommended): `new AudioContext({ sampleRate: 16000 })` plus an AudioWorklet.**
- Chromium resamples a microphone `MediaStream` to the context's sample rate; Firefox used to throw instead. The Web Audio spec was changed in 2021 to require resampling. ([WebAudio issue #2322](https://github.com/WebAudio/web-audio-api/issues/2322), which links Chromium bug 945305)
- `sampleRate` may be anything from 3000 to 768000 Hz; an unsupported value throws `NotSupportedError` ([MDN AudioContext()](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/AudioContext)).
- `wavtools` itself does exactly this: `getUserMedia({audio:true})`, then `new AudioContext({ sampleRate })`, then an AudioWorklet ([wavtools source](https://raw.githubusercontent.com/keithwhor/wavtools/main/lib/wav_recorder.js)).
- No source I found confirms this on Android specifically. Check `ctx.sampleRate === 16000` on the target phone. **UNVERIFIED on Android.**

**Option B: MediaRecorder (WebM/Opus) → `decodeAudioData` → `OfflineAudioContext(1, n, 16000)` → WAV.** This is Wispr's own REST sample ([REST quickstart](https://api-docs.wisprflow.ai/rest_api_quickstart.md)). It gives a compact Opus file for storage, but adds a decode step after the user stops. Sarvam accepts WebM directly ([STT REST](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api.md)); Wispr does not.

**Library check.**
- `wavtools`: MIT licence, 103 stars, last push 13 Nov 2024, npm 0.1.5 from the same day ([GitHub API](https://api.github.com/repos/keithwhor/wavtools), [npm](https://registry.npmjs.org/wavtools)). It came out of the OpenAI Realtime Console and its examples record at 24 kHz ([README](https://raw.githubusercontent.com/keithwhor/wavtools/main/README.md)). Its `requestPermission()` calls `window.alert` on denial ([source](https://raw.githubusercontent.com/keithwhor/wavtools/main/lib/wav_recorder.js)). Two years without changes; it buys little over ~40 lines of your own code.
- `@ricky0123/vad-web` already hands you `onSpeechEnd(audio)` as "Float32Array of audio samples at sample rate 16000" ([vad-web API](https://docs.vad.ricky0123.com/user-guide/api/)). If you adopt it for auto-stop, it also does the resampling; then only Int16 conversion and a 44-byte header remain.

A 30 s clip at 16 kHz × 16-bit mono is 960 KB of PCM (plus the 44-byte header) and about 1.28 MB as base64 (arithmetic). Both are far under Wispr's 25 MB and Dictate's 10 MB.

Minimal capture sketch (Option A):

```js
// worklet.js
registerProcessor('pcm', class extends AudioWorkletProcessor {
  process([input]) { if (input[0]) this.port.postMessage(input[0].slice(0)); return true; }
});

// app.js (call inside the tap/press handler so the context may start)
const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
const ctx = new AudioContext({ sampleRate: 16000 });
await ctx.audioWorklet.addModule('/worklet.js');
const node = new AudioWorkletNode(ctx, 'pcm');
const chunks = [];
node.port.onmessage = (e) => chunks.push(e.data);
ctx.createMediaStreamSource(stream).connect(node);
// on stop: stream.getTracks().forEach(t => t.stop()); await ctx.close();
// then Float32 -> Int16, prepend the 44-byte RIFF header (Wispr's REST sample has the header code).
```

Chrome's autoplay policy starts an AudioContext created without a user gesture in the "suspended" state, so create or `resume()` it inside the tap handler ([Chrome autoplay policy](https://developer.chrome.com/blog/autoplay)).

### 3.2 getUserMedia constraints in noise

- **How Chrome on Android applies them:** "we do not use granular control of getUserMedia() constraints on Android. If Echo Cancellation (EC) is on, we use the `AAUDIO_INPUT_PRESET_VOICE_COMMUNICATION` preset ... If EC is off," Chrome now uses `AAUDIO_INPUT_PRESET_GENERIC` (previously CAMCORDER), which "still enables Automatic Gain Control". So on Android, `echoCancellation` is the switch that picks the platform's voice-call processing chain. ([Chromium commit d617419](https://chromium.googlesource.com/chromium/src/media/+/d6174190fde00389d9ad2f4217deafc4fdee7296))
- **What the voice-call preset does:** Android pairs `VOICE_COMMUNICATION` with AEC and noise suppression "Tuned for stationary noise". Android also tells OEMs not to enable noise suppression by default on the `VOICE_RECOGNITION` source ([AOSP pre-processing](https://source.android.com/docs/core/audio/implement-pre-processing)), which hints that NS can hurt recognisers. Chrome does not use that source.
- **`voiceIsolation`:** shipped in Chrome 121 for desktop, but it "only takes effect on platforms where there is low-level support ... Currently this is limited to a selected number of ChromeOS devices"; no Android milestone is listed ([chromestatus](https://chromestatus.com/feature/5106413661847552)). Do not rely on it.
- **Defaults:** `vad-web`'s default stream uses `channelCount: 1, echoCancellation: true, autoGainControl: true, noiseSuppression: true` ([vad-web API](https://docs.vad.ricky0123.com/user-guide/api/)). Wispr's samples use plain `{audio: true}` ([websocket_quickstart](https://api-docs.wisprflow.ai/websocket_quickstart.md)).
- **No primary source says which setting gives better ASR on Android in construction noise.** Sarvam's own FAQ gives "Heavy accent or background noise: 85-90%" accuracy versus 95-98% for clear speech (vendor claim) ([STT FAQ](https://docs.sarvam.ai/api/speech-to-text/faq.md)). Cheapest way to settle it: record ten site phrases twice, once with `echoCancellation: true` (voice-call chain) and once with `false` (GENERIC + AGC), send both to the STT, and compare. Log `track.getSettings()` with every clip ([MDN getSettings](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/getSettings)).

### 3.3 Mic open = phone in call mode (affects read-back)

- Chromium's Android audio manager switches the phone to `MODE_IN_COMMUNICATION` and restores `MODE_NORMAL` when input closes ([AudioManagerAndroid.java](https://chromium.googlesource.com/chromium/src/media/+/master/base/android/java/src/org/chromium/media/AudioManagerAndroid.java)).
- Open Chromium issue (Sep 2025): "as soon as getUserMedia({audio:true}) is called, the system routes the session into 'communication mode'", the volume keys control call volume, and assistant audio is "too quiet". Reproduced on Pixel 6, Galaxy S21 and OnePlus 9 with Chrome 126 to 139; disabling echoCancellation "help[s] inconsistently". ([issue 443255997](https://issuetracker.google.com/issues/443255997))
- Design consequence: **stop every mic track and close the AudioContext before playing the confirmation**, and do not keep an always-on mic for VAD during read-back.

### 3.4 Voice activity detection for auto-stop

- `@ricky0123/vad-web` runs Silero VAD on ONNX Runtime Web. Latest 0.0.31 (12 Sep 2026); npm unpacked size about 6.8 MB ([npm](https://registry.npmjs.org/@ricky0123/vad-web)).
- Models: `legacy` (default, 1,536-sample frames), `v5` and `v6` (512-sample frames = 32 ms at 16 kHz); "Using `"v6"` is recommended" ([models](https://docs.vad.ricky0123.com/user-guide/models/)).
- Defaults: `positiveSpeechThreshold` 0.3, `negativeSpeechThreshold` 0.25, `redemptionMs` 1400 (the silence that ends speech), `preSpeechPadMs` 800, `minSpeechMs` 400 ([vad-web API](https://docs.vad.ricky0123.com/user-guide/api/)).
- Offline: you can self-host the `.onnx` models, `vad.worklet.bundle.min.js`, and the onnxruntime-web `.wasm` and `.mjs` files via `baseAssetPath` / `onnxWASMBasePath` ([browser guide](https://docs.vad.ricky0123.com/user-guide/browser/)). Precache them in the service worker and VAD works offline.
- Size and speed from third parties: the Silero v5 model is "about 2 MB", one frame scores "in under a millisecond" on one CPU thread, and Silero "separates a human voice from a television, a fan or a passing truck, which no volume threshold can do" ([micdrop blog](https://micdrop.dev/blog/voice-activity-detection-browser)). A competing library measured vad-web at 5,520 KB downloaded, 175 to 215 ms to start, and 0.18 ms per frame in Chromium on Apple Silicon ([Auricle benchmarks, competitor-run](https://himanshu007-creator.github.io/auricle/benchmarks.html)). Expect slower numbers on a mid-range Android phone.
- On a construction site, a simple loudness threshold will treat drills and trucks as speech, so it is not a usable auto-stop there.

### 3.5 Hold-to-talk vs tap-to-talk for low-literacy users

No published study directly compares hold-to-talk with tap-to-talk for low-literate adult workers in India. Closest evidence:
- **CHI 2026, ChatFriend** (voice chatbot in low-resource Indian schools, hold-to-talk button): "approximately 35% of learners required explicit guidance to operate the hold-to-talk microphone button correctly", and "students suggested a simplified one-tap microphone activation and a larger, more prominent icon" ([ACM DL](https://dl.acm.org/doi/10.1145/3772318.3791266)).
- **CHI 2013, VideoKheti** (low-literate farmers, Madhya Pradesh): the team rejected push-to-talk because it "would have required as many operations as navigating with the graphics (2 taps on the screen), but with more uncertainty", and recorded for a fixed 7 s after each prompt instead. Speech input was rejected for close to 60% of low-literate users' attempts, against about 33% for higher-literate users. ([paper PDF](https://cutrell.org/papers/Cuendet-CHI2013-VideoKheti-Final.pdf))
- **Familiar pattern:** WhatsApp voice notes are press-and-hold, release to send, slide left to cancel, and slide up to lock hands-free ([how-to, secondary](https://sendmyvoice.com/blog/how-to-send-a-voice-message-on-whatsapp)). Sliding left by mistake cancels the message, which the same guide lists as a common failure. I did not retrieve WhatsApp's own help page.
- Text interfaces fail first-time low-literacy users; speech helps only those who understand the dialog ([Medhi et al. 2011, ACM TOCHI](https://doi.org/10.1145/1959022.1959024)).

Recommendation: one large mic button. A short tap starts recording and a second tap stops it. A press longer than about half a second acts as hold-to-talk, so WhatsApp habits work too. Add a hard stop at 28 s with an audible cue, and do not use slide gestures. Auto-stop by VAD is an optional later addition.

---

## 4. Read-back without a paid API: `speechSynthesis` with `hi-IN`

- Chrome supports speech synthesis on Android ([micdrop TTS overview](https://micdrop.dev/blog/text-to-speech-javascript)). On Android it speaks with "the engine the user picked in the system settings, Google's by default" (same source).
- **Offline depends on the voice.** "Depending on the platform, Chrome might have to be online for the speech synthesis to work. Examine the `localService` flag of the `voice` object" ([Chrome developers blog](https://developer.chrome.com/blog/web-apps-that-talk-introduction-to-the-speech-synthesis-api)).
- **Android quirks** (Readium's cross-browser testing notes, [Readium](https://readium.org/speech/docs/WebSpeech.html)):
  - Only the system language and some popular languages are preloaded; other voices must be downloaded deep in system settings.
  - "Chrome on Android doesn't return the list of voices available to the users, instead it returns an unfiltered list of languages/regions", so `hi-IN` can appear even when no Hindi voice pack is installed.
  - "If the user selects a language/region for which the voice pack needs to be downloaded, Chrome will default to an English voice instead."
  - Android reports `lang` with an underscore (`en_us`).
- `getVoices()` returns an empty array on the first call in Chrome; wait for `voiceschanged` ([micdrop TTS overview](https://micdrop.dev/blog/text-to-speech-javascript)). On Chrome for Android, set `utterance.lang` explicitly ([talkrapp notes](https://talkrapp.com/speechSynthesis.html)).
- Quality: no primary source rates Google's Hindi voice. **UNVERIFIED.** It can sound fine on a phone with the Hindi pack installed, or it can read Devanagari with an English voice on a phone without one, and the page cannot tell which happened.

Verdict: use Bulbul for the read-back and `speechSynthesis` (with `utterance.lang = 'hi-IN'`) only when the Bulbul call fails or times out. Always show the confirmation on screen as well (large numerals plus icons) so a wrong voice never leaves the worker without confirmation. With no network there is no transcript and so nothing to confirm: queue the WAV in the service worker and play one fixed "saved, will be entered when the network is back" line, recorded once and precached, rather than trusting whatever Hindi voice the phone has.

---

## 5. Hindi and Hinglish accuracy evidence

**Wispr Flow.** I found no independent or academic benchmark of Wispr on Hindi, and none of its API. Everything below is about the desktop or phone app, and most is competitor-run:
- Wispr's own help center lists Hindi among its strongest languages (vendor claim) ([help: accuracy](https://docs.wisprflow.ai/articles/4048537120-what-to-expect-from-flow-accuracy-and-known-limitations)).
- Caddie (competitor-run, 8 clips, one speaker, about 70 s, Indian English and Hinglish, clean virtual-mic audio): Wispr Flow 7.9% WER with a 0.84 s median wait; Kivi (Sarvam) 9.1%; Apple dictation 25.5%. The authors call a 1 to 2 point gap noise. ([Caddie benchmark](https://usecaddie.app/research/dictation-accuracy))
- Flula (competitor-run, 19 languages, November 2026): for Hindi, 53% of Wispr's dictations came out fully right (Flula also 53%); for "Two languages in one dictation", 61% ([Flula comparison](https://flula.io/vs/wispr-flow/)).
- Mumble (competitor-run, synthetic audio): Wispr handled both Hindi-English test pairs, writing `कल meeting 10:00 बजे है। Deck पहले भेज दो।` ([Mumble test](https://heymumble.com/tests/multilingual-dictation-2026-09)).
- Wispr's Series B post describes a new model aimed at background noise and code-switching (vendor; quoted in [hackathon-and-wispr-flow.md](./hackathon-and-wispr-flow.md), source <https://wisprflow.ai/post/series-b>).
- None of these used noisy field audio.

**Voice of India** (IIT Madras and Josh Talks, unscripted phone conversations, 536 h, 36,691 speakers). Hindi OIWER (orthographically informed WER, which accepts valid spelling variants) from Table (a) ([arXiv 2604.19151 v4](https://arxiv.org/html/2604.19151v4)):

| Model | Hindi OIWER |
| --- | --- |
| Sarvam Audio | 5.0 |
| Gemini 3 Pro | 6.0 |
| Saarika 2.5 (Sarvam) | 6.2 |
| Amazon Transcribe | 6.8 |
| ElevenLabs Scribe v2 | 7.7 |
| Indic Conformer | 8.2 |
| Gemini 3 Flash | 8.3 |
| Microsoft Speech-to-Text | 11.4 |
| Deepgram Nova 3 | 13.0 |
| AssemblyAI Universal | 19.3 |
| GPT-4o Mini Transcribe | 19.6 |
| GPT-4o Transcribe | 33.9 |

Wispr is not in the benchmark. Neither is Saaras v4: the Sarvam entries are "Sarvam Audio" and the older Saarika 2.5. The audio is telephone speech, not a construction site. Earlier research found that the best Indic models degrade to 27 to 34% WER on in-the-wild audio (Vimarsha, see [tech-building-blocks.md](./tech-building-blocks.md)).

No data exists for our exact conditions. Collect 20 to 30 real clips at a site early and score both providers on them, with amounts and names as the critical fields.

---

## 6. Recommended pipeline

### 6.1 Shape

```
[PWA] tap/press mic
  ├─ ping /api/warm (server calls Wispr GET /warmup_dash if Wispr is active)
  ├─ getUserMedia → AudioContext(16 kHz) → AudioWorklet → Int16 PCM (hard stop at 28 s)
  ├─ on stop: stop tracks, close AudioContext (phone leaves call mode)
  └─ POST /api/clip  (multipart: clip.wav, worker/site ids, track.getSettings(), device time)
     offline: queue the WAV, play a precached "saved" line, send when back online
[Server, one request per clip]
  1. store WAV as received; sha256; duration
  2. STT (provider chosen below) → { raw_transcript, clean_text, ... }
  3. LLM: extract ledger entries from clean_text (raw_transcript as cross-check) + Devanagari confirmation text
  4. Bulbul v4 Flash TTS (hi-IN, enable_preprocessing) → mp3
  5. respond { entries, confirm_text, confirm_audio_b64, evidence_id }
[PWA] play mp3 (speechSynthesis hi-IN if the Bulbul call failed), show the same text in big type,
      worker taps ✓ or ✗; ✗ means re-record
```

Keep keys on the server. Sarvam has no browser tokens ([Dictate overview](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview.md)). Wispr client JWTs exist, but the audio has to reach your storage anyway, so routing it through one server call keeps it to one upload per clip.

### 6.2 Primary path: Wispr REST (only if a key arrives)

`POST https://platform-api.wisprflow.ai/api/v1/dash/api` with `{audio: <base64 wav>, language: ["hi"], context: {app: {name: "Apni Hazri", type: "other"}, dictionary_context: [worker names, site names, material words]}}`. Store `id`, `text` and `detected_language`. Because Wispr returns only edited text, set `raw_transcript` from a parallel Sarvam call (see 6.4) or leave it null and rely on the audio. Check the first responses for script (Devanagari vs Latin) before writing the extraction prompt.

### 6.3 Fallback path (build this first): Sarvam Dictate clip

`POST https://api.sarvam.ai/v2/dictate`, all fields as form parts:
- `file`: the WAV
- `language_code`: `hi-IN`
- `mode`: `codemix`
- `model`: a pinned snapshot. The docs list `dictate-v1-2026-11-04` and `dictate-v1-2026-11-05` ([pin model version](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/pin-model-version.md)); the launch post's sample uses `dictate-v1-2026-11-11` ([Dictate blog](https://www.sarvam.ai/blogs/sarvam-dictate)). Pin whichever writes amounts as `₹5,50,000` on your test clips.
- `vocabulary`: JSON list of this worker's crew and this site's names, plus `sounds_like` forms as you find them
- `style`: `{"preset":"clean","rules":"Write money amounts as the ₹ sign and digits with Indian digit grouping, for example ₹1,25,000."}`

Store `transcript` as raw, `text` as clean, plus `corrections`, `degraded`, `model`, `request_id` and `usage`. In `codemix` mode the raw `transcript` already has spoken numbers turned into digits ([choose script](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/choose-script.md)), so it is the ASR's reading of the amount, not the words said. Accept that and treat the audio as ground truth. If a dispute ever needs the spoken words, re-run the stored WAV through `mode=verbatim` ("numbers as words, no edits") at that point; it is the same price per minute. If `text` is empty, the clip had no speech: ask the worker to say it again. Optional: put the ledger schema in `output_rules` and skip the separate LLM call on this path, but still do sums in code.

### 6.4 How to switch

- One function, `transcribe(wav) -> {provider, model, request_id, raw_transcript, clean_text, language, latency_ms}`, with two small branches. No provider classes.
- `STT_PROVIDER=wispr|sarvam` env var. When Wispr is active, fall back to Sarvam automatically on 401, 5xx or a timeout (start with 5 s), using the same WAV bytes. Record which provider produced each entry.
- Optional, once both work: run Sarvam in parallel with Wispr and compare the amounts both engines extracted. If they disagree, make the worker confirm. This adds no latency and costs ₹0.25 per 30 s clip.

### 6.5 What to store as evidence (per clip)

| Field | Source |
| --- | --- |
| `audio_wav` (immutable), `sha256`, `duration_ms`, `bytes` | client upload, as received |
| `capture` = `track.getSettings()` (echoCancellation, noiseSuppression, autoGainControl, sampleRate), `ctx.sampleRate`, user agent, device and server time | client + server |
| `stt.provider`, `stt.model` (Dictate snapshot / `saaras:v4` / Wispr with the date), `stt.request_id` (Sarvam `request_id` / Wispr `id`), `stt.language` | API response |
| `raw_transcript` (digits already normalised in `codemix`) | Dictate `transcript` or Saaras output; for Wispr, a parallel Sarvam call or null |
| `clean_text`, `corrections[]`, `degraded` | Dictate `text` / Wispr `text` |
| `extraction` (LLM model, prompt version, JSON output) | your LLM call |
| `confirmation_text`, `tts.model`, `tts.speaker` | Bulbul request |
| `worker_action` (confirmed / rejected / re-recorded) + time | client |

The audio is the evidence. Both transcripts are derived from it and can change between model snapshots ([pin model version](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/pin-model-version.md)), so store the model name next to every transcript.

### 6.6 Gotchas that change the design

1. **Wispr returns only auto-edited text, with no raw transcript and no confidence.** It cannot be the sole source of the raw-words record ([rest_api_v2](https://api-docs.wisprflow.ai/openAPI/rest_api_v2.yaml), [introduction](https://api-docs.wisprflow.ai/introduction.md)). Neither provider gives a transcript confidence score, so "please repeat" decisions must come from extraction checks (missing amount, unknown name, engines disagree), not from the ASR.
2. **The "raw" transcript is not the spoken words for amounts.** In `codemix` or `transcribe` mode Sarvam converts spoken numbers to digits before you see `transcript`; only `verbatim` keeps them as words ([choose script](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/choose-script.md)). The WAV is the only record of what was said about money.
3. **The 30 s ceiling is hard on the Sarvam side** (Saaras REST and the Dictate clip both reject longer clips with 400) ([STT REST](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api.md), [clip reference](https://docs.sarvam.ai/api-reference/dictate/clip.md)). Cap recording at 28 s on the client.
4. **Wispr access is gated and its Hindi/Hinglish API behaviour is undocumented.** Build and demo on Sarvam; treat Wispr as a swap-in ([quickstart](https://api-docs.wisprflow.ai/quickstart.md)).
5. **An open mic puts Android Chrome into call mode**, so the read-back plays at call volume. Release the mic before playback ([issue 443255997](https://issuetracker.google.com/issues/443255997)).
6. **`speechSynthesis` hi-IN can silently fall back to an English voice** on phones without the Hindi pack ([Readium](https://readium.org/speech/docs/WebSpeech.html)). Use it only when Bulbul fails, and always show the confirmation on screen too.
7. **Bulbul quality drops on romanised Hindi** ([Bulbul model](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul.md)). The LLM's confirmation must be Devanagari, with amounts in print form (`₹650`) and `enable_preprocessing: true`.
8. **Dictate request traps:** options in the query string are ignored, a trailing slash redirects to `http://`, and a wrong language code silently produces garbage ([clip reference](https://docs.sarvam.ai/api-reference/dictate/clip.md), [audio and languages](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/audio-and-languages.md)).

### 6.7 Rough budget per clip (vendor numbers)

- Latency after release: Dictate about 0.5 s median ([Dictate page](https://www.sarvam.ai/apis/dictate)) + LLM (your model) + Bulbul + upload of about 1 MB on mobile data. Bulbul's "under 250 ms time-to-first-audio" ([Bulbul blog](https://www.sarvam.ai/blogs/bulbul-v4-flash)) applies to HTTP streaming and WebSocket; plain REST "returns only after the full clip is generated" ([TTS best practices](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/best-practices.md)), and Sarvam gives no number for that. Start with REST (one base64 WAV/MP3 in the JSON response) and move to `POST /text-to-speech/stream` if the gap before the read-back is noticeable.
- Cost for a 30 s clip with a 100-character read-back: about ₹0.25 STT + ₹0.20 TTS + LLM ([pricing](https://docs.sarvam.ai/api/getting-started/pricing.md)). The ₹100 signup credit covers roughly 200 such clips of STT plus TTS.

### Skipped, add when needed

- **WebSocket streaming:** add it if measured post-release latency is the bottleneck.
- **VAD auto-stop:** add `vad-web` v6 if workers forget to tap stop.
- **Opus transcoding for storage:** add it if WAV storage cost matters.
- **Translation:** add it when a document in another language is actually requested.
