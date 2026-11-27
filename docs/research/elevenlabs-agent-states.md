# ElevenLabs Agents: SDK states, API and agent settings

Checked on 27 Nov 2026. This note covers what the browser SDK signals, the hook API, and the agent settings needed to run one agent in two modes: voice over WebRTC and text-only over WebSocket. It records only what is new or different from `voice-layer.md`, `stack-decision.md`, `round2-provider-checks.md` and the "ElevenLabs UI, full catalogue" section of `ui-components-by-screen.md`.

## Method

- SDK source: `npm view` for `@elevenlabs/react` and `@elevenlabs/client`, then `npm pack` of `@elevenlabs/react@1.24.0`, `@elevenlabs/client@1.38.0` and `@elevenlabs/types@0.31.0`, each extracted into an empty folder. I read the `.d.ts` files and the compiled `dist/*.js` as text. Nothing from the packages was run.
- Agent settings schema: the generated types in `@elevenlabs/elevenlabs-js@2.80.0` (published 24 Nov 2026). Field descriptions come from `api/types/*.d.ts` and snake_case wire names from `serialization/types/*.js`.
- Docs: six pages plus the docs index ([agents index](https://elevenlabs.io/docs/eleven-agents/llms.txt)), fetched on 27 Nov 2026 with a tool that summarises each page. Quoted wording is as that tool extracted it, so check a quote on the page before reusing it in public material. Pages: [guardrails](https://elevenlabs.io/docs/eleven-agents/best-practices/guardrails.md), [conversation flow](https://elevenlabs.io/docs/eleven-agents/customization/conversation-flow.md), [client events](https://elevenlabs.io/docs/eleven-agents/customization/events/client-events.md), [chat mode](https://elevenlabs.io/docs/eleven-agents/guides/chat-mode.md), [tool interruptions](https://elevenlabs.io/docs/eleven-agents/customization/tools/tool-configuration/tool-interruptions.md), and the [create agent API reference](https://elevenlabs.io/docs/eleven-agents/api-reference/agents/create.md) (first 100,000 of 228,086 characters). Later the same day I read the [language detection](https://elevenlabs.io/docs/eleven-agents/customization/tools/system-tools/language-detection) and [language](https://elevenlabs.io/docs/eleven-agents/customization/voice/customization/language) pages from search-result extracts only.
- ElevenLabs UI: `main` of `github.com/elevenlabs/ui` through the GitHub API (latest commit and file tree), then `apps/www/registry.json` and every component source at that commit from raw.githubusercontent.com. The sources were saved as text and searched for imports, `<canvas>`, three.js and state props.
- Not done: no agent was created or called, no ElevenLabs account or MCP tool was used, and nothing was timed.

Source tags used below:

| Tag | Meaning |
|---|---|
| R | `@elevenlabs/react@1.24.0`, path under `dist/` |
| C | `@elevenlabs/client@1.38.0`, path under `dist/` |
| T | `@elevenlabs/types@0.31.0`, `generated/types/asyncapi-types.ts` |
| S | `@elevenlabs/elevenlabs-js@2.80.0`, `api/types/` or `serialization/types/` |
| D | a docs page, named in the row |
| UI | `elevenlabs/ui` at commit `1909af6` |

## What changed since the earlier notes

1. The React SDK is now a provider plus hooks. `useConversation` still exists, but it and every other hook throw outside `<ConversationProvider>` (R `conversation/*.js`). Code written for the old standalone hook breaks.
2. The SDK has 33 callbacks, not the 8 that `round2-provider-checks.md` listed from the docs (C `types.d.ts`, `CALLBACK_KEYS`). Text streaming, tool start and end, interruption, VAD score, guardrail and context usage each have one.
3. Three UI states have no signal: reconnecting, the agent thinking, and the agent waiting for the user. They can only be derived or left out.
4. The tentative user transcript exists on the wire but has no callback. It reaches the app only through `onDebug` or `onIncomingEvent`.
5. One agent can serve both modes, and a first-party ElevenLabs UI block does it. The agent must allow the `text_only` override.
6. The ElevenLabs UI repo has had no commits since 16 Nov, so there are no new components. Two corrections to the catalogue: `matrix` draws SVG, not canvas, and the orb and the bar visualizer use different state words.
7. When the `language_detection` system tool switches language, no event tells the browser which language, unless the agent sends `agent_tool_response_full_payload`. Even then the code is inside a string that no client type describes (section 5, language switching).

## 1. SDK at the latest version

### Versions

| Package | Latest | Published | Peer dependencies | Dependencies |
|---|---|---|---|---|
| `@elevenlabs/react` | 1.24.0 | 23 Nov 2026 | `react >=16.8.0` | `@elevenlabs/client`, pinned to exactly `1.38.0` |
| `@elevenlabs/client` | 1.38.0 | 23 Nov 2026 | none | `livekit-client ^2.21.0`, `@elevenlabs/types 0.31.0` |

The versions match `round2-provider-checks.md`. React 19 is inside the peer range, and the package builds and tests against `react` and `react-dom` 19.2.8 with `@types/react ^19.2.18` (its `devDependencies`). React 19.3.1 is in range but untested here. The `next` dist-tag on both packages points at `1.0.0-rc.1`, an old prerelease, so ignore it.

### API shape

From R `index.d.ts`.

| Export | What it is |
|---|---|
| `ConversationProvider` | Holds the session. Its props are every option in the options table plus `isMuted` and `onMutedChange`, and they act as defaults for `startSession` |
| `useConversationControls()` | Stable action functions. Its doc comment says they "will never cause re-renders" |
| `useConversationStatus()` | `{ status, message }` |
| `useConversationMode()` | `{ mode, isSpeaking, isListening }` |
| `useConversationInput()` | `{ isMuted, setMuted }` |
| `useConversationFeedback()` | `{ canSendFeedback, sendFeedback }` |
| `useConversationClientTool(name, handler)` | Registers one client tool while the component is mounted |
| `useRawConversation()` | The underlying client `Conversation`, or `null` |
| `useConversation(props?)` | Everything above in one object. Its doc comment calls it "Less performant", because any change re-renders the caller |
| `useScribe` | Scribe speech-to-text hook, not part of agents |
| everything from `@elevenlabs/client` | Re-exported |
| `@elevenlabs/react/experimental` | `enableAvatarVideo`, `useAvatarVideoTrack` |

`useRawConversationRef` and `useRegisterCallbacks` are declared in `ConversationContext.d.ts` but the package index does not export them.

Provider behaviour, from R `conversation/ConversationProvider.js`:

- `startSession()` returns nothing, and it does nothing while a session is live or starting.
- `endSession()` drops the session from React state at once, before the server confirms.
- Unmounting the provider ends the session.
- A failed start reaches the app as `onError`, so the hook status becomes `"error"`. The client itself only reports `"disconnected"` and rejects.

### Returned fields and methods

| Field or method | Type | Source | Notes |
|---|---|---|---|
| `status` | `"disconnected" \| "connecting" \| "connected" \| "error"` | R `useConversation.d.ts`, `ConversationStatus.js` | Not the client's union, which has `"disconnecting"` and no `"error"`. The hook reports `"disconnecting"` as `"disconnected"` |
| `message` | `string \| undefined` | R `ConversationStatus.d.ts` | Last error message, cleared on the next status change |
| `mode`, `isSpeaking`, `isListening` | `"speaking" \| "listening"`, booleans | R `ConversationMode.js` | Reset to `"listening"` on disconnect |
| `isMuted`, `setMuted(bool)` | | R `ConversationInput.d.ts` | Replace `micMuted`. `useConversation({ micMuted })` is still accepted as a prop |
| `canSendFeedback`, `sendFeedback(like: boolean \| null, eventId?)` | | R `ConversationFeedback.d.ts`, C `BaseConversation.js` | True only while connected. Without `eventId` it rates the latest agent event |
| `startSession(options?)`, `endSession()` | `void` | R `ConversationControls.d.ts`, `ConversationProvider.js` | See provider behaviour |
| `sendUserMessage(text)` | | R `ConversationControls.d.ts`, C `BaseConversation.js` | Sends `user_message` |
| `sendContextualUpdate(text, { contextId? })` | | same | Sends `contextual_update` |
| `sendUserActivity()` | | same | Sends `user_activity`, throttled to once a second |
| `sendMultimodalMessage({ text?, fileIds? })`, `uploadFile(blob)` | | same | File input. `fileId` is deprecated |
| `sendMCPToolApprovalResult(toolCallId, approved)` | | same | MCP only |
| `getId()` | `string` | same | The conversation id |
| `getInputVolume()`, `getOutputVolume()` | `number`, 0 to 1 | R `ConversationControls.d.ts`, C `VoiceConversation.js`, `TextConversation.js` | Text sessions return 0 |
| `getInputByteFrequencyData()`, `getOutputByteFrequencyData()` | `Uint8Array` | same | 1,024 bins of 0 to 255, weighted to 100 to 8,000 Hz. Text sessions return an empty array |
| `setVolume({ volume })` | | same | Throws in a text session |
| `changeInputDevice({ inputDeviceId?, preferHeadphonesForIosDevices?, format?, sampleRate? })`, `changeOutputDevice({ outputDeviceId?, format?, sampleRate? })` | `Promise<void>` | R `ConversationControls.d.ts`, C `VoiceConversation.d.ts` | Voice sessions |

In a text session, `TextConversation.setMicMuted()` and `setVolume()` throw "not supported in text conversations" (C `TextConversation.js`). The React layer calls them without checking the session type, from the provider's `isMuted` prop (R `ConversationInput.js`) and from `useConversation`'s `micMuted` and `volume` props (R `useConversation.js`). Leave those props unset while a text session runs.

### Options

`HookOptions` (R `conversation/types.d.ts`) combines the client's session config, callbacks, client tools, input, output, worklet and format options, plus `serverLocation`.

| Option | Values and default | Source | Notes |
|---|---|---|---|
| `agentId`, `signedUrl` or `conversationToken` | one of them | C `utils/BaseConnection.d.ts` | A signed URL is WebSocket only and a conversation token is WebRTC only |
| `connectionType` | `"websocket" \| "webrtc"` | C `utils/ConnectionFactory.js` | If unset: a token means WebRTC, a signed URL means WebSocket, otherwise `textOnly ? "websocket" : "webrtc"` |
| `textOnly` | boolean | C `BaseConversation.js`, `utils/overrides.js` | Copied into `overrides.conversation.textOnly` and sent as an override. A conflicting value in `overrides` is ignored with a console warning |
| `overrides.agent` | `prompt` (`prompt`, `llm`, `reasoning_effort`, `tool_ids`, `tool_ids_strict`, `native_mcp_server_ids`, `knowledge_base`), `firstMessage`, `language`, `maxConversationDurationMessage` | C `utils/BaseConnection.d.ts`, T | `language` is a union of 72 codes. Of the Indian languages it has `hi`, `ta`, `bn`, `mr`, `gu`, `kn`, `ml`, `te`, `pa`, `ur`, `ne`, `as` and `sd`. Odia (`or`) is not in it |
| `overrides.tts` | `voiceId`, `modelId`, `speed`, `stability`, `similarityBoost`, `cloneStrength`, `pronunciationDictionaryLocators`, `supportedVoices` | same | `modelId` suggests `eleven_turbo_v2`, `eleven_turbo_v2_5`, `eleven_flash_v2`, `eleven_flash_v2_5`, `eleven_multilingual_v2`, `eleven_v3_conversational`, `eleven_v4` and `eleven_v4_turbo`, and accepts any string |
| `overrides.asr.keywords` | `string[]` | same | ASR boost words for this session |
| `overrides.conversation` | `textOnly`, `maxDurationSeconds` | same | |
| `overrides.turn` | `softTimeoutConfig.message`, `softTimeoutConfig.additionalSoftTimeoutMessages`, `noisyEnvironmentMessage` | same | |
| `dynamicVariables`, `userId`, `customLlmExtraBody` | | same | |
| `branchId`, `environment`, `startingWorkflowNodeId`, `procedureIds`, `startProcedureIds` | | same | An empty `procedureIds` disables all of the agent's procedures |
| `toolMockConfig` | `mockingStrategy` `"none"` (default), `"all"` or `"selected"`; `mockedToolNames`; `fallbackStrategy` `"raise_error"` (default) or `"call_real_tool"` | same | For tests |
| `useWakeLock` | default `true` | C `platform/web/VoiceSessionSetup.js` | Voice sessions request a screen wake lock and ask again when the page becomes visible. Text sessions never ask for one |
| `connectionDelay` | `{ default, android?, ios? }` | C `utils/BaseConnection.d.ts` | Per-platform wait before connecting |
| `stripAudioTags` | default `false` | same | Removes tags such as `[laughs]` from agent text. Stripped text no longer lines up with alignment timings |
| `webRtc` | `iceTransportPolicy` `"all"` (default) or `"relay"`, `singlePeerConnection`, `waitForAgent` (default `true`) | same | |
| `origin`, `authorization`, `livekitUrl`, `serverLocation` | | same, R `ConversationProvider.js` | `serverLocation` sets both hosts |
| `persistentSession` | `true` or `{ token }` | C `utils/BaseConnection.d.ts` | Experimental. Text and WebSocket only; the token arrives in `onConversationMetadata` |
| `orchestrator` | | same | Experimental self-hosted orchestrator |
| `inputDeviceId`, `preferHeadphonesForIosDevices`, `inputChunkDurationMs` | chunk default 25 ms, WebSocket only | C `InputController.d.ts` | |
| `outputDeviceId` | | C `OutputController.d.ts` | |
| `format`, `sampleRate` | `"pcm" \| "ulaw"`, number | C `utils/BaseConnection.d.ts` | |
| `workletPaths`, `libsampleratePath` | | C `BaseConversation.d.ts` | Self-host the audio worklets to keep `blob:` and `data:` out of the CSP |
| `onConversationCreated(conversation)` | | same | Lifecycle hook |
| `clientTools` | `Record<string, (params) => string \| number \| void \| Promise<...>>` | same | See client tools below |

### Callbacks

All 33 keys of `CALLBACK_KEYS`. Signatures from C `types.d.ts`, payload shapes from T, dispatch from the file in the Source column.

| Callback | Payload | Source | Fires when |
|---|---|---|---|
| `onConnect` | `{ conversationId }` | C `BaseConversation.js` | Session is up |
| `onDisconnect` | `{ reason: "user" }`, `{ reason: "agent", context?, closeCode?, closeReason? }` or `{ reason: "error", message, context: { type, reason?, code? }, closeCode?, closeReason? }` | C `BaseConversation.js`, `utils/WebSocketConnection.js`, `utils/WebRTCConnection.js` | Session ended. See the "ended, and why" table |
| `onError` | `(message, context?)` | C `BaseConversation.js`, `VoiceConversation.js`; R `ConversationProvider.js` | A client tool threw, an unknown client tool came in with no `onUnhandledClientToolCall`, the server sent an `error` event, muting failed, or a start failed |
| `onStatusChange` | `{ status }`: `"connecting"`, `"connected"`, `"disconnecting"` or `"disconnected"` | C `BaseConversation.js` | |
| `onModeChange` | `{ mode: "speaking" \| "listening" }` | C `VoiceConversation.js`, `utils/WebRTCConnection.js`, `TextConversation.js` | See the state table. Text sessions get one `"listening"` at start |
| `onMessage` | `{ message, event_id, role: "user" \| "agent", source: "user" \| "ai", response_id?, attachments? }` | C `BaseConversation.js` | Final user transcript (`role: "user"`) or complete agent reply (`role: "agent"`). `source` is deprecated in favour of `role`. `response_id` and `attachments` come only on agent messages |
| `onAgentChatResponsePart` | `{ text, type: "start" \| "delta" \| "stop", event_id, response_id? }` | same | Agent text as it is generated |
| `onAgentResponseCorrection` | `{ original_agent_response, corrected_agent_response, event_id, response_id? }` | same | Agent text cut short by an interruption |
| `onInterruption` | `{ event_id }` | same | The user interrupted |
| `onAudio` | base64 string | C `VoiceConversation.js` | Each agent audio event that carries audio bytes |
| `onAudioAlignment` | `{ chars, char_start_times_ms, char_durations_ms }` | same | An audio event carries alignment |
| `onAudioAlignmentPlayback` | `{ event_id, alignment }` | same | A chunk starts playing. "Not called on WebRTC" (C `types.d.ts`) |
| `onVadScore` | `{ vadScore }` | C `BaseConversation.js` | The server's probability, 0 to 1, that the user is speaking |
| `onAgentToolRequest` | `{ tool_name, tool_call_id, tool_type, event_id }` | same | The agent starts a tool |
| `onAgentToolResponse` | `{ tool_name, tool_call_id, tool_type, is_error, is_called, event_id }`, or the full-payload form with `full_tool_result`, `truncated?` and `is_blocked?` | same | A tool finished. A `tool_name` of `end_call` also makes the SDK end the session |
| `onUnhandledClientToolCall` | `{ tool_name, tool_call_id, parameters, event_id }` | same | The agent called a client tool the page has not registered. The SDK has already sent an error result |
| `onMCPToolCall` | `state` `"loading"`, `"awaiting_approval"`, `"success"` or `"failure"`, with tool fields | same | MCP tools |
| `onMCPConnectionStatus` | `{ integrations: [{ integration_id, integration_type, is_connected, tool_count }] }` | same | |
| `onConversationMetadata` | `{ conversation_id, agent_output_audio_format, user_input_audio_format, persistent_session_token? }` | same | Start of the session |
| `onAsrInitiationMetadata` | untyped object | same | |
| `onConversationHistory` | `{ conversation_id, rows, truncated? }` | same | Experimental, for resumed persistent sessions |
| `onAgentReasoningResponsePart` | `{ text, type, event_id }` | same | Experimental reasoning-summary stream |
| `onRichContent` | `{ rich_content_id, component, props, event_id }` | same | Experimental |
| `onGuardrailTriggered` | none | same | A guardrail ended the conversation |
| `onAgentTyping` | `{ is_typing, duration_ms? }` | same | Trigger not documented in anything I read |
| `onExternalAgentConnected`, `onExternalAgentDisconnected` | none | same | Not documented in anything I read |
| `onPing` | `{ event_id, ping_ms? }` | same | Every ping. The SDK replies on its own, and `ping_ms` is an estimated latency |
| `onContextUsage` | `{ event_id, model, context_tokens, context_limit_tokens }` | same | After each completed agent turn |
| `onCanSendFeedbackChange` | `{ canSendFeedback }` | same | |
| `onDebug` | any | same | `internal_tentative_agent_response` arrives here as `{ type: "tentative_agent_response", response }`, and so does every incoming event type the SDK has no case for |
| `onIncomingEvent`, `onOutgoingEvent` | raw event | same | Every event received or sent |

Five event types exist on the wire but have no case in the dispatch switch, so they reach only `onDebug` and `onIncomingEvent`: `tentative_user_transcript`, `agent_response_complete`, `agent_response_metadata`, `internal_turn_probability` and `queue_status` (C `BaseConversation.js`; names from T, S `ClientEvent.d.ts` and D client events).

### Client tools

- The handler receives the tool's `parameters`. A returned object is sent as JSON, `undefined` is sent as `"Client tool execution successful."`, and a throw is sent with `is_error: true` and also raised through `onError` (C `BaseConversation.js`).
- A handled client tool fires no callback. The app knows a tool is running because its own handler was called.
- `useConversationClientTool(name, handler)` registers a tool per component and always calls the latest closure. If the same name is also in the `clientTools` option, `startSession` throws while it builds the tool list (R `ConversationClientTools.d.ts`).

## 2. UI state table

"Derived" means no event marks the state, so the app has to infer it from the events around it. The client_events column says whether the agent's `conversation_config.conversation.client_events` list must contain the event. "Unknown default" means the docs do not say whether a new agent has it, so list it explicitly.

| UI state | Enters on | Leaves on | client_events | Source |
|---|---|---|---|---|
| Connecting | `onStatusChange` `"connecting"`, hook `status === "connecting"`. In voice it fires before the setup step that handles the wake lock and microphone permission, so it also covers the browser's permission prompt | `onConnect`, or a failed start (hook `status` becomes `"error"`) | not needed | C `TextConversation.js`, `VoiceConversation.js`; R `ConversationProvider.js` |
| Listening (agent waits for the worker) | No signal of its own. Closest is `agent_response_complete`, which "Fires when the agent has finished its response, including any pending tool calls" (D client events), seen only through `onIncomingEvent`. After it the agent speaks again only on new input or a turn timeout | the worker speaking, or a typed message | `agent_response_complete`: yes (D) | C `BaseConversation.js` default branch |
| Worker speaking | No signal of its own. Derive it from `onVadScore` crossing a threshold you choose, or from `tentative_user_transcript` through `onIncomingEvent`. The local level from `getInputVolume()` also rises for site noise | `onMessage` with `role: "user"` (the final transcript) | `vad_score`, `tentative_user_transcript`: unknown default | C `BaseConversation.js`; T |
| Thinking | Derived. Starts at `onMessage` `role: "user"` in voice, or at your own `sendUserMessage` call in text | first of `onAgentChatResponsePart` `"start"`, `onModeChange` `"speaking"`, `onAgentToolRequest`, a client tool handler call, or `onMessage` `role: "agent"` | as for those events | C `BaseConversation.js` |
| Tool running | `onAgentToolRequest`; for a client tool, your handler starting; for MCP, `onMCPToolCall` with `state: "loading"` | `onAgentToolResponse` (`is_error`, `is_called`); the handler returning; MCP `"success"` or `"failure"` | `agent_tool_request`, `agent_tool_response`: unknown default | C `BaseConversation.js`; T |
| Agent speaking (voice) | `onModeChange` `"speaking"` | `onModeChange` `"listening"` | `audio`: unknown default. The WebRTC active-speaker path needs no entry | C `VoiceConversation.js`, `utils/WebRTCConnection.js` |
| Interrupted | `onInterruption` `{ event_id }`. The SDK also sets mode to `"listening"` and fades out queued audio, and `onAgentResponseCorrection` then gives the cut text | No event. It is a moment, followed by the worker speaking | `interruption`: yes, and listing it is also what turns interruptions on (D conversation flow) | C `VoiceConversation.js`, `BaseConversation.js` |
| Text streaming | `onAgentChatResponsePart` `type: "start"`, then `"delta"` parts | `type: "stop"`, then `onMessage` `role: "agent"` with the same `response_id` | text-only: always sent; voice: yes (D client events) | C `BaseConversation.js`; D |
| Ready for typing | `onConnect` in a text session. `sendUserMessage` works whenever the session is connected | `onDisconnect` | not needed | C `TextConversation.js` |
| Reconnecting | No signal. The WebRTC path acts only once LiveKit reaches `Disconnected`, and the WebSocket path ends the session when the socket closes | | | C `utils/WebRTCConnection.js`, `utils/WebSocketConnection.js` |
| Dropped | `onDisconnect` with `reason: "error"` (see the next table) | terminal | not needed | same |
| Ended, and why | `onDisconnect` with the payloads in the next table; hook `status` becomes `"disconnected"` | terminal | `agent_tool_response` for the `end_call` payload; `guardrail_triggered` for `onGuardrailTriggered` | C `BaseConversation.js` and both connections |
| Error | `onError(message, context)`; hook `status` becomes `"error"` | the next `onStatusChange` | not needed | R `ConversationStatus.js` |

How `mode` is set on each transport:

- WebSocket voice: `"speaking"` on every agent audio event, and `"listening"` when the playback worklet reports its queue finished (C `VoiceConversation.js`).
- WebRTC voice: `"speaking"` on every agent audio event that arrives over the data channel, and whenever LiveKit's `ActiveSpeakersChanged` lists the agent first. `"listening"` when it lists anyone else or no one (C `utils/WebRTCConnection.js`).
- Both: `"listening"` on an interruption.
- Text: set to `"listening"` once at start and never changed (C `TextConversation.js`), so `isSpeaking` is never true in a text session.
- `"listening"` only means the agent's audio is not playing. It also covers thinking and tool runs.
- If a soft-timeout filler is on, its audio would switch mode to `"speaking"` while the model is still working [Inference].

Ended, and why (`onDisconnect` payloads):

| Payload | Cause | Source |
|---|---|---|
| `{ reason: "user" }` | The app called `endSession()` | C `BaseConversation.js` |
| `{ reason: "agent", context: { type: "end_call", reason: "Agent ended the call" } }` | An `agent_tool_response` for the `end_call` system tool | C `BaseConversation.js` |
| `{ reason: "error", message, context: { type: "max_duration_exceeded" } }` | A server `error` event with `error_type: "max_duration_exceeded"`. It does not reach `onError` | C `BaseConversation.js` |
| `{ reason: "agent", context, closeCode: 1000, closeReason }` | The server closed the WebSocket normally | C `utils/WebSocketConnection.js` |
| `{ reason: "error", message, context, closeCode, closeReason }` | The WebSocket closed with any other code. `message` is the close reason or "The connection was closed by the server." A socket error gives "The connection was closed due to a socket error." | same |
| `{ reason: "agent", context: { type: "close", reason } }` | The WebRTC room was closed on purpose (client initiated, participant removed, room deleted, room closed), or the agent left while the room stayed connected | C `utils/WebRTCConnection.js` |
| `{ reason: "error", message: "LiveKit room disconnected: ...", context: { type: "close" } }`, or `message: "LiveKit connection state changed to ..."` with `context: { type: "connection_state_changed" }` | WebRTC dropped | same |

No payload in the SDK source tells a silence-timeout hang-up or a guardrail end apart from other server closes. For a guardrail end, `onGuardrailTriggered` fires first if `guardrail_triggered` is in `client_events` (D client events).

Two points about the error state, from R `ConversationStatus.js`:

- Any `onError` sets the hook `status` to `"error"`, including a client tool that threw or a server error, while the session stays connected. So `status === "connected"` can be false in the middle of a call. Use `onDisconnect` to know a session ended.
- The error message clears on the next status change, not when the problem goes away.

## 3. The user transcript in voice mode

| Question | Answer | Source |
|---|---|---|
| Does the browser get the final ASR text? | Yes. Each `user_transcript` event becomes `onMessage({ role: "user", source: "user", message, event_id })`. The docs describe it as "finalized speech-to-text results" and "complete user utterances" | C `BaseConversation.js` (`handleUserTranscript`); D client events |
| How soon, relative to the agent's answer? | Not measured. The docs' sequence diagram puts `user_transcript` before the agent's audio and `agent_response`, and says `agent_response` "usually arrives after the message's audio has already started streaming". On WebRTC the events travel on the LiveKit data channel and the agent's voice on a separate audio track, so nothing in the SDK orders the transcript against the start of playback | D client events; C `utils/WebRTCConnection.js` |
| Devanagari or romanised Hindi? | Nothing I read settles it. The agent's ASR provider is one of `scribe_realtime`, `scribe_v2_turbo`, `scribe_v3_live` or `scribe_v3_live_medical` (S `AsrProvider.d.ts`). `agent.hinglish_mode` (default `false`) only makes the agent's replies mix in English words "in Hindi, Malayalam, Telugu, or Kannada" (S `AgentConfig.d.ts`), and says nothing about transcripts | S |
| Is there a tentative or partial user transcript? | On the wire, yes: `tentative_user_transcript`, shaped `{ tentative_user_transcription_event: { user_transcript, event_id } }` (T) and listed among the `client_events` values (S `ClientEvent.d.ts`). The SDK has no callback for it, so read it in `onIncomingEvent`. The client events docs page does not describe it | C `BaseConversation.js` |

`internal_tentative_agent_response` is a different event: a draft of the agent's reply, which reaches `onDebug` as `{ type: "tentative_agent_response", response }`.

## 4. Voice and text on one agent

| Question | Answer | Source |
|---|---|---|
| Can one agent serve both? | Yes. Start voice with `connectionType: "webrtc"` and text with `textOnly: true` and `connectionType: "websocket"`, on the same `agentId`. With `connectionType` left out, the SDK makes the same split from `textOnly`. ElevenLabs' own `voice-chat-01` block does this: `connectionType: textOnly ? "websocket" : "webrtc"` with `overrides.conversation.textOnly` | C `utils/ConnectionFactory.js`; UI `voice-chat-01/page.tsx` |
| Which agent setting allows it? | Keep `conversation_config.conversation.text_only` at its default `false`. Set to `true`, it makes text-only "the default for every conversation with that agent". Allow the override with `platform_settings.overrides.conversation_config_override.conversation.text_only: true`, which the dashboard has under the Security tab. The path is assembled from the server SDK's types: `AgentPlatformSettingsRequestModel.overrides`, then `ConversationInitiationClientDataConfigInput.conversationConfigOverride`, then `ConversationConfigClientOverrideConfigInput.conversation`, then `ConversationConfigOverrideConfig.textOnly`, described as "Whether to allow overriding the text_only field." | D chat mode; D create agent; S |
| Does the top-level `textOnly` option need that permission? | Yes. The client copies it into `overrides.conversation.textOnly` and sends it as `conversation_config_override.conversation.text_only`. An explicit `textOnly: false` on a voice start is sent too, so leave it unset for voice | C `BaseConversation.js`, `utils/overrides.js` |
| Other overrides | Each needs its own switch. `voice-chat-01` also sends `agent.firstMessage: ""` for text sessions. The same permission object has switches for `max_duration_seconds`, `turn.soft_timeout_config.message`, `turn.soft_timeout_config.additional_soft_timeout_messages` and `turn.noisy_environment_message` | UI `voice-chat-01/page.tsx`; S `ConversationConfigOverrideConfig.d.ts`, `TurnConfigOverrideConfig.d.ts`, `SoftTimeoutConfigOverrideConfig.d.ts` |
| How is text-only billed? | The schema describes `text_only` as "If enabled audio will not be processed and only text will be used, use to avoid audio pricing." The chat mode page says nothing about price. The per-message price and LLM pass-through recorded in `round2-provider-checks.md` were not re-checked | S `ConversationConfigInput.d.ts`; D chat mode |
| Concurrency (new detail) | Chat-only sessions use "a dedicated concurrency pool, independent of voice conversation limits", after being "checked against your total concurrency limit during the handshake process". Per plan, voice then chat-only: Free 4 and 100, Starter 6 and 150, Creator 10 and 250, Pro 20 and 500, Scale and Business 30 and 750 | D chat mode |

In a text session, do not pass `isMuted`, `micMuted` or `volume`, because the React layer calls methods that throw (section 1).

## 5. Agent settings

Wire names come from S `serialization/types/*.js`, defaults from D create agent unless marked, and ranges from D conversation flow.

### Turn taking and timeouts (`conversation_config.turn`)

| Field | Values | Default | What it does |
|---|---|---|---|
| `turn_timeout` | seconds, 1 to 30 | 7 | "Maximum wait time for the user's reply before re-engaging the user". This is the "are you still there" behaviour |
| `initial_wait_time` | seconds | not listed | How long to wait for the user to speak first when `first_message` is empty. "If not set, uses the regular turn_timeout." (S) |
| `silence_end_call_timeout` | seconds | -1 | "Maximum wait time since the user last spoke before terminating the call". Range not found. -1 presumably means off [Inference] |
| `soft_timeout_config.timeout_seconds` | 0.5 to 8.0, recommended 3.0 | -1 (off) | Speaks a filler while the LLM is slow. It is about slow generation, not about the user being silent |
| `soft_timeout_config.message` | 1 to 200 characters | "Hhmmmm...yeah." (D) | The filler line |
| `soft_timeout_config.additional_soft_timeout_messages` | `string[]` | | Fillers for later timeouts in the same generation |
| `soft_timeout_config.use_llm_generated_message` | boolean | `false` (D) | A small LLM writes the filler. The static message is still required |
| `soft_timeout_config.max_soft_timeouts_per_generation` | number | 1 | The docs say the soft timeout "triggers only once per turn", which matches the default |
| `soft_timeout_config.randomize_fillers`, `pause_after_filler`, `llm_generated_message_prompt_override`, `disable_until_first_user_message` | | | Filler details (S) |
| `turn_eagerness` | `patient`, `normal`, `eager` | `normal` | |
| `spelling_patience` | `auto`, `off` | | Waits longer while numbers and names are spelled out (S) |
| `speculative_turn` | boolean | | Starts the LLM during silence before the turn is certain. "May increase LLM costs." (S) |
| `retranscribe_on_turn_timeout` | boolean | | Re-transcribes at turn timeout when VAD heard no speech. "Disables silence discount billing" while on (S) |
| `turn_model` | `turn_v2`, `turn_v3` | | (S) |
| `noisy_environment_detection`, `noisy_environment_message` | boolean, string | | The agent asks the user to move somewhere quieter (S) |

### Max duration

`conversation_config.conversation.max_duration_seconds` takes 60 to 7,200 and defaults to 600 (D conversation flow). The closing line is `conversation_config.agent.max_conversation_duration_message`. Both can be set per session, through `overrides.conversation.maxDurationSeconds` and `overrides.agent.maxConversationDurationMessage`, if the agent allows those overrides. When the limit is reached, the browser gets `onDisconnect` with `reason: "error"` and `context.type: "max_duration_exceeded"` (C `BaseConversation.js`).

### Interruptions

| Setting | Values | Default | Notes |
|---|---|---|---|
| `"interruption"` in `conversation_config.conversation.client_events` | listed or not | | "To enable interruptions, make sure interruption is a selected client event." (D conversation flow) |
| `conversation_config.agent.disable_first_message_interruptions` | boolean | `false` | The first message cannot be interrupted |
| `conversation_config.turn.interruption_ignore_terms` | `string[]` | | Words that never interrupt, matched exactly and case-insensitively |
| `turn.interruption_ignore_term_languages`, `turn.merge_with_default_ignore_terms` | `string[]`, boolean | | Built-in ignore lists per language |
| `turn.transcribe_on_disabled_interruptions` | boolean | `false` | Keeps what the user says while interruptions are off, for the next turn |
| per-tool `interruption_mode` | `allow`, `disable_during_tool`, `disable_during_tool_and_turn` | `allow` | On webhook, client, system and MCP tools. The deprecated `disable_interruptions: true` maps to `disable_during_tool_and_turn`. With parallel tools, "the strictest mode among them applies for that turn" (D tool interruptions) |

### Guardrails (`platform_settings.guardrails`)

The schema, from S `GuardrailsV1Input.d.ts` and the types it uses:

```
version: "1"
focus:            { is_enabled }
prompt_injection: { is_enabled }
content: {
  execution_mode: "streaming" | "blocking"
  config: { sexual, violence, harassment, self_harm, profanity,
            religion_or_politics, medical_and_legal_information }
          each { is_enabled, threshold: number | "low" | "medium" | "high" }
  trigger_action: { type: "end_call" } | { type: "retry", feedback? }
}
custom: { config: { configs: [ { is_enabled, name, prompt, execution_mode, model,
          service_tier, history_message_count, trigger_action,
          evaluate_full_response_only } ] } }
```

`custom.config.configs` is the path the guardrails page shows, and S types the list as `CustomGuardrailsConfigInput.configs`. `feedback` is "Custom feedback to inject into the agent when retrying after guardrail trigger." (S `RetryTriggerAction.d.ts`).

What happens when one trips (D guardrails):

- `end_call` is the default: "The session ends immediately (call dropped for voice, chat ended for text)."
- `retry`: "The violating assistant turn is removed, system feedback is injected, and the model tries again". "The agent response is retried up to three times and if every attempt still violates the guardrail, the call ends."
- "Retry only works when blocking mode. In streaming mode, ending the call is the only available exit".
- Streaming mode checks the reply while it goes out, so "for voice, a small portion of audio (often under 500 ms) can be delivered before a block ends the call."
- Blocking mode holds the reply until it passes, which the page puts at 200 to 500 ms of extra latency. The page recommends streaming mode for voice agents.
- The schema has no setting for a replacement or fallback reply. A guardrail either ends the conversation or makes the model write the reply again.

Two side effects:

- Blocking mode stops text streaming. `agent_chat_response_part` is "Not sent while the agent or an active procedure uses a blocking guardrail" (D client events). Retry needs blocking mode, so retry and streamed text cannot be used together.
- `guardrail_triggered` fires only "when a guardrail violation ends the conversation", never on a retry that succeeds, and it must be listed in `client_events` (D client events). The SDK hands it to `onGuardrailTriggered()` with no payload.

The server error types also include `safety_violation` (T `ErrorEventErrorType`). Nothing I read says how it relates to guardrails.

### Language switching (`language_detection` system tool)

The app has 23 languages, so the page has to know which code the agent switched to.

The tool, from D language detection unless marked:

- It is a system tool, off until you add it to the agent's tools as `{ type: "system", name: "language_detection", params: { system_tool_type: "language_detection" } }`.
- The LLM calls it with two required arguments, `reason` and `language`. `language` is "The language code to switch to (must be in supported languages list)". The docs' example passes `"es"`.
- The languages it can switch to must be defined in the agent's settings. In the API they are the keys of `conversation_config.language_presets`, a `Record<string, LanguagePresetOutput>` (S `ConversationalConfig.d.ts`) [Inference from the docs' API example, which creates presets for `nl`, `fi`, `tr`, `ru` and `pt` next to the tool]. A preset holds `overrides` plus translations of the first message, the soft timeout message and the noisy environment message (S `LanguagePresetInput.d.ts`).
- It switches on `detection` (the user speaks another language) or on `content` (the user asks for another language).
- Its one setting, `only_at_conversation_start`, is off by default. With it on, if no switch happens in the first two user turns, every later attempt fails and the agent keeps its current language. If a switch does happen in those turns, switching stays available for the rest of the conversation. A blocked attempt "returns an error to the LLM instructing it to keep speaking the current language" (S `LanguageDetectionToolConfig.d.ts`; D).
- Setting the starting language per session through `overrides.agent.language` needs its own switch, `platform_settings.overrides.conversation_config_override.agent.language: true`. The path follows the same chain as `text_only` in section 4, through `ConversationConfigClientOverrideConfigInput.agent` to `AgentConfigOverrideConfig.language`, "Whether to allow overriding the language field." (S).

What reaches the browser when it runs. Nothing I read shows that the server sends tool events for `language_detection`. It does for at least one system tool, `end_call`, which the SDK handles inside its `agent_tool_response` handlers (C `BaseConversation.js`), so the table assumes the same [Inference]:

| Event and callback | Fields | Has the language? | Source |
|---|---|---|---|
| `agent_tool_request`, `onAgentToolRequest` | `tool_name`, `tool_call_id`, `tool_type`, `event_id` | No. The event carries no arguments | T `AgentToolRequest` |
| `agent_tool_response`, `onAgentToolResponse` | `tool_name`, `tool_call_id`, `tool_type`, `is_error`, `is_called`, `event_id` | No | T `AgentToolResponse` |
| `agent_tool_response_full_payload`, also `onAgentToolResponse` | the same, plus `full_tool_result: string`, `is_blocked?` and `truncated?` | Only inside the `full_tool_result` string | T `AgentToolResponseFullPayload`; S `ClientEvent.d.ts` lists it as a `client_events` value |
| `user_transcript`, `conversation_initiation_metadata` | | No language field | T |
| `asr_initiation_metadata`, `onAsrInitiationMetadata` | untyped object | Unknown, and it arrives once at the start | T |

The server SDK types this tool's stored result as `{ status?: "success", reason?: string, language?: string }`, tagged `resultType: "language_detection_success"` in the conversation history (S `LanguageDetectionToolResultModel.d.ts`, `ConversationHistoryTranscriptSystemToolResultCommonModelOutputResult.d.ts`). If `full_tool_result` is that object as JSON, `JSON.parse(full_tool_result).language` is the new language as a code such as `hi`, the same form as the tool's argument [Inference: nothing in the packages ties the wire string to this model].

For the page:

1. Add `agent_tool_response_full_payload` to `client_events`. Both tool-response events go to the same `onAgentToolResponse` (C `BaseConversation.js`), so if both are listed, expect two calls for one tool call and keep one per `tool_call_id` [Inference].
2. In `onAgentToolResponse`, act only when `tool_name` is `"language_detection"`, `is_error` is false and `full_tool_result` is present. A blocked switch returns an error to the LLM (D), which should arrive as `is_error: true` [Inference]. Leave the screen language as it is then.
3. If `full_tool_result` turns out not to carry the code, add a client tool, for example `set_screen_language` with a `language` parameter limited to the 23 codes, and tell the agent in its prompt to call it after each switch. The handler gets the parameters as an object (section 1, client tools). This costs one more tool call per switch and depends on the agent following the prompt [Design option, untested].

The language page says "Language selection is fixed for the duration of the call" and that users cannot switch languages mid-conversation (D language). That conflicts with the language detection page. It may describe only the widget's language picker without this tool [Inference].

Odia (`or`) in the server SDK: `@elevenlabs/elevenlabs-js@2.80.0` has no list of agent languages, so it says nothing either way about Odia. The fields involved are plain strings, and the tool config has no language list:

| Field | Type in S |
|---|---|
| `conversation_config.agent.language` (`AgentConfig`) and the per-session override (`AgentConfigOverrideInput`) | `string`, the language "used for ASR and TTS" |
| `conversation_config.language_presets` | `Record<string, LanguagePresetOutput>` |
| `LanguageDetectionToolConfig` | only `onlyAtConversationStart`, no language list |
| `LanguageDetectionToolResultModel.language` | `string` |

A case-sensitive search of every `api/**/*.d.ts` file finds no `"or"` literal. The same search for `"hi"` finds two, both `destinationLanguages` examples in doc comments (`Client.d.ts` and a productions orders request type). The only closed list is the client's `overrides.agent.language` union (T `ConversationConfigOverrideAgentLanguage`, section 1), which leaves out `or`. So `overrides.agent.language: "or"` fails type checking in the browser. A cast compiles, but what the server does with it is unknown. The speech models do cover Odia (`round2-provider-checks.md`), but that does not show the agent setting accepts it.

## 6. ElevenLabs UI delta

`main` is at commit `1909af6b522dc97f2ec8f49230be2e9a1a7f6e7e`, dated 16 Nov 2026 ("fix(audio-player): show placeholder for non-finite duration (#91)"). The catalogue in `ui-components-by-screen.md` read the push from the same day, so there are no new components. `apps/www/registry.json` holds 50 items: 17 components, 11 blocks, 3 hooks (`use-mobile`, `use-transcript-viewer`, `use-scribe`), 17 examples and 2 style entries.

Components, from each registry entry and its source file. "Inherits" means the drawing comes from a registry dependency.

| Component | npm dependencies (registry) | Registry dependencies | Draws with | State prop |
|---|---|---|---|---|
| `orb` | `@react-three/fiber`, `@react-three/drei`, `three`, `@types/three` | | WebGL (three.js) | `agentState?: null \| "thinking" \| "listening" \| "talking"` |
| `bar-visualizer` | | | DOM bars, `requestAnimationFrame` | `state?: "connecting" \| "initializing" \| "listening" \| "speaking" \| "thinking"` |
| `waveform` | | | canvas, `requestAnimationFrame` | none |
| `live-waveform` | | | canvas, `requestAnimationFrame` | none |
| `matrix` | | | SVG `<circle>` elements, `requestAnimationFrame` | none |
| `audio-player` | `@radix-ui/react-slider`, `@radix-ui/react-dropdown-menu` | `button`, `dropdown-menu` | DOM, `requestAnimationFrame` | none |
| `scrub-bar` | | `progress` | DOM | none |
| `transcript-viewer` | | `button`, `scrub-bar` | DOM | none |
| `shimmering-text` | `motion` | | DOM | none |
| `message` | `class-variance-authority` | `avatar` | DOM | none |
| `conversation` | `use-stick-to-bottom` | `button` | DOM | none |
| `response` | `streamdown` | | DOM | none |
| `voice-button` | | `button`, `live-waveform` | DOM; inherits canvas | none |
| `mic-selector` | | `button`, `card`, `dropdown-menu`, `live-waveform` | DOM; inherits canvas | none |
| `conversation-bar` | `@elevenlabs/react` | `button`, `live-waveform`, `card`, `separator`, `textarea` | DOM; inherits canvas | none; it reads the SDK hooks |
| `voice-picker` | `@elevenlabs/elevenlabs-js` | `button`, `badge`, `command`, `popover`, `orb`, `audio-player` | DOM; inherits WebGL | sets the orb's `agentState` itself |
| `speech-input` | `motion`, `lucide-react` | `button`, `skeleton`, `use-scribe` | DOM | none |

Changes against the catalogue:

- `matrix` draws SVG circles on a `requestAnimationFrame` loop, not a canvas.
- `voice-picker` also needs `@elevenlabs/elevenlabs-js`.
- Two entries import packages their registry entry does not declare. `speech-input` imports `framer-motion` and `class-variance-authority`, while its entry declares `motion`. The `transcript-viewer` entry imports a type from `@elevenlabs/elevenlabs-js`.
- Only `orb` and `bar-visualizer` take an agent state, and their words differ from each other and from the SDK:

| SDK signal | `orb` `agentState` | `bar-visualizer` `state` |
|---|---|---|
| hook `status === "connecting"` | no value for it | `"connecting"` |
| connected, before anything else | no value for it | `"initializing"`, with no SDK signal behind it |
| `mode === "listening"` while connected | `"listening"` | `"listening"` |
| derived thinking | `"thinking"` | `"thinking"` |
| `mode === "speaking"` | `"talking"` | `"speaking"` |
| not connected | `null` | hide it; `undefined` is animated the same way as `"speaking"` |

- `conversation-bar` and the `voice-chat-01` to `voice-chat-03` blocks already use the provider API, so with `@elevenlabs/react@1.24.0` they work only inside a `ConversationProvider`. `conversation-bar` always starts WebRTC (`connectionType: "webrtc"`).
- `conversation-bar` treats `status === "error"` like `"disconnected"` and shows its start control. After a non-fatal `onError` mid-call, it would offer to start while the call goes on, and the provider would ignore that start [Inference from R `ConversationStatus.js` and `ConversationProvider.js`].
- `voice-chat-01` shows the orb as `"talking"` for the last assistant message while a call is active, and `null` otherwise. That is not tied to the SDK's mode, so it is not a model for showing true states.

## Not verified

- Whether a new agent's default `client_events` includes `audio`, `vad_score`, `interruption`, `agent_tool_request`, `agent_tool_response`, `tentative_user_transcript` or voice-mode `agent_chat_response_part`. The API reference lists the allowed values but no default. Set the list explicitly.
- Whether `agent_tool_request` and `agent_tool_response` fire for client tools as well as server tools.
- What triggers `onAgentTyping`, and what `onExternalAgentConnected` and `onExternalAgentDisconnected` mean (perhaps a human handoff).
- When `internal_tentative_agent_response` is sent, and whether it could mark the thinking state.
- The gap between the end of the worker's speech, `user_transcript`, and the agent's first audio. Measure it in a real session by logging times in `onIncomingEvent`.
- Whether Hindi transcripts come back in Devanagari or romanised script. Check on the first real call.
- How often `tentative_user_transcript` arrives, and whether each one repeats the whole utterance so far.
- The allowed range of `silence_end_call_timeout`, and whether -1 means off.
- What the agent says when `turn_timeout` re-engages the user. No field for that line was found.
- What the server does with an override the agent does not allow: an `override_error` error event (the type exists in T) or a silent ignore.
- Whether the agent accepts Odia (`or`) as its language, as a `language_presets` key or as the `language_detection` argument. The client type leaves it out and the server SDK has no list (section 5). The docs' language page, linked in the method section, is the place to check whether Odia is offered.
- Whether the server sends `agent_tool_request` and `agent_tool_response` for `language_detection` at all.
- What `full_tool_result` holds for `language_detection`, whether the server sends both tool-response events when both are listed, and what `is_blocked` means. Logging `onIncomingEvent` during one language switch would answer the first two.
- Whether `onAudio` fires on WebRTC. A code comment says the audio bytes travel on the LiveKit track, not the data channel.
- Whether a silence-timeout hang-up arrives as a normal WebSocket close (`reason: "agent"`) or some other way.
- Where `ModerationConfig` (11 categories with numeric thresholds, in S) is used. It is not part of `GuardrailsV1Input`.
- How `safety_violation` errors relate to guardrails.
- The text-only price, carried over from `round2-provider-checks.md`.
- React 19.3.1 with `@elevenlabs/react@1.24.0`. The peer range allows it, and the package is built against 19.2.8.
- What `sendUserActivity` changes on the server. The client-to-server events page was not opened.
- The docs quotes passed through a summarising fetch or search extracts. Confirm the wording on the pages before quoting them publicly.
