// The agent as code: `pnpm agent:sync` writes it to ElevenLabs, and nothing is changed in the dashboard.
export type Mode = "voice" | "chat";
export type CardKind = "entry" | "profile" | "form" | "declaration" | "setting" | "consent" | "delete";

export const AGENT_NAME = "Daymark";

// Defaults until they're measured: the agent spike and the model trial set these.
export const MODEL = "claude-haiku-5-5";
export const BACKUP_MODELS: readonly string[] = ["claude-sonnet-5-5"];
export const REASONING_EFFORT: string | null = "high";
export const CASCADE_TIMEOUT_S = 6;
export const ITEMS_PER_CALL: 1 | 8 = 8;
export const FIRST_MESSAGE = "";
// Whether the app reads each card back itself, rather than the agent.
export const READBACK_FALLBACK: Record<Mode, boolean> = { voice: true, chat: true };
// Anu, a warm natural Hindi voice from the ElevenLabs library, chosen by the owner. The spike's voice,
// "4O1sYUnmtThcBoSBrri7", is the fallback if the plan refuses a library voice.
export const VOICE_ID: string = "aVsH2QiTeYCLxmNw8Mpz";
export const TTS_MODEL = "eleven_v4_turbo";
// The app's languages that v4 Turbo speaks (docs/research/elevenlabs-agents-platform.md). Any other language is read in the phone's voice.
export const TTS_LANGS: ReadonlySet<string> = new Set(["hi", "en", "ta", "bn", "gu", "mr", "ne", "or", "te", "kn", "ml", "as", "pa", "ur", "sd"]);
// Characters the app reads aloud through ElevenLabs a day, across all workers. Past it the read-back uses the phone's voice.
export const TTS_CHARS_PER_DAY = 20_000;

// Sarvam Bulbul reads a card first in the languages below; ElevenLabs reads the rest and takes over when Sarvam fails.
// Speakers are v4 Flash personas from docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices, the conversational ones
// where a language has one (Tamil has only narration). Malayalam and Odia have no persona of their own, so they take a Hindi one.
export const SARVAM_TTS_MODEL = "bulbul:v4-flash";
export const SARVAM_VOICES: Readonly<Record<string, { code: string; speaker: string }>> = {
  hi: { code: "hi-IN", speaker: "roopa_hi_conversational" },
  en: { code: "en-IN", speaker: "roopa_en_conversational" },
  bn: { code: "bn-IN", speaker: "roopa_bn_conversational" },
  gu: { code: "gu-IN", speaker: "pooja_gu_conversational" },
  kn: { code: "kn-IN", speaker: "chaitra_kn_conversation" },
  mr: { code: "mr-IN", speaker: "ishita_mr_conversational" },
  pa: { code: "pa-IN", speaker: "anand_pa_conversation" },
  ta: { code: "ta-IN", speaker: "gokul_ta_narration" },
  te: { code: "te-IN", speaker: "kavitha_te_conversation" },
  ml: { code: "ml-IN", speaker: "roopa_hi_conversational" },
  or: { code: "od-IN", speaker: "roopa_hi_conversational" },
};
// Hindi and English cards go to ElevenLabs first, in the agent's own voice, so they sound like the agent. Sarvam is their fallback.
export const ELEVEN_FIRST: ReadonlySet<string> = new Set(["hi", "en"]);
// How long Sarvam has before ElevenLabs is tried.
export const SARVAM_WAIT_MS = 3_000;
// Characters a day through Sarvam across all workers (its free tier is small). Past it the card goes to ElevenLabs.
export const SARVAM_CHARS_PER_DAY = 20_000;

// Sarvam Saaras hears the eight languages the voice agent can't, for chat. Its free tier is about 100 credits, so the app
// listens for this many seconds a day across all workers; past it the mic button says so and typing still works. A
// recording is at most STT_MAX_S seconds (Sarvam's REST limit is 30) and STT_MAX_BYTES.
export const SARVAM_STT_MODEL = "saaras:v4";
// The eight chat-only languages in Sarvam's codes (docs.sarvam.ai Saaras, language support). All eight are listed there.
export const SARVAM_STT_LANGS: Readonly<Record<string, string>> = {
  ks: "ks-IN", brx: "brx-IN", doi: "doi-IN", kok: "kok-IN", mai: "mai-IN", mni: "mni-IN", sa: "sa-IN", sat: "sat-IN",
};
export const STT_SECONDS_PER_DAY = 1_800;
export const STT_SECONDS_PER_DEVICE = 300;
export const STT_MAX_S = 30;
export const STT_MAX_BYTES = 1_000_000;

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
