// The first-call check, in text with no voice minutes, against the synced agent: TRIAL_CONTEXT, then TRIAL_M1, with
// prepare_entry answered by TRIAL_SAY. Prints one line per run with why it ended, the counts and the times to the first
// words. The only conversation text it prints is a missed read-back or the words before a tool call.
// Run: pnpm agent:trial [runs]
import { api } from "../lib/agent/api.ts";
import { at, readRemote, stringAt } from "../lib/agent/body.ts";
import { AGENT_NAME, FIRST_MESSAGE } from "../lib/agent/config.ts";
import { MAX_RUNS, parsedRight, runCount, textBeforeTool, TRIAL_CONTEXT, TRIAL_M1, TRIAL_SAY } from "../lib/agent/trial.ts";
import type { TrialRun } from "../lib/agent/trial.ts";
import { normalize } from "../lib/engine/text.ts";

type Event = { type: string; text?: string };
// complete: the reply after the tool result finished. cap: CAP_MS passed. error or closed: the socket failed or shut.
type Ended = "complete" | "cap" | "error" | "closed";
type Run = TrialRun & { finalText: string; before: string; ended: Ended };

const CAP_MS = 20_000;
const CUT = 300;

function fail(why: string): never {
  console.error(why);
  process.exit(1);
}

// The agent's words in the three events that carry them.
function textOf(type: string, event: unknown): string | undefined {
  const text = type === "agent_response" ? at(event, "agent_response_event.agent_response")
    : type === "agent_response_correction" ? at(event, "agent_response_correction_event.corrected_agent_response")
    : type === "agent_chat_response_part" ? at(event, "text_response_part.text") : undefined;
  return typeof text === "string" ? text : undefined;
}

// The words before the first tool call: the whole responses if any came, otherwise the streamed parts.
function wordsBeforeTool(events: Event[]): string {
  const head = events.slice(0, Math.max(0, events.findIndex((event) => event.type === "client_tool_call")));
  const pick = (type: string, glue: string) =>
    head.filter((event) => event.type === type).map((event) => event.text ?? "").join(glue);
  return pick("agent_response", " ") || pick("agent_chat_response_part", "");
}

async function run(agentId: string): Promise<Run> {
  const url = stringAt(await api(`/v1/convai/conversation/get-signed-url?agent_id=${agentId}`), "signed_url");
  const events: Event[] = [];
  const calls: Array<{ name: string; params: unknown }> = [];
  const finals: string[] = [];
  let sentAt = 0;
  let firstTextMs = Number.NaN;
  let answered = false;
  return new Promise((resolve) => {
    const ws = new WebSocket(url);
    let done = false;
    // A cap on the start too, in case the greeting never comes.
    let timer = setTimeout(() => finish("cap"), CAP_MS);
    // The first reason to end is the one the run keeps.
    const finish = (ended: Ended) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      ws.close();
      const finalText = finals.join(" ");
      resolve({ readback: normalize(finalText).endsWith(normalize(TRIAL_SAY)), parsed: parsedRight(calls),
        oneCall: calls.filter((call) => call.name === "prepare_entry").length === 1, textFirst: textBeforeTool(events),
        firstTextMs, finalText, before: wordsBeforeTool(events), ended });
    };
    const send = (message: object) => ws.send(JSON.stringify(message));
    // The clock, the cap and the recorded events start with the worker's message, after any greeting.
    const start = () => {
      clearTimeout(timer);
      sentAt = Date.now();
      send({ type: "user_message", text: TRIAL_M1 });
      timer = setTimeout(() => finish("cap"), CAP_MS);
    };
    ws.onopen = () => send({ type: "conversation_initiation_client_data",
      conversation_config_override: { conversation: { text_only: true } } });
    // Neither handler prints its event, which could carry the signed URL.
    ws.onerror = () => finish("error");
    ws.onclose = () => finish("closed");
    ws.onmessage = (message) => {
      const event: unknown = JSON.parse(String(message.data));
      const type = String(at(event, "type"));
      if (type === "ping") {
        send({ type: "pong", event_id: at(event, "ping_event.event_id") });
        return;
      }
      if (type === "conversation_initiation_metadata") {
        send({ type: "contextual_update", text: TRIAL_CONTEXT });
        if (FIRST_MESSAGE.length === 0) start();
        return;
      }
      if (sentAt === 0) {
        if (type === "agent_response") start();
        return;
      }
      const text = textOf(type, event);
      events.push(text === undefined ? { type } : { type, text });
      if (Number.isNaN(firstTextMs) && text !== undefined && text.trim() !== "") firstTextMs = Date.now() - sentAt;
      if (type === "client_tool_call") {
        const name = String(at(event, "client_tool_call.tool_name"));
        calls.push({ name, params: at(event, "client_tool_call.parameters") });
        send({ type: "client_tool_result", tool_call_id: at(event, "client_tool_call.tool_call_id"),
          result: JSON.stringify(name === "prepare_entry" ? { card_id: "c-trial", say: TRIAL_SAY } : {}), is_error: false });
        answered = true;
      } else if (answered && type === "agent_response" && text !== undefined) {
        finals.push(text);
      } else if (answered && type === "agent_response_correction" && text !== undefined) {
        const index = finals.lastIndexOf(String(at(event, "agent_response_correction_event.original_agent_response")));
        if (index >= 0) finals[index] = text;
      } else if (answered && type === "agent_response_complete") {
        finish("complete");
      }
    };
  });
}

if (!process.env.ELEVENLABS_API_KEY) fail("ELEVENLABS_API_KEY isn't set");
const runs = runCount(process.argv[2]);
if (runs === null) fail(`usage: pnpm agent:trial [runs], with runs from 1 to ${MAX_RUNS}`);

try {
  const { agent } = await readRemote();
  if (agent === null) fail(`no agent is named ${AGENT_NAME}; run pnpm agent:sync`);
  const prompt = at(await api(`/v1/convai/agents/${agent.id}`), "conversation_config.agent.prompt");
  console.log(`model ${String(at(prompt, "llm"))}, reasoning effort ${String(at(prompt, "reasoning_effort") ?? "not set")}`);

  const yes = (value: boolean) => (value ? "yes" : "no");
  const results: Run[] = [];
  for (let i = 1; i <= runs; i += 1) {
    const result = await run(agent.id);
    results.push(result);
    const ms = Number.isNaN(result.firstTextMs) ? "none" : `${result.firstTextMs} ms`;
    console.log(`run ${i}: readback ${yes(result.readback)}, parsed ${yes(result.parsed)}, one call ${yes(result.oneCall)}, `
      + `text first ${yes(result.textFirst)}, first text ${ms}, ended ${result.ended}`);
    if (!result.readback) console.log(`  final text: ${result.finalText.slice(0, CUT)}`);
    if (result.textFirst) console.log(`  before the tool call: ${result.before.slice(0, CUT)}`);
  }

  const count = (key: "readback" | "parsed" | "oneCall" | "textFirst") => `${results.filter((r) => r[key]).length}/${runs}`;
  console.log(`readback ${count("readback")}, parsed ${count("parsed")}, one call ${count("oneCall")}, `
    + `text first ${count("textFirst")}`);
  const times = results.map((r) => r.firstTextMs).filter((ms) => !Number.isNaN(ms)).sort((a, b) => a - b);
  const percentile = (p: number) => (times.length === 0 ? "none" : `${times[Math.ceil(p * times.length) - 1]} ms`);
  console.log(`first text p50 ${percentile(0.5)}, p90 ${percentile(0.9)}`);
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
