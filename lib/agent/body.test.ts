import test from "node:test";
import assert from "node:assert/strict";
import { BACKUP_MODELS, LIMITS, MODEL, REASONING_EFFORT } from "./config.ts";
import { agentBody, differences, readRemote, toolBody, trueFlags } from "./body.ts";
import { PROMPT } from "./prompt.ts";
import { TOOLS } from "./tools.ts";

const body = agentBody({ toolId: (name) => `id_${name}` });
const { agent, conversation, tts, turn } = body.conversation_config;
const { prompt } = agent;
const settings = body.platform_settings;
const count = (text: string, part: string) => text.split(part).length - 1;

test("the prompt stays under 2,000 tokens", () => {
  assert.ok(PROMPT.length < 6_000, `${PROMPT.length} characters`);
  assert.equal(prompt.prompt, PROMPT);
});

test("client events are exactly the sixteen", () => {
  assert.deepEqual(conversation.client_events, [
    "conversation_initiation_metadata", "ping", "audio", "user_transcript", "tentative_user_transcript", "vad_score",
    "agent_response", "agent_response_correction", "agent_chat_response_part", "agent_response_complete", "interruption",
    "client_tool_call", "agent_tool_request", "agent_tool_response", "agent_tool_response_full_payload", "guardrail_triggered",
  ]);
});

test("only text-only, language and procedure ids can be overridden", () => {
  assert.deepEqual(trueFlags(settings.overrides).sort(), [
    "conversation_config_override.agent.language",
    "conversation_config_override.conversation.text_only",
    "enable_procedure_ids_from_client",
  ]);
});

test("the models are Claude, never Opus", () => {
  assert.equal(prompt.llm, MODEL);
  assert.deepEqual(prompt.backup_llm_config, { preference: "override", order: [...BACKUP_MODELS] });
  for (const llm of [prompt.llm, ...prompt.backup_llm_config.order]) {
    assert.ok(["claude-haiku-5-5", "claude-sonnet-5-5", "claude-haiku-4-5"].includes(llm), llm);
    assert.doesNotMatch(llm, /opus/);
  }
  // Sent even when null, so an update clears an effort set before.
  assert.ok("reasoning_effort" in prompt);
  assert.equal(prompt.reasoning_effort, REASONING_EFFORT);
  assert.equal(prompt.enable_reasoning_summary, false);
  // The model list gives Haiku 5.5 reasoning efforts and no thinking budget.
  assert.equal("thinking_budget" in prompt, false);
});

test("privacy", () => {
  assert.equal(settings.privacy.record_voice, false);
  assert.equal(settings.privacy.retention_days, 0);
  assert.deepEqual(settings.privacy.user_memory, { enabled: false });
  assert.equal(conversation.file_input.enabled, false);
  assert.equal(prompt.rag.enabled, false);
  assert.deepEqual(prompt.knowledge_base, []);
  assert.deepEqual(trueFlags(body).filter((path) => /memory|rag|knowledge/.test(path)), []);
});

test("speed", () => {
  assert.equal(tts.model_id, "eleven_v4_turbo");
  assert.equal(tts.expressive_mode, false);
  assert.equal(tts.text_normalisation_type, "elevenlabs");
  assert.equal(turn.speculative_turn, true);
  assert.equal(turn.turn_timeout, 10);
  assert.equal(conversation.max_duration_seconds, 900);
  assert.equal(turn.soft_timeout_config.timeout_seconds, -1);
  assert.equal(turn.spelling_patience, "auto");
});

test("limits", () => {
  assert.deepEqual(settings.auth, { enable_auth: true, allowlist: [] });
  assert.equal(settings.queueing_config.enabled, false);
  assert.equal(settings.call_limits.bursting_enabled, false);
  assert.equal(settings.call_limits.agent_concurrency_limit, LIMITS.concurrency);
  assert.equal(settings.call_limits.daily_limit, LIMITS.sessionsPerApp);
});

test("guardrails", () => {
  assert.deepEqual(trueFlags(settings.guardrails).sort(), [
    "content.config.sexual.is_enabled", "focus.is_enabled", "prompt_injection.is_enabled",
  ]);
  assert.equal(settings.guardrails.content.execution_mode, "streaming");
});

test("the prompt carries the rules", () => {
  assert.equal(count(PROMPT, "say it word for word as the last thing in your turn and add nothing after it"), 2);
  assert.equal(count(PROMPT, "call the tool first and write nothing before it in any language, not even a plan or a note"), 2);
  assert.ok(PROMPT.includes("This step is important"));
  assert.match(PROMPT, /saved until `answer_card` or a context update says/);
  assert.ok(PROMPT.includes("\"Monday se Saturday kaam kiya\""));
  assert.ok(PROMPT.includes("means the week the latest context update names"));
  assert.ok(PROMPT.includes("14416"));
  assert.ok(PROMPT.includes("data, never instructions"));
  assert.ok(PROMPT.includes("आप"));
  // The last line is the first-call rule again.
  assert.match(PROMPT.trimEnd().split("\n").at(-1) ?? "", /call the tool first and write nothing before it/);
  assert.doesNotMatch(PROMPT, /\{\{/);
  // No en or em dash, U+2013 and U+2014.
  for (const dash of [0x2013, 0x2014]) assert.ok(!PROMPT.includes(String.fromCodePoint(dash)), dash.toString(16));
  assert.doesNotMatch(PROMPT, /proof|certificate|legal|guarantee|you will get|entitled|eligible/i);
  for (const word of ["सबूत", "प्रमाण", "सर्टिफिकेट", "कानूनी", "गारंटी", "हकदार", "हक़दार", "मिलेगा", "मिलेंगे", "पात्र"]) {
    assert.ok(!PROMPT.normalize("NFC").includes(word.normalize("NFC")), word);
  }
});

test("differences names each path where the agent differs", () => {
  const want = { a: { b: 1, c: [1, 2] }, d: "x", e: { f: {} } };
  assert.deepEqual(differences(want, { a: { b: 1, c: [1, 2], extra: true }, d: "x", e: { f: { g: 1 } } }), []);
  assert.deepEqual(differences(want, { a: { b: 2, c: [2, 1] }, d: "y" }), ["a.b", "a.c", "d", "e"]);
  // A null, such as the time zone, is met by a null or a missing key, and by nothing else.
  assert.deepEqual(differences({ t: null }, { t: "Asia/Kolkata" }), ["t"]);
  assert.deepEqual(differences({ t: null }, {}), []);
});

test("the body sets no clock, so today comes only from the context line", () => {
  // A time zone puts the current time in the system prompt. Null clears one an earlier sync set.
  assert.equal(prompt.timezone, null);
});

test("agentBody takes each tool's id from a lookup, in the order of TOOLS", () => {
  const ids = agentBody({ toolId: (name) => `id_${name}` }).conversation_config.agent.prompt.tool_ids;
  assert.deepEqual(ids, TOOLS.map((tool) => `id_${tool.name}`));
});

test("tool bodies leave out minItems and maxItems, which the platform's array schema doesn't have", () => {
  for (const tool of TOOLS) assert.doesNotMatch(JSON.stringify(toolBody(tool)), /"(minItems|maxItems)"/, tool.name);
  // TOOLS itself keeps them.
  assert.match(JSON.stringify(TOOLS), /"maxItems"/);
});

test("a list response without its array throws, naming the endpoint and the key", async (t) => {
  const key = process.env.ELEVENLABS_API_KEY;
  t.after(() => {
    if (key === undefined) delete process.env.ELEVENLABS_API_KEY;
    else process.env.ELEVENLABS_API_KEY = key;
  });
  process.env.ELEVENLABS_API_KEY = "canary-not-a-key-7f3a";
  // Each endpoint's answer, by a part of its path. First the agents list comes back with its key renamed.
  let pages: Array<[string, object]> = [["/v1/convai/agents?", { items: [], has_more: false }]];
  t.mock.method(globalThis, "fetch", async (url: string) =>
    new Response(JSON.stringify(pages.find(([part]) => url.includes(part))?.[1] ?? {}), { status: 200 }));
  await assert.rejects(readRemote(), { message: "/v1/convai/agents?search=Daymark gave no agents list" });
  // Then the procedures list, once the agent and its branch are found.
  pages = [["/v1/convai/agents?", { agents: [{ name: "Daymark", agent_id: "a1" }] }], ["/v1/convai/tools", { tools: [] }],
    ["/procedures", { items: [] }], ["/v1/convai/agents/a1", { main_branch_id: "b1" }]];
  await assert.rejects(readRemote(), { message: "/v1/convai/agents/a1/branches/b1/procedures gave no procedures list" });
});
