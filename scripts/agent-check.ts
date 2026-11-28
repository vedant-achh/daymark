// Reads Daymark's agent, tools and procedures back from ElevenLabs and lists each path that differs from what
// `pnpm agent:sync` would send, changes made in the dashboard included. Exits 1 on any difference. Run: pnpm agent:check
import { api } from "../lib/agent/api.ts";
import { agentBody, at, differences, procedureBody, readRemote, toolBody, trueFlags } from "../lib/agent/body.ts";
import { AGENT_NAME, BACKUP_MODELS, MODEL, REASONING_EFFORT } from "../lib/agent/config.ts";
import { PROCEDURES } from "../lib/agent/procedures.ts";
import { TOOLS } from "../lib/agent/tools.ts";
import type { ToolName } from "../lib/agent/tools.ts";

function fail(why: string): never {
  console.error(why);
  process.exit(1);
}
// Two lists that must hold the same items, in any order.
const same = (path: string, want: string[], got: string[]) =>
  [...want].sort().join("\n") === [...got].sort().join("\n") ? [] : [path];
const setKeys = (value: unknown) => (typeof value === "object" && value !== null ? Object.entries(value) : [])
  .filter(([, inner]) => inner !== null && inner !== undefined).map(([key]) => key);

if (!process.env.ELEVENLABS_API_KEY) fail("ELEVENLABS_API_KEY isn't set");

try {
  const remote = await readRemote();
  const { agentId, branch } = remote;
  if (agentId === null || branch === null) fail(`no agent is named ${AGENT_NAME}; run pnpm agent:sync`);
  const paths: string[] = [];

  for (const tool of TOOLS) {
    const id = remote.tools.get(tool.name);
    if (id === undefined) paths.push(`tools.${tool.name}`);
    else paths.push(...differences(toolBody(tool), await api(`/v1/convai/tools/${id}`), `tools.${tool.name}`));
  }

  const declared = PROCEDURES.filter((procedure) => procedure.content !== "");
  for (const name of remote.procedures.keys()) {
    if (!declared.some((procedure) => procedure.name === name)) paths.push(`procedures.${name}`);
  }
  for (const procedure of declared) {
    const id = remote.procedures.get(procedure.name);
    // One at a time, since the list leaves the content out.
    if (id === undefined) paths.push(`procedures.${procedure.name}`);
    else paths.push(...differences(procedureBody(procedure),
      await api(`/v1/convai/agents/${agentId}/branches/${branch}/procedures/${id}`), `procedures.${procedure.name}`));
  }

  // TOOLS holds every ToolName, so the record is whole. A missing tool has an empty id, which tool_ids then shows.
  const toolIds = Object.fromEntries(TOOLS.map((tool) => [tool.name, remote.tools.get(tool.name) ?? ""])) as Record<ToolName, string>;
  const want = agentBody({ toolIds });
  const got = await api(`/v1/convai/agents/${agentId}`);
  // The order of the agent's tools doesn't matter.
  want.conversation_config.agent.prompt.tool_ids.sort();
  const gotIds = at(got, "conversation_config.agent.prompt.tool_ids");
  if (Array.isArray(gotIds)) gotIds.sort();
  paths.push(...differences(want, got));
  // The comparison above reads only the keys sync sends, so these catch a flag, guardrail or tool turned on elsewhere.
  const prompt = "conversation_config.agent.prompt";
  paths.push(...same("platform_settings.overrides", trueFlags(want.platform_settings.overrides),
    trueFlags(at(got, "platform_settings.overrides"))));
  paths.push(...same("platform_settings.guardrails", trueFlags(want.platform_settings.guardrails),
    trueFlags(at(got, "platform_settings.guardrails"))));
  paths.push(...same(`${prompt}.built_in_tools`, setKeys(want.conversation_config.agent.prompt.built_in_tools),
    setKeys(at(got, `${prompt}.built_in_tools`))));
  paths.push(...trueFlags(got).filter((path) => /memory|(^|\.)rag\./.test(path)));

  const llms = at(await api("/v1/convai/llm/list"), "llms");
  const listed: unknown[] = Array.isArray(llms) ? llms : [];
  for (const llm of [MODEL, ...BACKUP_MODELS]) {
    if (!listed.some((model) => at(model, "llm") === llm)) paths.push(`llm_list.${llm}`);
  }
  const efforts = at(listed.find((model) => at(model, "llm") === MODEL), "available_reasoning_efforts");
  if (REASONING_EFFORT !== null && !(Array.isArray(efforts) && efforts.includes(REASONING_EFFORT))) {
    paths.push(`llm_list.${MODEL}.available_reasoning_efforts`);
  }

  if (paths.length > 0) {
    console.log(paths.join("\n"));
    process.exit(1);
  }
  console.log("no differences");
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
