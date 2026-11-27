The card that reads an entry back word for word and waits for "हाँ" or "नहीं" before anything is saved.

- Provide the read-back text (filled from a code template, never written by the model), word timings from the speech engine, the spans filled from memory, and the confirm and reject handlers.
- Set the sentence in `readback`. Spoken words are `ink`, the current word sits on `signal-soft`, and words not yet spoken are `ink-2`. ElevenLabs `transcript-viewer` handles the timing.
- A value filled from memory gets a dashed `ink-3` underline and a note under the sentence: `ClockCounterClockwiseIcon` and "700 पिछली बार जैसा".
- End with "सही है?" and the confirm pair (see Button). The hint "बोलिए: हाँ या नहीं" sits under the discs, and the mic opens only after the speech ends.
- On "हाँ" the card folds into its LedgerRow (`spring-fold`), the balance ticks and the DayStrip gains a mark. On "नहीं" the sentence drops to `ink-2` and the card asks "क्या गलत है? बोलिए।"
- Never save on silence, and never let the screen text differ from the spoken text.
