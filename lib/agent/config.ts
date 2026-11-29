// The agent as code: `pnpm agent:sync` writes it to ElevenLabs, and nothing is changed in the dashboard.
export type Mode = "voice" | "chat";
export type CardKind = "entry" | "profile" | "form" | "declaration" | "setting" | "consent" | "delete";

export const AGENT_NAME = "Daymark";

// Defaults until they're measured: the agent spike and the model trial set these.
export const MODEL = "claude-haiku-5-5";
export const BACKUP_MODELS: readonly string[] = ["claude-sonnet-5-5"];
export const REASONING_EFFORT: string | null = "low";
export const CASCADE_TIMEOUT_S = 4;
export const ITEMS_PER_CALL: 1 | 8 = 8;
export const FIRST_MESSAGE = "";
// Whether the app reads each card back itself, rather than the agent.
export const READBACK_FALLBACK: Record<Mode, boolean> = { voice: true, chat: true };
// The spike's Hindi voice, proven on this account's plan.
export const VOICE_ID: string = "4O1sYUnmtThcBoSBrri7";
export const TTS_MODEL = "eleven_v4_turbo";
// Characters the app reads aloud through ElevenLabs a day, across all workers. Past it the read-back uses the phone's voice.
export const TTS_CHARS_PER_DAY = 20_000;

// Kinds of card that save by the tick alone, for a kind whose spoken answer fails its checks.
export const TAP_ONLY_KINDS: ReadonlySet<CardKind> = new Set();
export const HOLD_MS = 1_500;
export const ANSWER_TIMEOUT_MS = 8_000;
export const MAX_REOPENS = 2;
export const UNDO_OPEN_MS = 8_000;
export const QUIET_END_S = 20;
export const MAX_DURATION_S = 900;
export const CONVERSATION_FRESH_MS = 30 * 60_000;

// Daily caps, per device and app-wide, and the sessions that may run at once. Speech is counted in characters.
export const LIMITS = { sessionsPerDevice: 60, sessionsPerApp: 200, speechCharsPerDevice: 10_000, speechCharsPerApp: 15_000, concurrency: 4 };
