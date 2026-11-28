// Writes the agent in lib/agent to ElevenLabs: each tool by name, each procedure with content as a draft, then one
// update on the agent's branch that sends the whole agent and publishes the drafts. Run: pnpm agent:sync
import { api } from "../lib/agent/api.ts";
import { agentBody, branchOf, procedureBody, readRemote, stringAt, toolBody } from "../lib/agent/body.ts";
import { MODEL, VOICE_ID } from "../lib/agent/config.ts";
import { PROCEDURES } from "../lib/agent/procedures.ts";
import { TOOLS } from "../lib/agent/tools.ts";
import type { ToolName } from "../lib/agent/tools.ts";

function refuse(why: string): never {
  console.error(why);
  process.exit(1);
}
const send = (path: string, method: "POST" | "PATCH", body: object) =>
  api(path, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

if (!process.env.ELEVENLABS_API_KEY) refuse("ELEVENLABS_API_KEY isn't set");
if (VOICE_ID.length === 0) refuse("VOICE_ID is empty in lib/agent/config.ts; set it from Task 1's findings first");

try {
  // Every read and every refusal comes before the first write.
  const remote = await readRemote();
  const procedures = PROCEDURES.filter((procedure) => procedure.content !== "");
  if (procedures.length === 0 && remote.procedures.size > 0) {
    refuse(`the agent has ${remote.procedures.size} procedures and lib/agent gives none content; nothing was written`);
  }

  const toolIds: Partial<Record<ToolName, string>> = {};
  for (const tool of TOOLS) {
    const id = remote.tools.get(tool.name);
    if (id === undefined) toolIds[tool.name] = stringAt(await send("/v1/convai/tools", "POST", toolBody(tool)), "id");
    else {
      await send(`/v1/convai/tools/${id}`, "PATCH", toolBody(tool));
      toolIds[tool.name] = id;
    }
  }
  // The loop gave an id to every tool in TOOLS, which holds every ToolName.
  const body = agentBody({ toolIds: toolIds as Record<ToolName, string> });

  const agentId = remote.agentId ?? stringAt(await send("/v1/convai/agents/create", "POST", body), "agent_id");
  const branch = remote.branch ?? (await branchOf(agentId));
  const base = `/v1/convai/agents/${agentId}/branches/${branch}/procedures`;
  for (const procedure of procedures) {
    const id = remote.procedures.get(procedure.name);
    if (id === undefined) await send(base, "POST", procedureBody(procedure));
    else await send(`${base}/${id}/draft`, "PATCH", procedureBody(procedure));
  }
  // One update on the branch sends the agent and publishes every procedure draft on it.
  await send(`/v1/convai/agents/${agentId}?branch_id=${encodeURIComponent(branch)}`, "PATCH",
    { ...body, version_description: "pnpm agent:sync" });

  console.log(`agent ${agentId}`);
  console.log(`synced ${TOOLS.length} tools, ${procedures.length} procedures and the agent on ${MODEL}`);
} catch (err) {
  refuse(err instanceof Error ? err.message : String(err));
}
