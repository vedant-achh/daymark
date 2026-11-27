# Languages

Daymark is built to run in every Indian language. Adding one takes a data row and a set of reviewed templates, with no new code. Full research: `docs/research/languages-and-voice-providers.md` in the repository.

## Scripts and fonts

| Script | Languages | Font |
|---|---|---|
| Devanagari | Hindi, Marathi, Nepali, Konkani, Maithili, Dogri, Sanskrit, Bodo | Anek Devanagari |
| Latin | English, and Roman Hindi as a setting | Anek Latin |
| Bangla | Bengali, Assamese | Anek Bangla (check that it has ৰ and ৱ for Assamese) |
| Tamil, Telugu, Kannada, Malayalam, Gujarati, Gurmukhi, Odia | one language each | Anek in that script |
| Perso-Arabic | Urdu, Kashmiri, Sindhi | Noto Nastaliq Urdu, right to left |
| Ol Chiki | Santali | Noto Sans Ol Chiki |
| Meetei Mayek | Manipuri | Noto Sans Meetei Mayek |

- Keep digits Latin with Indian grouping in every language (`Intl.NumberFormat('en-IN')`).
- Load only the active script's font file at start.
- Right-to-left scripts flip the layout through logical CSS properties and mirror `ArrowLeftIcon`.

## How a language runs

1. One table, `languages.ts`, holds each language's code, script, direction, font, speech providers in order, voice, yes and no words, read-back templates and UI strings.
2. Speech in goes through one `transcribe()` router. Hindi and English try Wispr Flow first, then Sarvam Saaras v4. Every other language uses Saaras, which covers all 22 scheduled languages plus English, with ElevenLabs Scribe as the fallback. Employer names go in as keyterms.
3. Claude reads the transcript in its own script and returns the source words. Code resolves dates and does every sum. (Proposed, pending the owner's OK: the model also names a canonical form from a closed set, such as today, yesterday, a weekday or a date, so each language needs no hand-written list of date words.)
4. Code fills the read-back template. Templates are translated once and checked by a native speaker; nothing is translated at runtime.
5. Speech out uses ElevenLabs: Flash for Hindi and Tamil, v4 Turbo for the rest. (Proposed, pending the owner's OK: Sarvam Bulbul for the 11 languages it covers, which costs less and has Indian voices.) Fixed phrases are recorded once per language as static files.
6. The worker confirms with that language's yes or no word, or with the tick, which needs no language.

## What is live when

- The demo runs Hindi, English and one proof language (Bengali or Tamil) through the same engine, in a second script on screen.
- Every other row is switched on later, once it has ten recorded test sentences and a native speaker's sign-off. Eight languages have no text-to-speech voice yet (Konkani, Maithili, Dogri, Sanskrit, Kashmiri, Santali, Manipuri, Bodo). They get on-screen text and recorded fixed phrases until a voice exists.
- Also later, a missed-call line for feature phones runs on a hosted voice agent (Sarvam Voice Agents or ElevenAgents). The agent calls Daymark's engine as a tool and speaks the read-back word for word.
