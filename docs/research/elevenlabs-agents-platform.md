# ElevenLabs Agents platform: the reference for Phase 2

Researched on 28 Nov 2026 for Phase 2: the agent, its sessions and its context. It brings `elevenlabs-agent-states.md` (27 Nov), `round2-provider-checks.md` (27 Nov) and `languages-and-voice-providers.md` (26 Nov) up to date wherever the docs have changed, and checks the ElevenLabs claims in `voice-layer.md` and `tech-building-blocks.md`. Each change is listed in [Differences from the existing research](#13-differences-from-the-existing-research).

## Method

- Every documentation page was fetched on **28 Nov 2026** as raw markdown (the page URL plus `.md`). The links point at the pages themselves. Unless a line says otherwise, "fetched 28 Nov 2026" applies to every link in this file.
- Package facts come from the npm registry JSON, the `elevenlabs/packages` releases and React README on GitHub, and the published source of `@elevenlabs/types@0.31.0` and three files of `@elevenlabs/client@1.38.0` on unpkg (the npm packages' own files). All were fetched on 28 Nov 2026. A claim that rests on SDK source rather than docs says so.
- ui.elevenlabs.io answered scripted requests with HTTP 429. The component facts therefore come from the `elevenlabs/ui` GitHub repository at commit `1909af6`, the latest commit on 28 Nov 2026 (dated 16 Nov 2026), files `apps/www/public/r/<name>.json`.
- Plan prices come from elevenlabs.io/pricing/agents. That is a marketing page, outside the source classes the brief names (docs, SDK READMEs and changelogs, ui.elevenlabs.io), and it is marked wherever it is cited.
- No live API calls were made. Anything only an account can show is left to `pnpm agent:check` and the spike: the live model list, service tiers, reasoning efforts, and whether Odia starts.
- **[Inference]** marks a conclusion drawn from documented facts. **Unconfirmed** marks something the docs don't state.

## The short version

1. Most of Phase 2 is documented: one agent, client tools set to wait for a response, free-form procedures, and `@elevenlabs/react` 1.24.0 with credentials minted by the server (a token for voice, a signed URL for chat).
2. The docs treat client tools as untrusted: "for anything whose result must be trusted, use webhook tools instead" ([client-tools]). Daymark still holds, because its server, not a tool result, decides what gets saved. The plan should say so.
3. Agent tests can check tool arguments: exact, regex or LLM, per parameter path ([testing]). The golden set can run as ElevenLabs tests. The old simulate endpoint was due to be removed on 31 Oct 2026 ([simulate]).
4. Two defaults can rewrite the agent's text and break the word-for-word `say` rule. `text_normalisation_type` defaults to `system_prompt`, which makes the LLM spell numbers out ([prompting]). v4 Turbo switches on expressive mode, which lets the LLM add tags like `[laughs]` ([expressive]).
5. The default backup LLM cascade includes Gemini and GPT models ([cascade]). To keep Claude as the only model, set `backup_llm_config` to `override` with a Claude-only order.
6. ZRM and history redaction are Enterprise features, and ZRM's model list leaves out Opus 5.5 ([zrm-ent], [hipaa], [privacy]). For the demo, the settings that matter are `record_voice: false` and a short `retention_days`. The AI disclosure must appear before any interaction ([disclosure]).
7. The docs describe no per-user memory feature. `userId` only groups conversations on the Users page ([users]).
8. ElevenLabs UI's `transcript-viewer` needs an audio file and character alignment, which a live WebRTC session doesn't provide. `bar-visualizer` reads a `MediaStream`, not the SDK's levels. Both need adapting ([ui-registry]).
9. Odia is still missing from the SDK's language type in `@elevenlabs/types` 0.31.0, though the API field is a plain string and v4 Turbo speaks Odia ([types-src], [create], [models]).
10. The Free plan gives 15 call minutes and 4 concurrent voice calls. Whether it includes chat is unclear: the pricing page lists "Text messages" as something Starter adds, yet its rate table prices a text message at $0.010 under Free / Pay as you go as well ([pricing], marketing page).

## 1. Agent configuration

### 1.1 System prompt and first message

- The prompting guide recommends markdown sections (`# Personality`, `# Goal`, `# Guardrails`, `# Tone`, `# Tools`). "Models are tuned to pay extra attention to certain headings (especially `# Guardrails`)". It suggests ending critical lines with "This step is important" and repeating the one or two most important instructions ([prompting]).
- "prompts over 2000 tokens increase latency and cost" ([prompting]). The maximum system prompt size is 2MB ([llm]).
- `agent.first_message`: "If empty, the agent waits". `turn.initial_wait_time` sets how long the agent waits for the user when the first message is empty. `agent.disable_first_message_interruptions` also exists ([create]).
- First messages per language go in `conversation_config.language_presets.<code>`, either `overrides.agent.first_message` or `first_message_translation` ([language], [create]).
- `prompt.timezone`: "the platform adds the current date and time outside the cached prompt prefix … Without a timezone, the agent doesn't receive the current date and time" ([dynvars]).

### 1.2 The LLM: Claude inside ElevenLabs

- The Models page lists these Anthropic models: Claude Opus 5.5, Opus 5, Opus 4.8, Opus 4.7, Opus 4.6, Sonnet 5.5, Sonnet 5, Sonnet 4.6, Sonnet 4.5 and Haiku 4.5 ([llm]).
- `claude-haiku-5-5` appears in the enum of `GET /v1/convai/llm/list` but not in the Models table ([llm-list]). Unconfirmed that it can be selected.
- The docs give **no latency figures for any LLM**. The guidance is "For live voice conversations, choose a low-latency model and measure response time with your prompts and tools", and for reasoning, "Start with a lower budget or effort for live voice agents" ([llm]).
- The prompting guide puts Claude Sonnet 5.5 under "complex reasoning", "with higher latency and cost". Its ultra-low-latency picks are DeepSeek Flash 4.1 and Gemini 3.5 Flash-Lite ([prompting]). The client tools page recommends "high intelligence models like GPT 6 or Claude Sonnet 5.5" ([client-tools]).
- `prompt.reasoning_effort` runs from `none` to `max`. An overridden effort must be one the model supports. Otherwise "the conversation does not start and the connection closes with an error naming the unsupported level" ([overrides], [create]). Other prompt fields: `thinking_budget`, `enable_reasoning_summary` (off by default, "Not ZRM compatible") and `temperature` (default 0) ([create], [llm]).
- `prompt.service_tier` is `standard` (the default) or `fast`, "trading a per-token price premium for higher token throughput. Only available for some models" ([create]). `GET /v1/convai/llm/list` returns `available_service_tiers` for each model ([llm-list]). The changelogs name Gemini models and `gpt-6.1-terra` as fast-tier models and name no Claude model ([cl-1026], [cl-1117], [cl-1102]).
- Backup cascade: when the primary model fails ("API errors, timeouts, or empty responses"), the default sequence is Gemini 3.5 Flash, GPT-4o, Gemini 3.5 Flash-Lite, then Claude Sonnet 4.6. `cascade_timeout_seconds` (2 to 15, default 4) is how long the system waits on one model before moving to the next. `backup_llm_config` is `default`, `override` (your own order) or `disabled` ("strongly discouraged for production") ([cascade], [create]).
- [Inference] Under the default cascade, a Claude turn that fails or times out can be answered by Gemini or GPT. No extra key is involved, but the agent stops being Claude-only. Set `override` with Claude models only.
- Pricing is pass-through at the provider's rate, except that "Select Gemini and Claude models are aligned with Vertex AI regional (non-global) pricing … a 10% increase on input, output, and cache tokens" ([llm]).
- The model list is "filtered based on the data residency of the deployment and any compliance requirements" of the workspace ([llm-list]), so `agent:check` should read it from the account rather than assume.

### 1.3 Languages, speech recognition, speech and voices

**Speech (TTS)**

- The API default for `tts.model_id` is `eleven_v4_turbo`. The allowed values are `eleven_turbo_v2`, `eleven_turbo_v2_5`, `eleven_flash_v2`, `eleven_flash_v2_5`, `eleven_multilingual_v2`, `eleven_v3_conversational`, `eleven_v4` and `eleven_v4_turbo` ([create]). The help centre agrees: "New agents use Eleven v4 Turbo by default" ([help-langs]). The language page still says new agents use the "Flash v2 model for fast, English-only responses" ([language]). Set `model_id` explicitly.
- The v4 family covers 90+ languages. The Indian ones listed are Assamese (`as`), Bengali (`bn`), Gujarati (`gu`), Hindi (`hi`), Kannada (`kn`), Malayalam (`ml`), Marathi (`mr`), Nepali (`ne`), Odia (`or`), Punjabi (`pa`), Sindhi (`sd`), Tamil (`ta`), Telugu (`te`) and Urdu (`ur`) ([models]).
- Flash v2.5 covers 32 languages: the 29 of Multilingual v2, which include Hindi and Tamil, plus `hu`, `no` and `vi`. Flash v2 is English only, and v3 Conversational covers 70+ languages ([models]).
- For Agents Platform the models page says: "Use `eleven_v4_turbo`, `eleven_flash_v2_5`, `eleven_flash_v2` or `eleven_multilingual_v2` … Use `eleven_v4_turbo` for the most expressive delivery" ([models]).
- Expressive mode "is enabled automatically when you select Eleven v4 Turbo". With it, "The LLM can output tags like `[laughs]`, `[whispers]`, or `[sighs]`". Setting `expressive_mode: false` turns it off ([expressive]). The client SDK has a `stripAudioTags` helper, which only the changelog mentions ([cl-1123]).
- `tts.text_normalisation_type` defaults to `system_prompt`, which "Adds instructions to the system prompt telling the LLM to write out numbers and symbols as words". Its transcripts "contain everything written out in words". The other value, `elevenlabs`, normalises after generation: the "System prompt is not modified", "Transcripts retain natural formatting with symbols and numbers", and it "Adds minor latency" ([prompting], [create]).
- `agent.hinglish_mode` "mixes English words and phrases into responses in Hindi, Malayalam, Telugu, or Kannada" ([create]).
- Voices per language are set through `language_presets` overrides or `tts.supported_voices` (fields `label`, `voice_id`, `language`, `model_family`) ([create], [language]). The docs point to the Voice Library's language top picks ([language]). "Voices with live moderation enabled cannot be used in ElevenAgents", and speed runs from 0.7x to 1.2x ([voice]).

**Speech recognition (ASR)**

- `asr.provider` defaults to `scribe_v3_live`. The allowed values are `elevenlabs`, `scribe_realtime`, `scribe_v2_turbo`, `scribe_v3_live` and `scribe_v3_live_medical`, and there is an `asr.keywords` list ([create]). As an override, "Up to 50 keywords are supported per conversation" ([overrides]).
- Scribe v3 Live has "Support for 90+ languages, with automatic language detection". Its turn prediction, multilingual mode and 10,000-term keyterm library belong to the speech-to-text API, and "The official SDKs don't support turn prediction, multilingual mode or the keyterm library yet" ([models]).
- [Inference] The agent ASR config has no number-format option. The speech-to-text API has one (digits or words) ([stt]), but agents expose only `keywords` ([create]). How Scribe writes amounts inside an agent stays a spike item.
- The published accuracy tiers are for Scribe v2 (word error rate): Kannada and Malayalam are Excellent (5% or less). Bengali, Gujarati, Hindi, Marathi, Nepali, Odia, Tamil and Telugu are High Accuracy (over 5%, up to 10%). Assamese and Punjabi are Good (over 10%, up to 20%), and Urdu is Moderate (over 25%, up to 50%) ([stt]). Scribe v3 has "27% fewer word errors than Scribe v2" on FLEURS, and Scribe v3 Live a "44% lower semantic WER than Scribe v2 Realtime" ([models]).

**Language detection and switching**

- The `language_detection` system tool lets the agent "switch its output language to any the agent supports". It is off unless added. It takes `reason` and `language`, and `only_at_conversation_start` (first two turns only) is off by default. The page recommends "enabling all languages for an agent and enabling the language detection system tool". The config path is `conversation_config.agent.prompt.built_in_tools.language_detection` ([lang-detect]).
- The language page says "Language selection is fixed for the duration of the call - users cannot switch languages mid-conversation" ([language]). The two pages contradict each other.
- From the SDK, the start language is set by overriding `agent.language`. In `@elevenlabs/types` 0.31.0 the type `ConversationConfigOverrideAgentLanguage` lists 72 codes. The Indian ones present are `hi`, `ta`, `te`, `kn`, `ml`, `mr`, `bn`, `gu`, `pa`, `as`, `ur` and `ne`. **`or` is absent** ([types-src]). The API's `language` field is a plain string ([create]). [Inference] Odia can be passed with a type cast. Whether the server accepts it is a spike item.

### 1.4 Turn-taking

| Setting | Default | Values | Source |
|---|---|---|---|
| `turn.turn_timeout` | 7 s | 1 to 30 s; "Maximum wait time for the user's reply before re-engaging the user" | [create], [flow] |
| `turn.initial_wait_time` | unset (uses `turn_timeout`) | seconds | [create] |
| `turn.silence_end_call_timeout` | -1 (off) | seconds | [create] |
| `turn.turn_eagerness` | `normal` | `patient`, `normal`, `eager` | [create], [flow] |
| `turn.spelling_patience` | `auto` | `auto`, `off` | [create] |
| `turn.speculative_turn` | false | "reducing perceived latency. May increase LLM costs" | [create] |
| `turn.turn_model` | `turn_v3` | `turn_v2`, `turn_v3` | [create] |
| `turn.soft_timeout_config` | -1 (off) | 0.5 to 8 s, once per turn | [flow] |
| `turn.retranscribe_on_turn_timeout` | false | "Disables silence discount billing" | [create] |
| `turn.interruption_ignore_terms` | empty | case-insensitive exact terms | [create] |
| `turn.noisy_environment_detection` | false | Enterprise only | [create], [flow] |
| `conversation.max_duration_seconds` | 600 | 60 to 7,200 | [flow] |

- Interruptions are switched on by including `interruption` in `conversation.client_events` ([flow]). Each tool also has an `interruption_mode` ([interruptions]).
- "The assistant starts speaking after receiving enough words and a comma from the language model, rather than waiting for complete sentences" ([flow]).

## 2. Tools

### 2.1 Where a tool runs, and what that means for trust

- The tools overview: client tools run on the user's device, where "the user can see every call and send back any result", so use them "never to check anything that must be true". Webhook tools "are called by ElevenLabs on your server, and the user's device never sees the request" ([tools]).
- The client tools page: "Every parameter of a client tool call is sent to the device", "Don't trust dynamic variables the device set", and "Never put an API key in client code" ([client-tools]).

### 2.2 Client tools in the browser SDK

- Register handlers in `clientTools`, or per component with `useConversationClientTool(name, handler)`: "Tools are automatically unregistered when the component unmounts" ([react]).
- Return values: "If the function returns a value, it is passed back to the agent". The tool must be set to wait ("tick the **Wait for response** option", which is `expects_response: true`). Otherwise "the agent assumes success" ([react], [client-tools]).
- Since `@elevenlabs/client` 1.38.0, a call to a tool missing from `clientTools` "is always answered with an error `client_tool_result`, even when `onUnhandledClientToolCall` is set" ([cl-1123]).

| Field | Default | Values and meaning | Source |
|---|---|---|---|
| `expects_response` | false | true blocks the conversation "until the client responds" | [create] |
| `response_timeout_secs` | 20 | 1 to 120 s, or -1 to wait indefinitely (needs `expects_response`) | [create] |
| `execution_mode` | `immediate` | `immediate`, `post_tool_speech` (waits for the agent to finish speaking), `async` (background) | [create] |
| `pre_tool_speech` | `auto` | `auto` "decides based on recent tool latency", `force`, `off` | [create] |
| `interruption_mode` | `allow` | `allow`, `disable_during_tool`, `disable_during_tool_and_turn` | [create], [interruptions] |
| `tool_error_handling_mode` | `auto` | `auto` ("summarized for native integrations, hide for others"), `summarized`, `passthrough`, `hide` | [create] |
| `tool_call_sound`, `tool_call_sound_behavior` | none, `auto` | `typing`, `elevator1` to `elevator4`; `auto` plays only with pre-tool speech | [create] |
| `assignments` | none | copy values from the tool response into dynamic variables (`sanitize`, `preserve_native_type`) | [create] |

- [Inference] Under `auto`, a client tool's error is hidden from the agent. Return validation failures as ordinary results that carry a `say`, or set `passthrough`.
- Parameter schemas accept arrays whose items can be objects. Literal properties take `enum`. `allowed_values` is a "Server-side rejection guard for an LLM-provided value", "Only supported when the value source is `description`" ([create]). That covers `prepare_entry`'s list of items and `answer_card`'s verdict. The array schema has no item-count field, so the server route has to enforce 1 to 8 items [Inference].
- Tool records belong to the workspace. Editing one "applies right away to every agent, branch and version that uses the tool, including the main branch" ([editing-tools]).
- CLI: `elevenlabs tools add "<name>" --type "client" --config-path …`, then `elevenlabs tools pull` and `elevenlabs tools push` ([client-tools], [interruptions]).

### 2.3 Webhook (server) tools

- Authentication: OAuth2 client credentials, OAuth2 JWT, Basic, a Bearer token stored as a Secret header, or custom headers ([webhook]). `secret__` dynamic variables are used only in headers and never reach the LLM ([dynvars]). The timeout is 5 to 300 s ([create]).
- [Inference] ElevenLabs calls the URL, so it has to be public. A local Docker start can't receive webhook calls.

### 2.4 System tools

- Available: `end_call`, `language_detection`, `transfer_to_agent`, `transfer_to_number`, `skip_turn`, `play_keypad_touch_tone`, `voicemail_detection` and `update_state` ("update dynamic variables mid-conversation using expressions") ([system-tools]).
- `end_call` takes `reason` and an optional farewell `message`. It "is added to agents created in the ElevenLabs dashboard by default. For agents created via API or SDK … you must add it manually" ([end-call]).
- `skip_turn`: after it is called "the assistant will not speak. It waits for the user to re-engage" ([skip-turn]).

### 2.5 MCP and code tools

- MCP "is disabled by default for every workspace". It supports SSE and streamable HTTP servers, has approval policies such as `always_ask`, and "is not currently available for users on Zero Retention Mode or those requiring HIPAA compliance" ([mcp]). [Inference] ElevenLabs must be able to reach the server, so it doesn't fit the local start. Daymark has no need for it.
- Code tools are "Custom JavaScript executed in a sandboxed environment on ElevenLabs' infrastructure" ([tools]).

## 3. Workflows, procedures and subagents: current names

| Name | What it is | Where it lives |
|---|---|---|
| Free-form procedure | Markdown instructions the agent loads "When a conversation matches the trigger"; "the default choice" | `/v1/convai/agents/{agent_id}/branches/{branch_id}/procedures` ([procedures]) |
| Structured procedure | JSON steps: Ask, Tell, Say, Tool, If, Sub-procedure, System tool, Retry | same endpoints ([structured]) |
| Agent workflow | Graph of nodes and edges | `workflow` on the agent ([workflows]) |
| Subagent node | Workflow node (`override_agent`) that changes the prompt, knowledge base, tools or config for part of a conversation | [workflows] |
| Single-turn subagent | `conversation_config.agent.subagent_config`: "Agents this agent can hand a single turn to. They don't see this conversation" | [create] |
| Agent transfer | `transfer_to_agent` system tool, or a `standalone_agent` node | [system-tools], [workflows] |

**Free-form procedures**

- "The name is never sent to the LLM." Inline references (`[tool id="…"]`, `[kb id="…"]`, `[procedure id="…"]`, `[system_tool id="end_call"]`, `{{var}}`) attach the resource. An empty trigger makes a sub-procedure. Content over about 3,000 characters usually covers more than one situation. A tool referenced only inside a procedure is available only while that procedure is active ([free-form]).
- "The agent keeps the five most recently started procedures in context … the oldest free-form procedures drop out." Content is capped at 50,000 characters. A procedure's type can't change, a procedure belongs to one agent, and structured procedures can't reference the knowledge base ([procedures]).
- "A procedure in `start_procedure_ids` is already loaded when the user first speaks, so the agent skips the LLM call that would load it." An empty `procedure_ids` array disables all procedures, and sending either list needs `platform_settings.overrides.enable_procedure_ids_from_client` ([procedures], [personalization]).
- The procedures page says "The Python and JavaScript conversation SDKs do not send `procedure_ids` or `start_procedure_ids`" ([procedures]). That is out of date for the browser SDK: `@elevenlabs/types` 0.31.0 declares both fields ([types-src]), and `@elevenlabs/client` 1.38.0 sends them when `startSession` gets `procedureIds` or `startProcedureIds` (SDK source, [client-overrides]). The agent has to allow it with `enable_procedure_ids_from_client`, or "sending either field fails conversation start" ([create]).
- Drafts are "per-user, per-branch". `PATCH …/procedures/{id}/draft` needs name, content, type and trigger every time. "One request publishes every changed procedure draft on the branch, for both procedure types" (Update agent with `branch_id`, for example `PATCH /v1/convai/agents/{id}?branch_id=…` with `{}`). Agent responses include procedure metadata "but not procedure bodies or drafts" ([procedures], [free-form]).

**Structured procedures**

- "Without `on_failure`, a failed tool call ends the conversation." "Saving a procedure draft does not validate its steps. Validation runs when you publish, or when you save the agent draft". A failure returns 400 `procedure_validation_failed` "and nothing is written" ([structured]).
- "Starting a procedure adds latency: the agent makes a tool call to enter it", and "There is no way to end the current turn when a procedure completes" ([structured]).
- A Say step "speaks the supplied text exactly as written", with optional `message_translations` per language ([structured]). No `{{variable}}` inside a Say message is documented. Since 17 Nov, structured procedures have an `update_state` system tool that sets dynamic variables, and procedure responses list `written_dynamic_variables` ([cl-1117]).

**Workflows**

- Subagent nodes take `additional_prompt`, `additional_knowledge_base`, `additional_tool_ids`, `conversation_config` and `entry_behavior` ([workflows]), plus `allow_interruptions_on_entry` since 17 Nov ([cl-1117]). Tool nodes are "dedicated execution points that guarantee the tool is called". A Say node is literal or prompted and can't call tools. Edges are LLM, expression or unconditional ([workflows]).
- API-created agents have `workflow.prevent_subagent_loops` on unless the request sets it, and the SDKs gained a `Workflow` builder ([cl-1109]).
- `subagent_config.agents[]` takes `agent_id` (same workspace), `description`, `execution_mode` (`immediate` or `async`), `timeout_secs` (default 60), `branch_id` and `parameters` (passed as dynamic variables). There is also `self_subagent` ([create]). No guide page for it was found.

## 4. Sessions and context

### 4.1 Starting a session without exposing the key

- Voice: `GET https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=…` with the `xi-api-key` header returns `token` and `conversation_id`. Optional query: `participant_name`, `branch_id`, `version_id`, `environment` (default production) ([token], [react]). **The token's lifetime is not documented.**
- Chat: `GET …/v1/convai/conversation/get-signed-url?agent_id=…` returns `signed_url` ([signed-url], [react]). "The signed URL expires after 15 minutes … the conversation must be initiated within the 15 minute window." With `include_conversation_id`, the "conversation_signature cannot be used again" ([auth], [signed-url]).
- Agent auth: `platform_settings.auth.enable_auth`. "Do not configure signed URLs and allowlists together on the same agent." "For client-side applications, signed URLs are the recommended default." Auth "only verifies that the request came from an authorized source", so the app must check its own users and rate-limit the route ([auth]).
- Initiation webhooks don't run "for widget or SDK conversations" ([personalization]).
- The SDK has an `in-residency` server location, but "Data residency is an Enterprise feature" ([react], [residency]).

### 4.2 The React SDK

| Package | Version on 28 Nov 2026 | Notes | Source |
|---|---|---|---|
| `@elevenlabs/react` | 1.24.0 (23 Nov) | depends on `@elevenlabs/client@1.38.0`; peer `react >=16.8`; entry points `@elevenlabs/react` (semver-stable) and `@elevenlabs/react/experimental` | [npm-react], [react-readme] |
| `@elevenlabs/client` | 1.38.0 (23 Nov) | `livekit-client@^2.21.0`, `@elevenlabs/types@0.31.0` | [npm-client] |
| `@elevenlabs/elevenlabs-js` | 2.80.0 (24 Nov) | server SDK; the `Agent` builder lives here | [npm-js], [as-code] |
| `@elevenlabs/cli` | 1.14.2 (26 Nov) | binary `elevenlabs`; 1.13.0 to 1.14.2 shipped 24 to 26 Nov, so pin it | [npm-cli] |
| `@elevenlabs/convai-cli`, `@elevenlabs/agents-cli` | deprecated | "Please migrate to ElevenLabs CLI" | [npm-convai-cli], [npm-agents-cli] |

- "All conversation hooks must be used within a `ConversationProvider`." The provider takes the same options, plus `isMuted` and `onMutedChange`. `useConversation` re-renders on any change. The granular hooks don't: `useConversationControls`, `useConversationStatus`, `useConversationInput`, `useConversationMode`, `useConversationFeedback`, `useRawConversation` ([react]).
- `startSession` takes `signedUrl`, `conversationToken` or `agentId`. "Voice conversations use WebRTC and text-only conversations use WebSocket by default", and `connectionType` can force either. `textOnly` means "no audio context will be created" and no microphone prompt. Other options: `overrides`, `dynamicVariables`, `userId` ("recommended passing in your own end user IDs"), `clientTools`, `micMuted`, and `serverLocation` (`"us"`, `"eu-residency"`, `"in-residency"`, `"global"`; "Defaults to `"us"`"). It returns a `conversationId` ([react], [dynvars]). Since 1.38.0 there is also `webRtc: { waitForAgent: false }` ([cl-1123]).
- Callbacks: `onConnect`, `onDisconnect`, `onMessage`, `onError`, `onAudio`, `onModeChange`, `onStatusChange`, `onCanSendFeedbackChange`, `onDebug`, `onUnhandledClientToolCall`, `onVadScore`, `onAudioAlignment` and `onAgentChatResponsePart` ([react]). The full tool payload arrives in `onAgentToolResponse` ([events]). `onAudioAlignmentPlayback` (1.19.0) "is not called on WebRTC connections" ([cl-1026]). Since 1.22.1, a failed LiveKit connection reaches `onDisconnect` with `reason: "error"` ([cl-1117]).
- Methods: `sendUserMessage` ("will prompt the agent to take its turn"), `sendContextualUpdate` ("won't trigger a response"), `sendUserActivity` ("The agent will pause speaking for ~2 seconds"), `setVolume`, `getInputVolume` and `getOutputVolume` (0 to 1, where "`0` is -100 dB and `1` is -30 dB"), byte-frequency getters (voice only; "In WebRTC mode the audio is hardcoded to use `pcm_48000`"), `changeInputDevice`, `changeOutputDevice`, `getId`, `sendFeedback`, `sendMCPToolApprovalResult` and `setMuted` ([react], [js]).
- Client 1.37.0 and React 1.23.0 fixed "`sendUserActivity` sending `user_activity` only once while the user types". Since those versions, "`ConversationProvider` connects a session started on mount under React StrictMode" ([cl-1123]).

### 4.3 Context during a session

- `contextual_update` is "non-interrupting background information". `user_message` "Triggers the same response flow as spoken user input". `user_activity` "Resets the turn timeout timer". The page warns "Avoid overwhelming the LLM" and suggests grouping updates ([c2s]).
- Dynamic variables take any JSON value, and "A tool parameter bound to a list variable receives the list itself" ([dynvars]). System variables (`system__*`) "cannot be sent or overridden" ([personalization]). `system__user_id` "Must not be trusted for authentication". "Variables in the system prompt, workflow nodes, and procedures are resolved on every turn", so a value that changes between turns stops the prompt being cached ([dynvars]).
- Overrides: "For security reasons, overrides are disabled by default", and "For most fields, an error will be thrown if an override is provided when that field does not have overrides enabled". The flags live under `platform_settings.overrides.conversation_config_override`, for example `conversation.text_only`, `agent.language`, `agent.first_message`, `agent.prompt.prompt`, `agent.prompt.llm`, `agent.prompt.reasoning_effort`, `tts.voice_id` and `tts.model_id` ([overrides]). The docs prefer dynamic variables for personalisation ([overrides]).
- `conversation_initiation_client_data` carries `conversation_config_override`, `dynamic_variables`, `user_id` ("used to identify users across conversations"), `source_info`, `branch_id`, `environment`, `starting_workflow_node_id`, `procedure_ids` and `start_procedure_ids` ([personalization]).

### 4.4 Chat and voice in one conversation

- A session is either voice or text-only. For text-only, set `conversation.text_only: true` on the agent or override `overrides.conversation.textOnly`, which must be allowed. "**Critical**: … ensure the `agent_response` event/callback is activated" ([chat]). In client 1.38.0 the top-level `textOnly` option and that override resolve to one value, which the SDK uses itself and sends to the server. If both are set and differ, the top-level one wins, with a console warning (SDK source, [client-base]).
- In a voice session, `sendUserMessage` puts typed text into the same conversation ([c2s]). Billing: "Multimodal calls are charged based on the call duration … You're also charged for each text message" ([help-cost]).
- [Inference] No mid-session switch between voice and text is documented. Changing mode means ending one session and starting another, and context has to be carried across with `sendContextualUpdate`.

### 4.5 Events

- The `conversation.client_events` enum has 25 values: `conversation_initiation_metadata`, `asr_initiation_metadata`, `ping`, `audio`, `interruption`, `user_transcript`, `tentative_user_transcript`, `agent_response`, `agent_response_correction`, `client_tool_call`, `mcp_tool_call`, `mcp_connection_status`, `agent_tool_request`, `agent_tool_response`, `agent_tool_response_full_payload`, `agent_response_metadata`, `vad_score`, `agent_chat_response_part`, `client_error`, `guardrail_triggered`, `dtmf_request`, `agent_response_complete`, `context_usage`, `internal_turn_probability` and `internal_tentative_agent_response` ([create]).
- Notes from the events page ([events]):
  - "Over WebRTC connections, the `audio` event is not sent."
  - `agent_response` is sent once the message is finished, "after the message's audio has already started streaming".
  - `agent_response_correction` carries `original_agent_response` and `corrected_agent_response`.
  - `agent_chat_response_part` (start, delta, stop) is always sent in text mode and must be enabled for voice. It is "Not sent while … a blocking guardrail" runs.
  - `agent_response_complete` fires "including any pending tool calls".
  - `guardrail_triggered` fires only when a violation ends the conversation.
  - `agent_tool_response_full_payload` truncates above 64 KB.
  - `queue_status` reports `waiting`, `admitted` or `timed_out`, and "`timed_out` is followed by a WebSocket close with code 4300".
  - `ping` carries an optional `ping_ms`, "estimated latency in milliseconds".

### 4.6 Session limits and concurrency

- Concurrency, voice and chat: Free 4 and 100, Starter 6 and 150, Creator 10 and 250, Pro 20 and 500, Scale 30 and 750, Business 30 and 750. Chat uses a "Separate Pool", but "chat-only conversations are initially checked against your total concurrency limit during the handshake" ([chat]). The pricing page gives Business 40 ([pricing], marketing page).
- `platform_settings.call_limits`: `agent_concurrency_limit` (default -1), `daily_limit` (default 100000, "The maximum number of conversations per day") and `bursting_enabled` (default true, "up to 3 times the limit … double rate") ([create]). "Burst calls are deprioritized and may experience higher latency for speech processing" ([burst]).
- `queueing_config.enabled` defaults to false, but "New agents are created with queueing enabled unless this field is set explicitly". `wait_timeout_seconds` defaults to 180 ([create]), and "Time spent in the queue is not billed" ([help-limits]).
- The close code when the limit is full and queueing is off is unconfirmed. 4300 is documented only after a queue `timed_out` ([events]).

## 5. Knowledge base and RAG

- Documents can be files (PDF, TXT, DOCX, HTML, EPUB, Markdown; up to 20MB each), URLs or whole-site crawls (the crawler respects `robots.txt`), or text ([kb-docs]). The usage mode is `auto` (the default: RAG when enabled and indexed, otherwise full context) or `prompt` ([kb]).
- A document can be used in full context up to "roughly 300,000 characters" ([kb]). "RAG adds on slight latency to the response time of your agent, around 250ms" ([rag]).
- RAG size limit per workspace: Free 1MB ("Indexes may be deleted after inactivity"), Starter 2MB, Creator 20MB, Pro 100MB, Scale 500MB, Enterprise 1GB. Documents under 500 bytes go into the prompt ([rag]).
- RAG config: `enabled` (default false), `embedding_model` (`e5_mistral_7b_instruct` or `multilingual_e5_large_instruct`), `max_vector_distance` 0.6, `max_documents_length` 50,000, and up to 20 retrieved chunks ([create], [rag]). Structured procedures can't reference the knowledge base ([procedures]).
- [Inference] For welfare-board rules, the rules that decide eligibility or amounts belong in Daymark's engine behind `check_scheme`, because code must check every number, while RAG hands passages to the LLM to paraphrase. If explanatory text is wanted, a small Markdown document in `prompt` mode avoids the RAG delay and fits the Free plan's limit.

## 6. Memory and personalisation

- The agents docs index has no memory page ([agents-index]). The public `PrivacyConfig` schema has no memory field ([update]). The only mention is one row of the versioning page's table: "`privacy` | Retention settings, zero-retention mode, and user memories" ([versioning]). **Unconfirmed that a memory feature exists**, and nothing documented says how it would be scoped.
- What exists per user: `user_id` at session start ([personalization]), and the Users page plus `GET /v1/convai/users`, with exact-match search by user id, last contact and conversation counts ([users], [users-list]).
- Personalisation tools: dynamic variables, overrides, language presets and contextual updates ([personalization], [overrides], [language], [c2s]).
- [Inference] A `userId` becomes a stored identifier in conversation history. For informal workers, send an opaque id per device or leave it out.

## 7. Privacy

- Defaults in the API: `record_voice` true and `retention_days` -1 ("no retention limit"), plus `delete_audio`, `delete_transcript_and_pii` and `apply_to_existing_conversations` ([update]). The retention page says "By default, ElevenLabs retains conversation data for 2 years", and that 0 means "Scheduled deletion" ([retention]). The privacy page's "Maximum Privacy" setting is "Disable audio saving and set retention to 0 days for immediate deletion of data" ([privacy]).
- With audio saving off, "transcripts can still be viewed", and "Existing recordings will remain until deleted via retention settings" ([audio-saving]).
- ZRM is set per agent with `platform_settings.privacy.zero_retention_mode` ([zrm]), but the main ZRM page is titled "Zero Retention Mode (Enterprise)" and says it "is available to select enterprise customers" ([zrm-ent]). Under ZRM, "No call recordings will be stored", and call data is available only through post-call webhooks ([zrm]). The Claude models available under ZRM are Sonnet 5, Sonnet 4.6, Sonnet 4.5, Sonnet 4, Opus 4.8, Opus 4.7, Haiku 4.5 and some older ones. **Opus 5.5 and Sonnet 5.5 are not on the list** ([hipaa]). MCP is unavailable under ZRM ([mcp]).
- Conversation history redaction "is available to enterprise clients only" ([privacy]). Its entities include `name`, `contact_number`, `financial_id.*`, `location.*`, `unique_id.government_issued_id` and `occupation` ([create]).
- A single conversation can be deleted with `DELETE /v1/convai/conversations/{conversation_id}` ([conv-delete]).
- Disclosure: users must be told "They are interacting with AI rather than a human" and "Their conversations are being recorded and may be shared with ElevenLabs and its third-party large language model providers". The notice must be "presented immediately prior to any interaction", and "Users must not be able to access or use the feature without first being presented with this notice" ([disclosure]).
- `conversation.file_input.enabled` defaults to true, so users can attach images and PDFs in chat. Uploads are "billed per file" ([multimodal], [update]). Daymark doesn't need it, so turn it off.

## 8. Testing

- There are three test types: Simulation (a simulated user, 1 to 50 turns, default 5, with tool mocking), Next Reply (an LLM judges the next message against criteria and examples) and Tool Call ("Ensures the agent calls the right tool with the right parameters"). Parameters are checked by exact match, regex or LLM evaluation ([testing]).
- In the API, `tool_call_parameters.parameters[]` holds `{ path, eval }` pairs. `referenced_tool.type` can be `client`, and there are `verify_absence` and `check_any_tool_matches`. Mocks take `parameter_conditions` and `is_error` ([tests-create]). "System tools and workflow tools are never mocked" ([testing]).
- Runs go to `POST /v1/convai/agents/{agent_id}/run-tests`, which takes `branch_id`, `agent_config_override` and `repeat_count`. A count from 2 to 20 gives a pass rate and groups failures. Results include `agent_responses`, the transcript items with their tool calls ([run-tests], [testing]). The CLI equivalent is `elevenlabs agents test <agent_id>` ([testing]).
- [Inference] A golden case can check the tool arguments inside ElevenLabs and check the `say` match in code by reading `agent_responses`. Nested array paths such as an item's amount are unconfirmed.
- `POST …/simulate-conversation`: "Deprecated. This endpoint will be removed on 31 Oct 2026" ([simulate]).
- Post-call evaluation criteria (`conversation_goal_prompt`, binary or numeric scoring) and data collection (boolean, string, integer, number) are agent settings ([create]).

## 9. Agents as code, versioning and publishing

- CLI 1.14.2 ([cli]):
  - Project layout: `agents.json`, `tools.json`, `tests.json`, `agent_configs/`, `tool_configs/` and `test_configs/`.
  - Login: `elevenlabs auth login` stores credentials in the OS keyring. CI uses `ELEVENLABS_API_KEY`.
  - Commands: `elevenlabs agents push --dry-run`, `elevenlabs agents pull --update`, `elevenlabs agents status` and `elevenlabs generate-skills`.
  - Its sample config still uses `eleven_turbo_v2` and `scribe_realtime`, older than the API defaults.
- `@elevenlabs/elevenlabs-js` has an `Agent` builder ([as-code]):
  - `agents.push()` "creates or updates every tool and the agent, filling in the tool IDs for you".
  - With an agent ID, it matches tools by name among that agent's tools. "Re-run a deploy script safely: tools that haven't changed aren't touched, and nothing is duplicated."
  - It validates before any request, and "Validation needs no API key".
  - A failed push throws `AgentPushError`, which lists what was already written. Options: `agentId`, `project`, `branchId`, `versionDescription`.
  - `AgentProject` reads and writes the CLI layout.
  - Procedures are not mentioned on that page.
- Versioning ([versioning]):
  - Versions are immutable snapshots (`agtvrsn_…`) and branches are named lines (`agtbrch_…`).
  - Traffic splits by percentage, routed deterministically by conversation ID.
  - Drafts are per user and per branch, and are discarded on commit or merge.
  - The page calls versioning opt-in and permanent. The API says `enable_versioning` is deprecated because "all agents are versioned" ([create]). Procedure endpoints always take a branch id ([procedures]).
- Custom tool definitions are not versioned per branch, but `tool_ids` and `built_in_tools` are ([editing-tools]). Environment variables can swap a webhook tool's URL, secrets or auth connection per environment, chosen at session start with `environment` ([editing-tools], [env-vars]).

## 10. Pricing and limits for a demo

| Plan | Price | Call minutes included | Concurrent calls |
|---|---|---|---|
| Free | $0 | 15 | 4 |
| Starter | $6 a month ($1 first month until 1 Dec) | 75 | 6; adds "Text messages" and a commercial licence |
| Creator | $22 a month ($11 first month until 1 Dec) | 275 | 10 |
| Pro | $99 a month | 1,238 | 20 |

Source: [pricing] (marketing page, fetched 28 Nov 2026). The same page gives $0.08 per additional minute, $0.010 per text message, and $0.16 per burst minute. Burst is "a toggle that is on by default on every plan", and burst calls "run at lower processing priority".

- "Voice only calls are charged based on the call duration, with a 95% discount for periods of silence longer than 10 seconds." The length "is measured based on the connection duration". Text-only calls are charged per message, and the LLM is billed separately. "You need to have purchased Pay As You Go credits … before you can exceed your credit quota" ([help-cost]).
- The Focus, Manipulation and Content guardrails are "included at no additional cost". Custom guardrails add LLM cost ([guardrails]).
- The help centre has an entry for "Unusual activity detected. Free Tier usage disabled … proxy/VPN" ([help-index]). [Inference] A demo on shared venue Wi-Fi or behind a VPN could trip it, and a Starter plan avoids the risk.
- Unconfirmed whether text-only conversations run on the Free plan. The chat-mode page gives Free 100 chat slots ([chat]), and the pricing page's rate table prices a text message at $0.010 under Free / Pay as you go, but the same page lists text messages as a Starter addition ([pricing]).

## 11. ElevenLabs UI (ui.elevenlabs.io)

- Install with `npx @elevenlabs/cli@latest components add <component-name>` or `npx shadcn@latest add https://ui.elevenlabs.io/r/<name>.json`, after `npx shadcn@latest init` ([ui-readme]).
- Facts from the registry files at `1909af6` ([ui-registry]):

| Component | npm dependencies | Registry dependencies | What it expects |
|---|---|---|---|
| `voice-button` | none listed | `button`, `live-waveform` | `state`: `idle`, `recording`, `processing`, `success`, `error`; imports `lucide-react` |
| `bar-visualizer` | none | none | `state`: `connecting`, `initializing`, `listening`, `speaking`, `thinking`; `mediaStream`; `barCount` (default 15); `demo` |
| `transcript-viewer` | none listed | `button`, `scrub-bar` (which needs `progress`) | `audioSrc` plus `alignment: CharacterAlignmentResponseModel`; imports `lucide-react` and a type from `@elevenlabs/elevenlabs-js`, which it doesn't list |
| `conversation-bar` | `@elevenlabs/react` | `button`, `live-waveform`, `card`, `separator`, `textarea` | takes `agentId` and starts with `connectionType: "webrtc"`; no token or signed-URL path |
| `orb` | `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three` | none | not used (the spec says no orb) |

- The repo's own `components.json` uses style `new-york` and `iconLibrary: lucide` ([ui-registry]).
- [Inference] Base UI: none of these components, nor `live-waveform` or `scrub-bar`, import `@radix-ui` or use `asChild`. Their registry dependencies are shadcn's own items, which the shadcn CLI installs in the project's style (`base-nova`). They should work once adapted, but `scrub-bar` passes props through to `Progress`, so check its types against the Base UI version. Replace the `lucide-react` icons with Phosphor.
- [Inference] `transcript-viewer` syncs words to an audio file. A live WebRTC voice session sends no `audio` events ([events]) and no alignment playback callback ([cl-1026]), so the component can only follow a separately synthesised clip.
- [Inference] The shadcn CLI fetches from ui.elevenlabs.io, which rate-limited scripted requests. If installs fail, copy the files from the GitHub registry folder.

## 12. Speed and latency

How the published figures are measured: they are medians of server-side time to first audio, "measured on WebSocket streaming requests with warm voices", excluding the network and the app. The figures were "last updated on October 29, 2026" ([lat-method]). What users feel is time to first audio, which adds the network round trip (typically 20 to 200 ms), player buffering ("A 500ms buffer is common") and, in an agent, ASR and the LLM ([lat]).

### 12.1 TTS models for Hindi and Tamil

| Model | Median latency | Hindi and Tamil | What it gives up |
|---|---|---|---|
| `eleven_v4_turbo` | ~100 ms | yes (90+ languages) | "extremely high quality while retaining impressively low latency"; below `eleven_v4`, the "highest-quality model" ([v4]). Expressive mode is on by default ([expressive]) |
| `eleven_flash_v2_5` | ~100 ms | yes (32 languages) | "a slight reduction in audio quality compared to Multilingual v2" ([lat-opt]); Flash models "sacrifice some quality headroom" ([lat]) |
| `eleven_v3_conversational` | ~165 ms | yes (70+ languages) | slower; previous generation ([models]) |
| `eleven_multilingual_v2` | no figure | yes (29 languages) | quality model, not marketed as real-time ([models]) |
| `eleven_flash_v2` | ~135 ms | no (English only) | ([models]) |

Sources for the medians: [lat-method], [models].

- Voice type matters too: "Default voices (formerly premade), Synthetic voices, and Instant Voice Clones (IVC)" are faster than Professional Voice Clones, and "Higher audio quality output formats can increase latency" ([lat-opt]).
- [Inference] v4 Turbo and Flash v2.5 have the same published median, and v4 Turbo covers more languages at higher quality. On paper, Flash v2.5 buys no speed for Hindi or Tamil. Measure both in the spike.

### 12.2 Streaming-latency settings

- On the agent's TTS config, `optimize_streaming_latency` is "Deprecated: this field is a no-op and is ignored" ([create]).
- The agent already streams: it "starts speaking after receiving enough words and a comma from the language model" ([flow]). No other agent-level streaming setting is documented.
- `text_normalisation_type: "elevenlabs"` "Adds minor latency"; `system_prompt` has "No additional latency" ([prompting]).
- Geography: for Flash over the TTS WebSocket, time to first byte is 100 to 150 ms from North America, Europe and South East Asia and 150 to 200 ms from South Asia and North East Asia, served from the USA, the Netherlands and Singapore ([lat-opt]). These are TTS API figures. None is published for agent sessions.
- `serverLocation`: the React SDK defaults it to `"us"` and also offers `"global"` ([react]). In client 1.38.0 the accepted values are `"us"`, `"global"`, `"eu-residency"` and `"in-residency"`, and `"us"` and `"global"` resolve to the same hosts, `wss://api.elevenlabs.io` and `wss://livekit.rtc.elevenlabs.io` (SDK source, [client-location]). Choosing `"global"` therefore changes nothing in this version. `"in-residency"` points at the India data-residency hosts, and data residency is an Enterprise feature ([residency]).

### 12.3 WebRTC against WebSocket

- The docs publish no latency comparison. What they do document: WebRTC is the default for voice and runs through LiveKit, without `audio` events or alignment callbacks, and with audio fixed at `pcm_48000` ([react], [events], [cl-1026]).
- Since 1.38.0, "WebRTC sessions wait for the agent to join the room before sending conversation initiation data; pass `webRtc: { waitForAgent: false }` to opt out" ([cl-1123]).
- WebSocket sessions get `ping` events with `ping_ms` ([events]). The WebSocket guide's latency advice is adaptive buffering, a jitter buffer and ping-pong monitoring ([ws]).
- Unconfirmed which transport gets first audio sooner. Measure tap to first audio over both in the spike.

### 12.4 ASR models and latency

- The choices are `scribe_v3_live` (the default), `scribe_realtime`, `scribe_v2_turbo`, `scribe_v3_live_medical` and `elevenlabs` ([create]).
- The only published figure is Scribe v2 Realtime at about 150 ms median "time to committed transcript" ([lat-method]). No figure is published for Scribe v3 Live or `scribe_v2_turbo`, and what `scribe_v2_turbo` trades for speed is not documented.

### 12.5 Turn-taking settings that cut response time

- `turn_eagerness: "eager"`: "responds quickly to user input, jumping in at the earliest opportunity" ([flow]).
- `speculative_turn: true`: "starts generating LLM responses during silence before full turn confidence is reached, reducing perceived latency. May increase LLM costs" ([create]).
- `spelling_patience: "off"` means "never wait extra". `auto` waits longer while the user spells numbers ([create]). For amounts, `auto` may be worth the wait.
- [Inference] `turn_timeout` sets how long the agent waits before re-engaging a silent user ([create]), so it doesn't change how fast the agent answers.
- A soft timeout speaks a filler such as "Hmm..." when the LLM is slow ([flow]). It covers silence without making the answer faster.
- Interruptions ([flow], [interruptions]): enable the `interruption` client event so the worker can cut in, and keep `allow` on tools unless a read-back must be heard in full.
- Text channels have a turn budget, `interaction_budget`, which "Caps the wall-clock time the agent can spend on a single turn, including reasoning, tool calls, and retries". Realtime is meant to "Cut turns off quickly to keep latency low for live conversations", and the longer budgets are 5 minutes, 10 minutes and 1 hour. "Voice conversations are not affected", and the web widget defaults to a realtime budget ([channels]). Unconfirmed which budget applies to a text-only session started from the SDK. [Inference] If it is realtime, a slow chat turn that runs several tools could be cut short, so the spike should time a long chat turn.

### 12.6 Claude as the agent's LLM

- The offered Claude models are listed in 1.2. The docs give no latency figures for any of them ([llm]).
- Settings the docs name ([llm], [prompting], [dynvars], [cl-1026]):
  - Lower reasoning effort.
  - Leave the reasoning summary off; it "can increase response latency".
  - Keep the prompt short; "prompts over 2000 tokens increase latency".
  - Keep changing values out of the prompt so it can be cached.
  - Use `service_tier: "fast"` where `available_service_tiers` allows it, which "trades a per-token price premium for higher token throughput and lower latency".
- [Inference] `cascade_timeout_seconds` (2 to 15, default 4) is how long the system waits on one model before moving to the next ([cascade]). The docs don't offer it as a latency setting. A low value caps a stuck turn, but a model that is only slow, such as Opus thinking before it answers, then trips it on ordinary turns: the turn moves to the next model, Opus is dropped for that turn, and Daymark pays for two generations. The cascade page doesn't say whether the timer runs to the first token or to the whole reply. Leave it at 4 until the spike has measured Opus 5.5's time to first token.
- Eleven Realtime v1 Mini is "The default Realtime model. Lowest latency and cost", but Realtime mode replaces the choice of LLM, TTS and ASR ([realtime]). [Inference] It can't keep Claude inside, so it is out under the owner's direction.

### 12.7 The round trip of a client tool call

- No figure is published. The documented flow ([events], [create]): the LLM emits the call, the device gets `client_tool_call`, the handler runs, the device sends `client_tool_result`, and the LLM generates again before TTS starts.
- [Inference] Each tool call therefore costs at least one more LLM generation, plus a device round trip to ElevenLabs and, for Daymark, another to its own server.
- `pre_tool_speech: "auto"` may make the agent speak before the call, "based on recent tool latency" ([create]). A tool call sound "may not have time to play noticeably" if the tool finishes in under about 500 ms ([tool-sounds]). With `execution_mode: "async"`, or `expects_response: false`, the agent doesn't wait ([create]).
- Other delays: entering a structured procedure is an extra tool call ([structured]), RAG adds about 250 ms ([rag]), and blocking guardrails add 200 to 500 ms while streaming adds none ([guardrails]).

### 12.8 What the React SDK does for fast first audio

- Ask for the microphone before the session: "Consider explaining and allowing access in your app's UI before the conversation starts" ([react], [js]).
- Credentials come from the server. A signed URL can be used for 15 minutes ([auth]), so it can be fetched before the tap. The token's lifetime is undocumented, so prefetching one is unconfirmed.
- A text-only session creates no audio context and asks for no microphone ([react]), so chat starts with less work. In client 1.38.0 the `overrides.conversation.textOnly` form has the same effect on the client, because the SDK resolves both forms to one value (SDK source, [client-base]).
- `webRtc: { waitForAgent: false }` skips waiting for the agent to join the room ([cl-1123]). The docs don't say what is lost if initiation data arrives first.
- An empty `first_message` makes "the agent wait", so no speech is generated at the start ([create]). [Inference] A short first message reaches first audio sooner than a long one.
- [Inference] Connecting ahead of time, by starting a muted session before the tap, is possible with the documented API. But calls are billed on "connection duration" ([help-cost]), and the session holds a concurrency slot ([chat]). No warm-up API is documented.

## 13. Differences from the existing research

1. `round2-provider-checks.md` and spec §8.2 say new agents default to Flash v2 (English only). The API reference and the help centre now say Eleven v4 Turbo ([create], [help-langs]). Setting `eleven_v4_turbo` explicitly is still right.
2. `elevenlabs-agent-states.md` lists `procedureIds` among the SDK start options, and client 1.38.0 does send it, along with `startProcedureIds`, as `procedure_ids` and `start_procedure_ids` (SDK source, [client-overrides]). The procedures page still says the JS SDK doesn't ([procedures]). The repo file is right.
3. Spec §15 Q4 says "ElevenLabs offers no fast tier for Claude". The docs make the fast tier a per-model property (`available_service_tiers`), and the changelogs name only Gemini and GPT models as having it ([llm-list], [cl-1026], [cl-1117]). It stays unconfirmed until `agent:check` reads the list.
4. Spec §8.2 and §15 treat Haiku 5.5 as a fallback. The Models table lists only Haiku 4.5. `claude-haiku-5-5` is only in the API enum ([llm], [llm-list]).
5. Spec §11 and the agent-states file's "Not verified" list ask whether agent tests can check tool arguments. They can: exact, regex or LLM per parameter ([testing], [tests-create]).
6. `round2-provider-checks.md` notes that ZRM stores no recordings. It is also Enterprise-only, and its model list leaves out Opus 5.5 and Sonnet 5.5 ([zrm-ent], [hipaa]).
7. Earlier research gave the client tool timeout default (20 s) only. The range is 1 to 120 s, or -1, and webhook tools take 5 to 300 s ([create]).
8. New client tool fields: `pre_tool_speech`, `execution_mode`, `interruption_mode`, `tool_error_handling_mode`, `tool_call_sound` ([create]).
9. Spec §7.6 lists 16 client events. The enum now has 25, including `client_error`, `context_usage`, `asr_initiation_metadata`, `mcp_connection_status` and `agent_response_metadata` ([create]).
10. New agents get queueing unless `queueing_config.enabled` is set, and bursting is on by default ([create], [pricing]). For the spec's "Queueing and bursting are off", both have to be set explicitly.
11. Single-turn subagents (`subagent_config`) are new ([create]).
12. `end_call` is not added automatically to agents created through the API or SDK ([end-call]).
13. The default text normalisation spells numbers out in transcripts, and v4 Turbo's expressive mode lets the LLM add audio tags ([prompting], [expressive]). Both touch the word-for-word `say` rule.
14. `optimize_streaming_latency` is now a no-op ([create]).
15. The default backup cascade can hand a turn to Gemini or GPT ([cascade]).
16. Agents as code: the SDK's `Agent` builder and `agents.push()` are new and cover what `pnpm agent:sync` was going to do for the agent and its tools ([as-code]).
17. The simulate-conversation endpoint is deprecated, with removal set for 31 Oct 2026 ([simulate]).
18. `agentic-ui-catalogue.md` left ElevenLabs UI out. `elevenlabs-agent-states.md` recorded its dependencies at `1909af6`, which is still the latest commit. New findings: `transcript-viewer` needs `audioSrc` and alignment, `bar-visualizer` needs a `MediaStream`, `conversation-bar` takes only `agentId`, two components import `lucide-react`, and `transcript-viewer` imports an unlisted type from `@elevenlabs/elevenlabs-js` ([ui-registry]).
19. `languages-and-voice-providers.md` gives Scribe v3 "keyterm prompting (up to 1,000 terms)". That belongs to the batch speech-to-text API. Agents expose `asr.keywords` (overrides capped at 50), and Scribe v3 Live's 10,000-term library is API-only ([models], [overrides]).
20. The signed URL's 15-minute window is documented, but the token's lifetime is not ([auth], [token]).
21. Data residency for India, history redaction and ZRM are all Enterprise features ([residency], [privacy], [zrm-ent]).
22. The disclosure requirement and `file_input.enabled` (default true) are new to this research ([disclosure], [multimodal]).
23. `voice-layer.md` and `tech-building-blocks.md` mention ElevenLabs only in the Voice of India benchmark (Scribe v2, Hindi OIWER 7.7). Neither conflicts with the current docs. The benchmark tested Scribe v2, while the agents' default ASR is now `scribe_v3_live` ([create]), so the figure doesn't describe the model Daymark's agent would run.
24. Spec §7.3 says each procedure costs one more model call to load. A free-form procedure listed in `start_procedure_ids` is already loaded when the conversation starts ([procedures], [create]), and client 1.38.0 can send that list (SDK source, [client-overrides]).

## 14. Where the docs contradict each other

1. Default TTS: v4 Turbo per the API and the help centre ([create], [help-langs]); Flash v2 per the language page ([language]); `eleven_turbo_v2` with `scribe_realtime` in the CLI's sample config ([cli]).
2. Switching language: "fixed for the duration of the call" ([language]) against a detection tool that switches mid-conversation ([lang-detect]).
3. Retention: 2 years by default ([retention]) against -1, "no retention limit" ([update]). Zero days means "Scheduled deletion" on one page ([retention]) and "immediate deletion" on another ([privacy]).
4. Versioning: opt-in and permanent ([versioning]) against "all agents are versioned" ([create]).
5. Expressive mode: on automatically with v4 Turbo ([expressive]) against "Automatically disabled for non-v3 models" ([create]). The voice page says it is "powered by Eleven v3 Conversational" ([voice]).
6. `procedure_ids`: the procedures page says the JS SDK doesn't send it ([procedures]), while the 0.31.0 types declare it and client 1.38.0 sends it (SDK source, [types-src], [client-overrides]).
7. Dynamic variable types: "any JSON value" at the top of the page, but strings, numbers or booleans only in its troubleshooting section ([dynvars]).
8. "system tools cannot update dynamic variables" ([client-tools]) against the `update_state` system tool ([system-tools]).
9. Business concurrency: 30 ([chat]) against 40 ([pricing]).
10. Text messages on Free: 100 chat slots ([chat]) and a $0.010 text-message rate in the pricing table's Free / Pay as you go column, against "Text messages" listed as a Starter addition ([pricing]).

## 15. Unconfirmed: for the spike or `agent:check`

- The conversation token's lifetime.
- The close code when concurrency is full and queueing is off.
- Whether Haiku 5.5 can be selected, the reasoning efforts each Claude model supports, and whether any Claude model has the fast tier (all from `GET /v1/convai/llm/list`).
- Whether the server accepts Odia (`or`) when passed with a type cast.
- How the client learns of a language switch. [Inference] Probably `agent_tool_response` with `tool_name: "language_detection"`.
- Whether a structured Say step can speak `{{variable}}`.
- Nested array paths in tool-call tests, and whether `allowed_values` is enforced for client tools.
- Whether a memory feature exists and how it is scoped.
- WebRTC against WebSocket time to first audio, measured from India, and Scribe v3 Live's latency.
- Whether the `cascade_timeout_seconds` timer runs to the first token or to the whole reply ([cascade]).
- Which channel's `interaction_budget` applies to a text-only session started from the SDK ([channels]).
- How Scribe writes amounts inside an agent, and whether the ElevenLabs normaliser reads Indian-language numbers correctly.
- Whether text-only conversations run on the Free plan. The pricing page's rate table prices a text message at $0.010 under Free / Pay as you go, while its Starter card lists "Text messages" as an addition ([pricing]).
- Whether the shadcn CLI can fetch from ui.elevenlabs.io, and whether `scrub-bar` type-checks against Base UI's `Progress`.
- The rate at which the agent says the `say` word for word, and how final text lines up with the end of the audio.

## 16. Sources

Every source below was fetched on 28 Nov 2026.

- Agents docs: [llm], [llm-list], [cascade], [realtime], [prompting], [guardrails], [create], [update], [flow], [language], [lang-detect], [voice], [expressive], [tools], [client-tools], [webhook], [system-tools], [end-call], [skip-turn], [interruptions], [tool-sounds], [editing-tools], [mcp], [procedures], [free-form], [structured], [workflows], [react], [js], [ws], [chat], [overrides], [personalization], [dynvars], [token], [signed-url], [auth], [c2s], [events], [burst], [kb], [kb-docs], [rag], [versioning], [users], [users-list], [privacy], [retention], [audio-saving], [zrm], [hipaa], [disclosure], [multimodal], [conv-delete], [testing], [tests-create], [run-tests], [simulate], [cli], [as-code], [env-vars], [agents-index], [channels], [queueing].
- Other ElevenLabs docs: [models], [stt], [v4], [lat-method], [lat], [lat-opt], [residency], [zrm-ent], [help-cost], [help-langs], [help-limits], [help-index].
- Changelogs: [cl-1123], [cl-1117], [cl-1109], [cl-1102], [cl-1026].
- Packages: [npm-react], [npm-client], [npm-js], [npm-cli], [npm-convai-cli], [npm-agents-cli], [types-src], [react-readme], and SDK source: [client-overrides], [client-location], [client-base].
- ElevenLabs UI: [ui-readme], [ui-registry].
- Marketing page, used for prices only: [pricing].

[llm]: https://elevenlabs.io/docs/eleven-agents/customization/llm
[llm-list]: https://elevenlabs.io/docs/eleven-agents/api-reference/llm/list
[cascade]: https://elevenlabs.io/docs/eleven-agents/customization/llm/llm-cascading
[realtime]: https://elevenlabs.io/docs/eleven-agents/customization/realtime-models
[prompting]: https://elevenlabs.io/docs/eleven-agents/best-practices/prompting-guide
[guardrails]: https://elevenlabs.io/docs/eleven-agents/best-practices/guardrails
[create]: https://elevenlabs.io/docs/eleven-agents/api-reference/agents/create
[update]: https://elevenlabs.io/docs/eleven-agents/api-reference/agents/update
[flow]: https://elevenlabs.io/docs/eleven-agents/customization/conversation-flow
[language]: https://elevenlabs.io/docs/eleven-agents/customization/voice/customization/language
[lang-detect]: https://elevenlabs.io/docs/eleven-agents/customization/tools/system-tools/language-detection
[voice]: https://elevenlabs.io/docs/eleven-agents/customization/voice
[expressive]: https://elevenlabs.io/docs/eleven-agents/customization/voice/expressive-mode
[tools]: https://elevenlabs.io/docs/eleven-agents/customization/tools
[client-tools]: https://elevenlabs.io/docs/eleven-agents/customization/tools/client-tools
[webhook]: https://elevenlabs.io/docs/eleven-agents/customization/tools/webhook-tools
[system-tools]: https://elevenlabs.io/docs/eleven-agents/customization/tools/system-tools
[end-call]: https://elevenlabs.io/docs/eleven-agents/customization/tools/system-tools/end-call
[skip-turn]: https://elevenlabs.io/docs/eleven-agents/customization/tools/system-tools/skip-turn
[interruptions]: https://elevenlabs.io/docs/eleven-agents/customization/tools/tool-configuration/tool-interruptions
[tool-sounds]: https://elevenlabs.io/docs/eleven-agents/customization/tools/tool-configuration/tool-call-sounds
[editing-tools]: https://elevenlabs.io/docs/eleven-agents/customization/tools/tool-configuration/editing-tools
[mcp]: https://elevenlabs.io/docs/eleven-agents/customization/tools/mcp
[procedures]: https://elevenlabs.io/docs/eleven-agents/customization/procedures
[free-form]: https://elevenlabs.io/docs/eleven-agents/customization/procedures/free-form-procedures
[structured]: https://elevenlabs.io/docs/eleven-agents/customization/procedures/structured-procedures
[workflows]: https://elevenlabs.io/docs/eleven-agents/customization/agent-workflows
[react]: https://elevenlabs.io/docs/eleven-agents/libraries/react
[js]: https://elevenlabs.io/docs/eleven-agents/libraries/java-script
[ws]: https://elevenlabs.io/docs/eleven-agents/libraries/web-sockets
[chat]: https://elevenlabs.io/docs/eleven-agents/guides/chat-mode
[overrides]: https://elevenlabs.io/docs/eleven-agents/customization/personalization/overrides
[personalization]: https://elevenlabs.io/docs/eleven-agents/customization/personalization
[dynvars]: https://elevenlabs.io/docs/eleven-agents/customization/personalization/dynamic-variables
[token]: https://elevenlabs.io/docs/eleven-agents/api-reference/conversations/get-webrtc-token
[signed-url]: https://elevenlabs.io/docs/eleven-agents/api-reference/conversations/get-signed-url
[auth]: https://elevenlabs.io/docs/eleven-agents/customization/authentication
[c2s]: https://elevenlabs.io/docs/eleven-agents/customization/events/client-to-server-events
[events]: https://elevenlabs.io/docs/eleven-agents/customization/events/client-events
[burst]: https://elevenlabs.io/docs/eleven-agents/guides/burst-pricing
[kb]: https://elevenlabs.io/docs/eleven-agents/customization/knowledge-base
[kb-docs]: https://elevenlabs.io/docs/eleven-agents/customization/knowledge-base/manage-documents
[rag]: https://elevenlabs.io/docs/eleven-agents/customization/knowledge-base/rag
[versioning]: https://elevenlabs.io/docs/eleven-agents/operate/versioning
[users]: https://elevenlabs.io/docs/eleven-agents/operate/users
[users-list]: https://elevenlabs.io/docs/eleven-agents/api-reference/users/list
[privacy]: https://elevenlabs.io/docs/eleven-agents/customization/privacy
[retention]: https://elevenlabs.io/docs/eleven-agents/customization/privacy/retention
[audio-saving]: https://elevenlabs.io/docs/eleven-agents/customization/privacy/audio-saving
[zrm]: https://elevenlabs.io/docs/eleven-agents/customization/privacy/zrm
[hipaa]: https://elevenlabs.io/docs/eleven-agents/legal/hipaa
[disclosure]: https://elevenlabs.io/docs/eleven-agents/legal/disclosure-requirement
[multimodal]: https://elevenlabs.io/docs/eleven-agents/customization/multimodal-input
[conv-delete]: https://elevenlabs.io/docs/eleven-agents/api-reference/conversations/delete
[testing]: https://elevenlabs.io/docs/eleven-agents/customization/agent-testing
[tests-create]: https://elevenlabs.io/docs/eleven-agents/api-reference/tests/create
[run-tests]: https://elevenlabs.io/docs/eleven-agents/api-reference/tests/run-tests
[simulate]: https://elevenlabs.io/docs/eleven-agents/api-reference/agents/simulate-conversation
[cli]: https://elevenlabs.io/docs/eleven-agents/operate/cli
[as-code]: https://elevenlabs.io/docs/eleven-agents/customization/agents-as-code/agents
[env-vars]: https://elevenlabs.io/docs/eleven-agents/integrate/environment-variables
[agents-index]: https://elevenlabs.io/docs/eleven-agents/llms.txt
[channels]: https://elevenlabs.io/docs/eleven-agents/customization/channel-behavior
[queueing]: https://elevenlabs.io/docs/eleven-agents/guides/call-queueing
[models]: https://elevenlabs.io/docs/overview/models
[stt]: https://elevenlabs.io/docs/overview/capabilities/speech-to-text
[v4]: https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4
[lat-method]: https://elevenlabs.io/docs/eleven-api/concepts/latency-methodology
[lat]: https://elevenlabs.io/docs/eleven-api/concepts/latency
[lat-opt]: https://elevenlabs.io/docs/eleven-api/guides/how-to/best-practices/latency-optimization
[residency]: https://elevenlabs.io/docs/overview/administration/data-residency
[zrm-ent]: https://elevenlabs.io/docs/eleven-api/resources/zero-retention-mode
[help-cost]: https://elevenlabs.io/docs/help-center/product/eleven-agents/how-much-does-eleven-agents-cost
[help-langs]: https://elevenlabs.io/docs/help-center/product/eleven-agents/which-languages-can-i-use-with-eleven-agents
[help-limits]: https://elevenlabs.io/docs/help-center/product/eleven-agents/how-many-eleven-agents-requests-can-i-make-and-can-i-increase-it
[help-index]: https://elevenlabs.io/docs/help-center/llms.txt
[cl-1123]: https://elevenlabs.io/docs/changelog/2026/11/23
[cl-1117]: https://elevenlabs.io/docs/changelog/2026/11/17
[cl-1109]: https://elevenlabs.io/docs/changelog/2026/11/9
[cl-1102]: https://elevenlabs.io/docs/changelog/2026/11/2
[cl-1026]: https://elevenlabs.io/docs/changelog/2026/10/26
[npm-react]: https://registry.npmjs.org/@elevenlabs/react
[npm-client]: https://registry.npmjs.org/@elevenlabs/client
[npm-js]: https://registry.npmjs.org/@elevenlabs/elevenlabs-js
[npm-cli]: https://registry.npmjs.org/@elevenlabs/cli
[npm-convai-cli]: https://registry.npmjs.org/@elevenlabs/convai-cli
[npm-agents-cli]: https://registry.npmjs.org/@elevenlabs/agents-cli
[types-src]: https://unpkg.com/@elevenlabs/types@0.31.0/generated/types/asyncapi-types.ts
[client-overrides]: https://unpkg.com/@elevenlabs/client@1.38.0/dist/utils/overrides.js
[client-location]: https://unpkg.com/@elevenlabs/client@1.38.0/dist/utils/location.js
[client-base]: https://unpkg.com/@elevenlabs/client@1.38.0/dist/BaseConversation.js
[react-readme]: https://github.com/elevenlabs/packages/blob/main/packages/react/README.md
[ui-readme]: https://github.com/elevenlabs/ui/blob/1909af6/README.md
[ui-registry]: https://github.com/elevenlabs/ui/tree/1909af6/apps/www/public/r
[pricing]: https://elevenlabs.io/pricing/agents

## What Phase 2 uses

Status key: **Documented** means the docs state it. **Inference** means it follows from documented facts. **At risk** means the docs don't support the need as written, or a setting can defeat it.

### Spec §7.1: voice and chat

| Need | ElevenLabs feature and API | Status |
|---|---|---|
| Voice over WebRTC with a token | `GET /v1/convai/conversation/token` on the server, then `startSession({ conversationToken })` ([token], [react]) | Documented |
| Chat over WebSocket, text-only | `GET /v1/convai/conversation/get-signed-url`, then `startSession({ signedUrl, overrides: { conversation: { textOnly: true } } })`, the documented runtime form ([chat]); enable the `agent_response` event ([signed-url], [chat]). The top-level `textOnly` flag is documented for agents set to text-only ([react]); client 1.38.0 turns either form into the same override (SDK source, [client-base]) | Documented |
| One agent for both modes, text-only override allowed | `platform_settings.overrides.conversation_config_override.conversation.text_only: true` ([overrides], [chat]) | Documented; the two-agent fallback isn't needed |
| Switching modes ends one session and starts the other, carrying recent turns and any open card | `endSession()`, `startSession()`, then `sendContextualUpdate` in `onConnect` ([react], [c2s]) | Inference: no mid-session switch is documented |
| Typing during voice joins the same conversation | `sendUserMessage`; `sendUserActivity` while typing ([c2s], [react]) | Documented; each message is billed on top of minutes ([help-cost]) |
| Talk over the agent, mute the mic, speaker off | the `interruption` client event and per-tool `interruption_mode`; `setMuted` or provider `isMuted`; `setVolume({ volume: 0 })` ([flow], [interruptions], [react]) | Documented |
| 15-minute cap, warning 2 minutes before | `conversation.max_duration_seconds: 900` and `agent.max_conversation_duration_message` ([flow], [create]); the warning is an app timer | Inference: no pre-cap event is documented |
| Typing indicator and streamed reply | `agent_chat_response_part` through `onAgentChatResponsePart` ([events], [react]) | Documented |
| Trace chips | `agent_tool_request`, `agent_tool_response` and the optional full payload ([events]) | Documented |
| Suggestion chips, answer chips, retry, today's chat kept on the phone, the sheet shrinking to a pill | App code; an answer chip sends `sendUserMessage` | Not ElevenLabs |
| Speaker button that reads a chat message aloud | A text-only session sends no audio ([react]). [Inference] Use the text-to-speech API, `POST /v1/text-to-speech/{voice_id}`, through a server route with the same key ([lat-opt]). The app's own read-back (spec §11) can use the same route | Gap: outside the agent session |
| A card saved by tap reaches the agent | `sendContextualUpdate` ([c2s]) | Documented |
| No-key sheet | App code; the credentials route refuses when no key is set | Not ElevenLabs |

### Spec §7.2: tools

| Need | ElevenLabs feature and API | Status |
|---|---|---|
| All tools are client tools, each calling one server route | Client tools with `expects_response: true`, registered with `useConversationClientTool` ([client-tools], [react]) | **At risk** under the docs' own guidance that trusted results belong in webhook tools ([tools]). It holds because the server check decides every save; say so in the plan |
| Each result carries a code-written `say` | Return value passed to the agent; return failures as results, or set `tool_error_handling_mode: "passthrough"` ([react], [create]) | Documented; the error handling is Inference |
| `prepare_entry` takes 1 to 8 items | Array-of-objects parameter schema ([create]) | Documented; the schema has no item-count field, so the route enforces 1 to 8 (Inference) |
| `answer_card` verdicts: yes, change, no, unclear, other | `enum` on the parameter; `allowed_values` adds a server-side guard for LLM-filled values ([create]) | Documented; whether the guard runs for client tools is unconfirmed |
| 8-second timeout on `answer_card`; each tool's timeout fits the tool | `response_timeout_secs: 8` (1 to 120 s) ([create]) | Documented |
| Built-in `language_detection` and `end_call` | `conversation_config.agent.prompt.built_in_tools`; `end_call` must be added explicitly for API-created agents ([lang-detect], [end-call]) | Documented |
| The worker's words come only from SDK user events | `onMessage` with a user source, or `user_transcript` ([react], [events]) | Documented |
| A card opens only when the turn ends with its `say` word for word, judged on final text after `agent_response_correction` | The events exist ([events]). Set `text_normalisation_type: "elevenlabs"`, or have code write numbers in words, and decide `expressive_mode` ([prompting], [expressive]) | **At risk** until the spike measures the rate |
| One open card; quote, echo, number and hash checks; 1.5 s hold; 8 s Undo | App and server code | Not ElevenLabs |
| Golden set as ElevenLabs agent tests | Tool Call tests on a `client` tool with per-parameter exact, regex or LLM checks; `repeat_count` for rates; `agent_responses` read back to check the `say` in code ([testing], [tests-create], [run-tests]) | Documented; nested paths unconfirmed. Don't use the deprecated simulate endpoint ([simulate]) |

### Spec §7.3: procedures

| Need | ElevenLabs feature and API | Status |
|---|---|---|
| Log work and the say rule in the system prompt | `prompt.prompt` with markdown sections ([prompting]) | Documented |
| Nine free-form procedures, each with a trigger | `POST /v1/convai/agents/{agent_id}/branches/{branch_id}/procedures` with `type: "free_form"` ([procedures]) | Documented |
| Loading a procedure costs one more model call | "skips the LLM call that would load it" when preloaded through `start_procedure_ids` ([procedures]). Client 1.38.0 sends that list from `startProcedureIds` once the agent sets `enable_procedure_ids_from_client` ([create], [client-overrides]) | Documented; the SDK side is from source |
| At most five procedures stay loaded | "the five most recently started procedures" ([procedures]) | Documented |
| A structured Say step speaks a variable set by a client tool | Say steps speak fixed text; `{{variable}}` in Say isn't documented ([structured]) | **At risk**: spike |
| Entering a structured procedure costs a model call | "the agent makes a tool call to enter it" ([structured]) | Documented |

### Spec §7.4: guardrails, caps and sync

| Need | ElevenLabs feature and API | Status |
|---|---|---|
| Focus and prompt-injection guardrails on; content guardrail streaming, sexual content only | `guardrails.focus.is_enabled`, `guardrails.prompt_injection.is_enabled`, and `guardrails.content` with `execution_mode: "streaming"` and only `sexual` enabled. In streaming mode the only exit is ending the call ([create], [guardrails]) | Documented; no extra cost |
| 15-minute maximum; turn timeout 10 s | `max_duration_seconds: 900`; `turn.turn_timeout: 10` (1 to 30) ([flow]) | Documented |
| The app ends a quiet voice conversation at 20 s | App timer. ElevenLabs alternative: `turn.silence_end_call_timeout: 20` ([create]) | Documented alternative |
| Daily limits per app and per device | `call_limits.daily_limit` per agent; per device stays in app code ([create]) | Documented |
| Each agent entry keeps the transcript and conversation id | `startSession` resolves "a globally unique conversation ID", and `getId()` returns it; the app stores the transcript it gets from `onMessage`, because retention is kept short ([react]) | Documented |
| `pnpm agent:sync` updates tools by name, writes procedure drafts, publishes, refuses an empty list | SDK `agents.push()` for the agent and its tools ([as-code]); procedure drafts through `PATCH …/procedures/{id}/draft`; publish with `PATCH /v1/convai/agents/{id}?branch_id=…` ([procedures], [free-form]) | Documented; the builder page doesn't cover procedures |
| One publish versions every procedure draft and validates the structured ones | "One request publishes every changed procedure draft on the branch" ([procedures], [structured]) | Documented |
| `pnpm agent:check` reads everything back, procedures one at a time | The agent GET carries procedure metadata only; fetch each procedure; read `GET /v1/convai/llm/list` for tiers and efforts ([procedures], [llm-list]) | Documented |
| Audio saving off; shortest retention | `privacy.record_voice: false`, `privacy.retention_days` (0 has two meanings in the docs); ZRM is Enterprise-only ([update], [retention], [privacy], [zrm-ent]) | Documented, with a conflict |
| (Required by the terms) AI and recording disclosure before any interaction | App screen in first run, before the AgentSheet opens ([disclosure]) | Documented; a gate to add |

### Spec §7.5: context at start

| Need | ElevenLabs feature and API | Status |
|---|---|---|
| Contextual update just after connect (name, pack, state, employers, rates, screen, pending card, language) | `sendContextualUpdate` in `onConnect` ([c2s], [react]) | Documented |
| Today's date in IST | `prompt.timezone: "Asia/Kolkata"`, added "outside the cached prompt prefix" ([dynvars]) | Documented; better than sending the date |
| No prompt variables | Matches "Don't trust dynamic variables the device set" ([client-tools]) | Documented |
| Later updates arrive as "Context update:" lines | `sendContextualUpdate` ([c2s]) | Documented |
| ElevenLabs memory off | No memory feature or switch is documented ([agents-index], [update], [versioning]) | **At risk** only as wording: nothing to configure. `agent:check` should flag any memory field that appears |

### Spec §7.6: agent states

| Need | ElevenLabs feature and API | Status |
|---|---|---|
| SDK callbacks drive the states | `onStatusChange`, `onModeChange`, `onVadScore`, `onMessage`, `onAgentChatResponsePart`, `onDisconnect` ([react]) | Documented |
| Other signals the states use | `getInputVolume` and `getOutputVolume` ([react]); `onAgentToolResponse` and `onGuardrailTriggered` ([events]); `onAgentResponseCorrection` ([cl-1026]); `onIncomingEvent`, which observes "raw server events" ([queueing]). `onInterruption`, `onAgentToolRequest` and the SDK throwing on mute and volume in a text session appear only in the SDK source, as `elevenlabs-agent-states.md` records | Documented in part |
| The full `client_events` list | All 16 of the spec's events are in the 25-value enum ([create]) | Documented |
| Per-tool timeouts, default 20 s | `response_timeout_secs` ([create]) | Documented |
| `max_duration` 900; ElevenLabs' silence end 900 | `max_duration_seconds` (60 to 7,200); `silence_end_call_timeout` (default -1) ([flow], [create]) | Documented |
| Soft timeout off; spelling patience auto | Both are the defaults ([flow], [create]) | Documented |
| Text-only off on the agent, override allowed; language override allowed; detection may switch at any point | `overrides` flags; `only_at_conversation_start: false` ([overrides], [lang-detect]) | Documented; the language page contradicts it ([language]) |
| Busy: close code 4300, queueing and bursting off | Set `queueing_config.enabled: false` and `call_limits.bursting_enabled: false` explicitly ([create]) | **At risk**: 4300 is documented only after a queue timeout ([events]) |
| Endings: `max_duration_exceeded`, `end_call`, a guardrail | `onDisconnect` reason (the types include `max_duration_exceeded`) and `guardrail_triggered` ([types-src], [events]) | Documented in part |

### Spec §6.10, §8 and §11

| Need | ElevenLabs feature and API | Status |
|---|---|---|
| `bar-visualizer` restyled as DayStrip bars driven by the SDK's levels | The component reads a `MediaStream`; rewire it to `getOutputByteFrequencyData()` and `getInputVolume()` ([ui-registry], [react]) | Inference: needs adapting |
| `transcript-viewer` on the read-back card and in first run, and captions that light up as the agent speaks | Needs `audioSrc` plus character alignment; fine for a synthesised clip, not for live WebRTC audio ([ui-registry], [events]) | **At risk** for live voice |
| `voice-button` state model for the mic | `idle`, `recording`, `processing`, `success`, `error` ([ui-registry]) | Documented in the source |
| Base UI style throughout | No Radix imports; registry dependencies install in the project's style; swap `lucide-react` for Phosphor ([ui-registry]) | Inference |
| `claude-opus-5-5` | Listed ([llm]); not under ZRM ([hipaa]); no latency figures | Documented |
| Scribe v3 Live and `eleven_v4_turbo`, set explicitly | Both are API defaults; set them anyway because the language page disagrees ([create], [language]) | Documented |
| Odia | Missing from the SDK's language type; the API takes a string ([types-src], [create]) | **At risk**: spike |
| Spike: can agent tests check tool arguments? | Yes ([testing]) | Settled |
| Spike: list parameters | Arrays of objects are documented ([create]) | Mostly settled |
| Spike: tap to listening, and whether a first message is needed | An empty first message makes the agent wait ([create]) | Open: measure |

### Needs at risk

1. Client tools as the only tools, against the docs' trust guidance ([tools], [client-tools]).
2. The word-for-word `say`: text normalisation, expressive tags, and how Indian-language numbers are written ([prompting], [expressive]).
3. `transcript-viewer` on live voice ([ui-registry], [events]).
4. Odia ([types-src]).
5. The busy close code ([events]).
6. A structured Say speaking a variable ([structured]).
7. The default LLM cascade can answer with a model other than Claude ([cascade]).
8. The disclosure gate is a new screen ([disclosure]).
9. The token's lifetime limits prefetching ([token]).
10. Whether chat runs on the Free plan ([chat], [pricing]).

### Fastest setup for Daymark

1. **TTS:** `eleven_v4_turbo`, about 100 ms and covering Hindi and Tamil. Flash v2.5 has the same published median at lower quality, so it buys nothing on paper ([lat-method], [lat-opt]). Use a default, synthetic or instant-clone voice, not a professional clone ([lat-opt]).
2. **Numbers in `say`:** have code write numbers as words in the worker's language. Then the default `system_prompt` normaliser has nothing to rewrite and adds no latency, while `elevenlabs` would add "minor latency" ([prompting]). [Inference] If `say` keeps digits, use `elevenlabs` and accept the small cost.
3. **ASR:** keep `scribe_v3_live`, the default. No faster agent option has a published figure ([create], [lat-method]).
4. **LLM:**
   - Opus 5.5 at the lowest reasoning effort it supports, with the reasoning summary off and `service_tier: "fast"` if the model lists it ([llm], [create], [llm-list]). If turns are still slow, Sonnet 5.5.
   - Set `backup_llm_config` to `override` with Claude models only ([cascade]). Leave `cascade_timeout_seconds` at 4 until the spike has measured Opus 5.5's time to first token. [Inference] A lower value can push ordinary slow turns to the backup, which drops Opus for that turn and pays for two generations (12.6).
   - Keep the prompt under 2,000 tokens, keep values that change out of it, and set `prompt.timezone` ([prompting], [dynvars]).
5. **Turn-taking:**
   - `turn_eagerness: "eager"` and `speculative_turn: true` ([flow], [create]). Test the cost, and check whether eager cuts off workers who pause mid-amount.
   - Keep `spelling_patience: "auto"` for amounts ([create]).
   - Enable the `interruption` client event ([flow]).
6. **Tools:**
   - `execution_mode: "immediate"` and `pre_tool_speech: "off"` on fast routes such as `prepare_*` and `answer_card`, so the agent doesn't pad with speech ([create]).
   - Keep the routes close to the user and quick. [Inference] Each call adds an LLM generation and two network hops.
7. **Procedures:**
   - Keep the log-work path in the system prompt and stay with free-form procedures. Every structured procedure costs a tool call to enter ([structured], [procedures]).
   - Preload the procedure the current screen needs, such as Board pack, through `startProcedureIds`. A preloaded procedure skips "the LLM call that would load it" ([procedures]), and client 1.38.0 sends the list (SDK source, [client-overrides]).
   - That needs `enable_procedure_ids_from_client: true` on the agent, which also lets any client choose which of the agent's procedures are available ([create]). [Inference] That is acceptable for Daymark, because no save depends on a procedure: code checks every card.
8. **Guardrails:** streaming only. Blocking adds 200 to 500 ms ([guardrails]).
9. **Knowledge base:** none, or a small `prompt`-mode document. RAG adds about 250 ms ([rag]).
10. **Session start:**
    - Ask for the microphone during first run ([react]).
    - Fetch the signed URL for chat as the sheet opens, since it is valid for 15 minutes ([auth]).
    - Fetch the voice token on tap until its lifetime is known ([token]).
    - Keep the first message short, or empty with `initial_wait_time` set ([create]).
    - Try `webRtc: { waitForAgent: false }` in the spike ([cl-1123]).
11. **Region:** leave `serverLocation` at its default. In client 1.38.0, `"global"` and `"us"` resolve to the same hosts (SDK source, [client-location]). The only regional figures are for Flash over the TTS API, not agent sessions: 150 to 200 ms to first byte from South Asia and North East Asia, against 100 to 150 ms from North America, Europe and South East Asia ([lat-opt]). Measure tap to first audio from India on the test phone.
12. **Capacity:** bursting off, because burst calls are deprioritised and "may experience higher latency" ([burst], [pricing]). Don't pre-connect sessions: they bill on connection time and hold a concurrency slot ([help-cost], [chat]).
