import test from "node:test";
import assert from "node:assert/strict";
import { BACKUP_MODELS, LIMITS, MODEL, REASONING_EFFORT } from "./config.ts";
import { agentBody, differences, trueFlags } from "./body.ts";
import { PROMPT } from "./prompt.ts";
import { TOOLS } from "./tools.ts";
import type { ToolName } from "./tools.ts";

// TOOLS holds every ToolName, so the record is whole.
const toolIds = Object.fromEntries(TOOLS.map((tool) => [tool.name, `id_${tool.name}`])) as Record<ToolName, string>;
const body = agentBody({ toolIds });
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
  if (REASONING_EFFORT === null) assert.equal("reasoning_effort" in prompt, false);
  else assert.equal(prompt.reasoning_effort, REASONING_EFFORT);
  assert.equal(prompt.enable_reasoning_summary, false);
  // The model list gives Haiku 5.5 reasoning efforts and no thinking budget.
  assert.equal("thinking_budget" in prompt, false);
});

test("privacy", () => {
  assert.equal(settings.privacy.record_voice, false);
  assert.equal(settings.privacy.retention_days, 0);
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
  assert.doesNotMatch(PROMPT, /proof|certificate|legal|guarantee|you will get|entitled/i);
  for (const word of ["सबूत", "प्रमाण", "सर्टिफिकेट", "कानूनी", "गारंटी", "हकदार", "हक़दार", "मिलेगा", "मिलेंगे"]) {
    assert.ok(!PROMPT.normalize("NFC").includes(word.normalize("NFC")), word);
  }
});

test("differences names each path where the agent differs", () => {
  const want = { a: { b: 1, c: [1, 2] }, d: "x", e: { f: {} } };
  assert.deepEqual(differences(want, { a: { b: 1, c: [1, 2], extra: true }, d: "x", e: { f: { g: 1 } } }), []);
  assert.deepEqual(differences(want, { a: { b: 2, c: [2, 1] }, d: "y" }), ["a.b", "a.c", "d", "e"]);
});
