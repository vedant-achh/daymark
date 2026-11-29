import { LANGUAGES } from "../engine/languages.ts";
import { canonical } from "../engine/text.ts";
import { isPlainObject } from "../engine/validate.ts";
import { api } from "./api.ts";
import { AGENT_NAME, BACKUP_MODELS, CASCADE_TIMEOUT_S, FIRST_MESSAGE, LIMITS, MAX_DURATION_S, MODEL, REASONING_EFFORT,
  VOICE_ID } from "./config.ts";
import type { ProcedureDecl } from "./procedures.ts";
import { PROMPT } from "./prompt.ts";
import { TOOLS } from "./tools.ts";
import type { ToolDecl, ToolName } from "./tools.ts";

// What Daymark's agent is on ElevenLabs: the bodies sync sends, how check compares them with what comes back, and how
// both find the agent, its procedures and its tools by name. Field paths follow the create-agent, update-agent, tools
// and procedures references (elevenlabs.io/docs/eleven-agents/api-reference).

// The events the browser hears, the list Task 1's spike ran with.
const CLIENT_EVENTS = ["conversation_initiation_metadata", "ping", "audio", "user_transcript", "tentative_user_transcript",
  "vad_score", "agent_response", "agent_response_correction", "agent_chat_response_part", "agent_response_complete",
  "interruption", "client_tool_call", "agent_tool_request", "agent_tool_response", "agent_tool_response_full_payload",
  "guardrail_triggered"];

// Work and pay words and rupee amounts in Hindi number words, which Scribe tends to split or misspell.
const ASR_KEYWORDS = ["दिहाड़ी", "मज़दूरी", "एडवांस", "पेशगी", "हिसाब", "बाकी", "ठेकेदार", "मालिक", "आधा दिन", "पूरा दिन",
  "रोज़", "कटौती", "ओवरटाइम", "डेढ़ सौ", "दो सौ", "ढाई सौ", "तीन सौ", "चार सौ", "पाँच सौ", "छह सौ", "सात सौ", "आठ सौ",
  "नौ सौ", "हज़ार", "डेढ़ हज़ार", "ढाई हज़ार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार", "रविवार",
  "कल", "परसों", "Daymark", "hisaab", "advance", "dihadi"] as const;

// A built-in tool. It has no description, so ElevenLabs uses the tool's own.
const system = (name: "language_detection" | "end_call", params: object = {}) =>
  ({ type: "system", name, params: { system_tool_type: name, ...params } });

const build = (toolId: (name: ToolName) => string) => ({
  name: AGENT_NAME,
  conversation_config: {
    // Boost words for recognition (asr.keywords, create-agent reference). A per-worker employer list would go in the
    // session's `overrides.asr.keywords` (up to 50); that needs the platform's override flag, which no doc read here names.
    asr: { provider: "scribe_v3_live", keywords: [...ASR_KEYWORDS] },
    // At 10 seconds of quiet the agent asks once whether the worker is still there (§7.4). "patient" waits longer
    // before it takes a turn, so a pause in "सात सौ... नहीं आठ सौ" isn't cut off.
    turn: { turn_timeout: 10, turn_eagerness: "patient", speculative_turn: true, spelling_patience: "auto",
      soft_timeout_config: { timeout_seconds: -1 } },
    tts: { model_id: "eleven_v4_turbo", voice_id: VOICE_ID, expressive_mode: false, text_normalisation_type: "elevenlabs" },
    conversation: { text_only: false, max_duration_seconds: MAX_DURATION_S, client_events: [...CLIENT_EVENTS],
      file_input: { enabled: false } },
    // Every language with a voice, so language_detection and the client's language override have somewhere to go.
    language_presets: Object.fromEntries(LANGUAGES.filter((l) => l.voice === "agent" && l.code !== "hi")
      .map((l) => [l.code, { overrides: {} }])),
    agent: {
      first_message: FIRST_MESSAGE,
      language: "hi",
      prompt: {
        prompt: PROMPT,
        llm: MODEL,
        // Sent even when null, so an update clears an effort set before. The model list gives Haiku 5.5 reasoning
        // efforts and no thinking budget, so no budget is sent.
        reasoning_effort: REASONING_EFFORT,
        enable_reasoning_summary: false,
        backup_llm_config: { preference: "override", order: [...BACKUP_MODELS] },
        cascade_timeout_seconds: CASCADE_TIMEOUT_S,
        // No time zone, so the prompt carries no clock and today's date comes only in the context line (§7.5). Null
        // clears one an earlier sync set.
        timezone: null,
        tool_ids: TOOLS.map((tool) => toolId(tool.name)),
        built_in_tools: { language_detection: system("language_detection", { only_at_conversation_start: false }),
          end_call: system("end_call") },
        knowledge_base: [],
        rag: { enabled: false },
      },
    },
  },
  platform_settings: {
    auth: { enable_auth: true, allowlist: [] },
    overrides: {
      conversation_config_override: { conversation: { text_only: true }, agent: { language: true } },
      enable_procedure_ids_from_client: true,
    },
    // ElevenLabs memory stays off (§7.5), sent rather than left to the default.
    privacy: { record_voice: false, retention_days: 0, user_memory: { enabled: false } },
    call_limits: { agent_concurrency_limit: LIMITS.concurrency, daily_limit: LIMITS.sessionsPerApp, bursting_enabled: false },
    queueing_config: { enabled: false },
    // Only sexual content is blocked: a worker telling of an injury, a threat or their own distress needs a help number,
    // and a blocked reply would end the call (§7.4).
    guardrails: {
      version: "1",
      focus: { is_enabled: true },
      prompt_injection: { is_enabled: true },
      content: { execution_mode: "streaming", config: { sexual: { is_enabled: true } }, trigger_action: { type: "end_call" } },
    },
  },
});

// The whole agent as the create and update endpoints take it. Procedures aren't in it: they live on the agent's branch,
// and an update with no `procedures` map publishes their drafts. The map's values need a version id, which a draft
// doesn't have until it's published. `toolId` gives each tool's id on ElevenLabs.
export type AgentBody = ReturnType<typeof build>;
export function agentBody(opts: { toolId: (name: ToolName) => string }): AgentBody {
  return build(opts.toolId);
}

// A client tool as the tools endpoints take it. The browser answers it, and the agent says nothing before calling it.
// The platform's array schema has no minItems or maxItems, so both are left out; the description and the code that
// reads the items still hold the limit.
export function toolBody(tool: ToolDecl): object {
  const parameters: unknown = JSON.parse(JSON.stringify(tool.parameters,
    (key, value: unknown) => (key === "minItems" || key === "maxItems" ? undefined : value)));
  return { tool_config: { type: "client", name: tool.name, description: tool.description, parameters,
    expects_response: true, response_timeout_secs: tool.timeoutS, pre_tool_speech: "off", interruption_mode: "allow" } };
}

// A procedure as the procedure endpoints take it, for a create or a draft.
export function procedureBody(procedure: ProcedureDecl): object {
  return { name: procedure.name, type: "free_form", trigger: procedure.trigger, content: procedure.content };
}

const join = (path: string, key: string) => (path === "" ? key : `${path}.${key}`);

// The dotted path of every `true` in a value, so a flag that's on shows wherever it sits.
export function trueFlags(value: unknown, path = ""): string[] {
  if (value === true) return [path];
  if (!isPlainObject(value)) return [];
  return Object.entries(value).flatMap(([key, inner]) => trueFlags(inner, join(path, key)));
}

// The paths where `got` differs from `want`, over the keys `want` has. An array or a plain value must match whole.
export function differences(want: unknown, got: unknown, path = ""): string[] {
  if (!isPlainObject(want)) return canonical(want) === canonical(got) ? [] : [path];
  if (!isPlainObject(got)) return [path];
  return Object.entries(want).flatMap(([key, inner]) => differences(inner, got[key], join(path, key)));
}

// The value at a dotted path, or undefined.
export function at(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((inner, key) => (isPlainObject(inner) ? inner[key] : undefined), value);
}

// The string at a dotted path. A missing one throws with the path alone, never the value around it.
export function stringAt(value: unknown, path: string): string {
  const found = at(value, path);
  if (typeof found !== "string") throw new Error(`no string at ${path}`);
  return found;
}

// The array at `key` in a list endpoint's answer. An answer without one throws, naming the endpoint and the key, so a
// renamed key can't pass for an empty list.
function listAt(page: unknown, key: string, path: string): unknown[] {
  const list = at(page, key);
  if (!Array.isArray(list)) throw new Error(`${path} gave no ${key} list`);
  return list;
}

// Every page of a list endpoint.
async function listAll(path: string, key: string): Promise<unknown[]> {
  const items: unknown[] = [];
  let cursor = "";
  do {
    const page = await api(`${path}${path.includes("?") ? "&" : "?"}page_size=100`
      + (cursor === "" ? "" : `&cursor=${encodeURIComponent(cursor)}`));
    items.push(...listAt(page, key, path));
    const next = at(page, "next_cursor");
    cursor = at(page, "has_more") === true && typeof next === "string" ? next : "";
  } while (cursor !== "");
  return items;
}

// Name to id. A name two items share is refused, since nothing could tell which one is Daymark's.
function byName(items: unknown[], name: string, id: string, what: string): Map<string, string> {
  const ids = new Map<string, string>();
  for (const item of items) {
    const key = stringAt(item, name);
    if (ids.has(key)) throw new Error(`two ${what} are named ${key}; delete one in the dashboard`);
    ids.set(key, stringAt(item, id));
  }
  return ids;
}

// The agent's main branch, where its procedures live.
export async function branchOf(agentId: string): Promise<string> {
  const agent = await api(`/v1/convai/agents/${agentId}`);
  return typeof at(agent, "main_branch_id") === "string" ? stringAt(agent, "main_branch_id") : stringAt(agent, "branch_id");
}

export type Remote = { agent: null | { id: string; branch: string; procedures: Map<string, string> };
  tools: Map<string, string> };

// Daymark's agent with its branch and the procedures on that branch, and the workspace's tools with the declared
// names, each by name. Reads only.
export async function readRemote(): Promise<Remote> {
  const agents = byName((await listAll(`/v1/convai/agents?search=${encodeURIComponent(AGENT_NAME)}`, "agents"))
    .filter((agent) => at(agent, "name") === AGENT_NAME), "name", "agent_id", "agents");
  const declared = new Set<string>(TOOLS.map((tool) => tool.name));
  const tools = byName((await listAll("/v1/convai/tools", "tools"))
    .filter((tool) => declared.has(String(at(tool, "tool_config.name")))), "tool_config.name", "id", "tools");
  const id = agents.get(AGENT_NAME);
  if (id === undefined) return { agent: null, tools };
  const branch = await branchOf(id);
  const path = `/v1/convai/agents/${id}/branches/${branch}/procedures`;
  const procedures = byName(listAt(await api(path), "procedures", path), "name", "procedure_id", "procedures");
  return { agent: { id, branch, procedures }, tools };
}
