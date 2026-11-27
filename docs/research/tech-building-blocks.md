# Voice tech building blocks (India-relevant), as of 2026-11-24

Researched with Exa + Firecrawl. Every claim links to its source.

## The headline: plain dictation is commoditizing, fast

- **Sarvam Dictate** launched 2026-11-23: a developer API that turns speech into "the text the speaker meant to write" in English + 22 Indian languages, Hinglish via `mode=codemix` (own script + English in Latin) or `mode=translit` (all Latin). ₹0.50/min including clean-up. Short clips (`POST /v2/dictate`, ~0.5 s after clip ends), hour-long jobs (`POST /v2/dictate/jobs`), live streaming (`GET /v2/dictate/ws`). Accepts up to 1,000 vocabulary terms with `sounds_like` forms; a phonetic matcher passes only likely terms to the LLM. Built on Saaras v4 (ASR) + Sarvam 105B (editor). Claims 6.6% character edits on Hinglish vs 17.0% for Gemini 3.5 Transcribe and 14.7% for AssemblyAI Dictation (vendor-run benchmark).
  - https://www.sarvam.ai/blogs/sarvam-dictate
  - https://www.sarvam.ai/apis/dictate
  - Press: https://www.thehindubusinessline.com/info-tech/sarvam-launches-ai-powered-dictation-api-for-english-22-indian-languages/article71735921.ece
- Sarvam's consumer dictation app **Kivi** (a direct Wispr Flow competitor in India) has seen 30M+ words dictated. https://www.sarvam.ai/blogs/sarvam-dictate , https://inc42.com/buzz/sarvam-ai-launches-dictation-api-for-english-22-indian-languages/
- **Murf Finch** launched the same week: streaming STT claiming #1 on Voice of India across 11 Indian languages, 50 ms time-to-final-segment, code-mixed support (vendor claim). https://inc42.com/buzz/sarvam-ai-launches-dictation-api-for-english-22-indian-languages/

**Implication:** "Hinglish dictation" alone is not a hackathon-winning idea any more; two funded companies shipped it this week. The value has to come from what happens *after* the words: structure, decisions, actions, memory.

## Speech recognition quality on real Indian speech

Independent benchmark: **Voice of India** (IIT Madras + Josh Talks), 536 h of unscripted phone conversations, 36,691 speakers, 15 languages. Hindi OIWER: Sarvam Audio 5.0, Gemini 3 Pro 6.0, Amazon Transcribe 6.8, ElevenLabs Scribe v2 7.7, IndicConformer 8.2, Microsoft 11.4, Deepgram Nova 3 13.0, AssemblyAI 19.3, GPT-4o Mini Transcribe 19.6. GPT-4o Transcribe collapses on several languages (e.g. Gujarati 98.2, Malayalam 97.0). "No system meets [WER < 20] consistently across all languages."
- https://arxiv.org/html/2604.19151v4
- Summary chart: https://www.extendfuture.com/blog/voice-agents-for-india/

**Vimarsha** (Interspeech 2026): best Indic models go from ~10-15% WER on clean field audio to 27-34% on in-the-wild audio; GPT-4o Transcribe averages 89.0 WER in-the-wild. https://interspeech-2026-wiki.vercel.app/papers/bhogale26b_interspeech/

**Indic DiarBench** (multi-speaker + diarization, 22 languages): Sarvam best (DER 16.0, cpWER 38.8); multi-speaker Indian audio is still hard for everyone. https://arxiv.org/pdf/2607.23808.pdf

**Implication:** for any India-facing demo, use an Indic-tuned model (Sarvam / IndicConformer / Gemini) rather than OpenAI's transcribe models. Multi-speaker conversation capture is still unsolved territory, which makes it technically deep but risky for a live demo.

## Sarvam STT API facts

- Saaras v3 (Feb 2026): native streaming, 22 languages + English, ~19% WER on IndicVoices (vendor-run). https://www.sarvam.ai/blogs/asr
- Saarika v2.5 is deprecated; use **Saaras v4** with `mode` (transcribe / translate / verbatim / translit / codemix). https://docs.sarvam.ai/api/getting-started/models/saarika
- Real-time WebSocket STT with a `codemix` parameter. https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws
- Pricing: STT ₹0.49/min pay-as-you-go (real-time, streaming, batch); batch with diarization ₹0.59/min. https://docs.sarvam.ai/api/getting-started/pricing , https://www.sarvam.ai/api-pricing

## Open questions (pending the hackathon research)

- Does the hackathon require using Wispr Flow as the voice layer? If so, Sarvam is a competitor of the sponsor and should be at most a fallback or a back-end piece, not the headline.
- Does Wispr Flow expose anything programmatic (API / MCP) beyond typing into the focused text field?
