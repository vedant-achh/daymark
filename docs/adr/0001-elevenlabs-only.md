# ElevenLabs is the only AI provider, and the agent reads both entries and answers

**Superseded in part on 29 Nov 2026.** The owner added Sarvam as a second, optional provider "for best experience": Bulbul reads cards aloud in the Indian languages it covers, and Saaras gives the eight chat-only languages a mic in chat. ElevenLabs still runs the agent alone, and the app works with no Sarvam key. The agent's model is now Claude Haiku 5.5 with Claude Sonnet 5.5 as the backup (`lib/agent/config.ts`).

On 27 Nov 2026 the owner cut the AI stack to ElevenLabs alone ("Why need anthropic"). Claude Opus 5.5 runs as the agent's model inside ElevenLabs, so the agent fills each card's fields and judges each answer to a card. Before anything saves, code checks that the agent's quote is in the worker's own words since the card opened, that every number matches the card, and that the card is the one open card. A yes then waits 1.5 seconds before it saves, and Undo stays up for 8 seconds after.

## Considered options

- Sarvam Saaras behind a separate Log mic, which hears all 22 scheduled languages. Dropped, so eight languages (Bodo, Dogri, Kashmiri, Konkani, Maithili, Manipuri, Sanskrit, Santali) type to the agent instead of speaking.
- A separate Claude call through the Anthropic SDK that read every answer, so the agent never judged its own card. Dropped for one key and a faster answer, accepting that no second model checks the agent's reading.

## Consequences

ElevenLabs is a single point of failure for talking and typing. Hand entry, the record, balances, the board count and documents need no key and keep working without it. Voice clips wait for the finale, so spoken entries keep their transcript and conversation id instead.
