# AI UI libraries for Daymark

Researched 25 Nov 2026. Method: GitHub API (licence, last push), npm metadata, and the ElevenLabs UI registry source read directly. Several public docs pages were not readable this session (see "Not verified"). No Daymark or Vercel deployment was fetched.

**Superseded in part, 27 Nov 2026.** Daymark now has an agent with a chat mode, so the advice below to skip every chat-layout library no longer holds. The agent's parts come from `agentic-ui-catalogue.md`, and the Round 2 design (§6.10, §8.4) has the final picks. The rest of this page still stands as research.

## Recommendation

Daymark is not a chatbot, so skip every chat-layout library. Take almost nothing and copy in two small files.

| Screen | Use | How |
|---|---|---|
| Mic button with live sound meter | ElevenLabs UI `live-waveform` (canvas, no extra deps), restyled into one big round button | shadcn registry copy-in, then edit |
| Spoken read-back card, tick and cross | Own component on shadcn `card` + `button` | Hand-written; code generates the text |
| Employer balance cards | shadcn `card` | Copy in |
| 90-day progress ring | Hand-written SVG circle (about 20 lines) | No library |
| Loading states | shadcn `skeleton` + `spinner` | Copy in |
| Insights charts | shadcn `chart` (wraps Recharts) | Copy in, staff route only, lazy loaded |
| Printable Devanagari statement | Plain HTML table + print CSS | No library |

Copy in: `live-waveform` (ElevenLabs UI), shadcn `card`, `button`, `skeleton`, `spinner`, `chart`. That is all.

Avoid, and why:
- ElevenLabs `orb`: imports three.js, @react-three/fiber and drei. Large bundle and WebGL on cheap Android is the wrong trade.
- assistant-ui, prompt-kit, AI Elements as a whole: chat thread, composer and message layouts. You would fight them.
- Magic UI, cult-ui: decorative animation (beams, flickering grids) that costs frames on low-end phones and helps no screen. Magic UI `animated-circular-progress-bar` is the one useful piece, but a 20-line SVG is lighter.
- Vercel AI SDK (`ai`, `@ai-sdk/react`) for the worker flow. See last section.

## AI SDK pattern: adopt or not

Keep the direct `@anthropic-ai/sdk` `messages.parse` call with the Zod schema. Reasons:
- The tool-usage page (ai-sdk.dev) is built around `useChat`, streamed message parts and tool part states (`input-available`, `output-available`). Daymark has one request and one structured result, not a conversation stream.
- The read-back must be code-written. If it were a tool result the model would call the tool and could shape the text; a typed return from your own function is safer and simpler.
- Adds `ai` and `@ai-sdk/react` plus a transport layer for no gain, on a 2 day build.

Smallest adoption that pays off: none of the package. Copy the idea only. Return a discriminated union from the server (`{ kind: "readback", events, text }`, `{ kind: "question", ... }`, `{ kind: "balance", ... }`) and switch on `kind` in one React component, exactly like the part-type switch in the docs. Money is summed in code and the read-back string is built in code before it reaches the client. If you later want streaming partials, add `ai` then (v7.0.181, Apache-2.0, peer dep only zod).

## Comparison table

| Library | Install | Licence | Chat layout assumed | Deps / weight | Next 16, React 19, Tailwind v4 | Useful for Daymark |
|---|---|---|---|---|---|---|
| Vercel AI Elements | shadcn registry copy-in (CLI `ai-elements`, v1.9.1) | Apache-2.0 per LICENSE file (GitHub shows NOASSERTION) | Yes (conversation, message, prompt-input) | Needs `ai` types for tool, confirmation | shadcn based, pushed 14 Oct 2026; compatible by design, not tested here | `confirmation`, `tool`, `speech-input`, `transcription`, `audio-player` as reference to read, not install |
| ElevenLabs UI | shadcn registry via `npx @elevenlabs/cli components add <name>` or `npx shadcn add https://ui.elevenlabs.io/r/<name>.json` | MIT | No (voice agent oriented, but components stand alone) | `live-waveform`, `bar-visualizer`: React only. `orb`: three.js + R3F + drei (heavy) | Needs shadcn init + Tailwind; pushed 16 Nov 2026 | `live-waveform`, `voice-button` (states incl. processing, success), `bar-visualizer`, `audio-player`, `transcript-viewer`, `mic-selector` |
| assistant-ui | npm `@assistant-ui/react` 0.15.38 | MIT | Yes (thread, composer) | Own runtime and store | React 18 or 19 peer; pushed 25 Nov 2026 | Nothing |
| prompt-kit | shadcn registry copy-in | MIT | Yes (chat container, message, prompt-input) | Light, but all chat | Pushed 28 Sep 2026 | `loader`, `text-shimmer` only |
| LiveKit components-js | npm packages (core, react, shadcn, styles) | Apache-2.0 | No, but built for LiveKit rooms (WebRTC) | Needs `livekit-client` and a LiveKit server | Pushed 24 Nov 2026 | Visualisers need a LiveKit track; not worth it |
| cult-ui | shadcn registry copy-in | MIT | No | Animation heavy | Pushed 29 Oct 2026 | Nothing needed |
| Magic UI | shadcn registry copy-in | MIT | No | motion library, many effects | Pushed 24 Nov 2026 | `animated-circular-progress-bar`, `number-ticker` (optional) |
| shadcn/ui | CLI copy-in | MIT | No | Radix + Tailwind; `chart` pulls Recharts | Supports React 19 and Tailwind v4; pushed 23 Nov 2026 | `card`, `button`, `skeleton`, `spinner`, `chart`, `progress`, `drawer`, `sonner` |
| libraries.dev (user page) | npm, per effect | Not stated on page | No | GPU shader effects | Not checked | Voice and "thinking orb" effects. Shader GPU cost, skip |
| aisdkagents.com patterns (user page) | n/a | n/a | n/a | n/a | n/a | Not readable (see below) |

## Notes per library

**Vercel AI Elements.** shadcn registry of chat and agent UI built on AI SDK types. Components here include `confirmation`, `tool`, `speech-input`, `transcription`, `audio-player`, `persona`, `shimmer`. `confirmation` and `tool` type-import `ToolUIPart` from `ai`, so copying them drags in the `ai` package. Read `confirmation.tsx` as a pattern for an approve/deny card, then write your own. Source: https://github.com/vercel/ai-elements , https://www.npmjs.com/package/ai-elements , registry JSON https://elements.ai-sdk.dev/api/registry/confirmation.json

**ElevenLabs UI.** Best fit. shadcn-based, MIT, and `live-waveform` is a 560-line canvas component with no dependency beyond `cn`; it opens the mic itself via `getUserMedia`, which gives your sound meter. `voice-button` (239 lines) composes it with idle, recording, processing and success states and tick/cross icons from lucide-react. `bar-visualizer` takes a media stream. Caveats: it runs its own requestAnimationFrame canvas loop at device pixel ratio, so cap its size and frame rate on cheap phones, and honour `prefers-reduced-motion`. Opening the mic twice (once here, once for your recorder) can fail on Android; pass your recorder's stream if the props allow, otherwise read its analyser. Source: https://github.com/elevenlabs/ui , https://ui.elevenlabs.io

**assistant-ui.** Mature (13k stars, MIT, active) React runtime for chat threads with streaming, tool UI and attachments. Right tool for a chatbot, wrong shape for Daymark. Source: https://github.com/assistant-ui/assistant-ui

**prompt-kit.** Chat UI blocks (message, prompt-input, reasoning, tool, loader). Nothing Daymark needs beyond a loader. Source: https://github.com/ibelick/prompt-kit

**LiveKit.** `livekit/components-js` is the maintained repo; a separate `livekit/agents-ui` repo was not found, so "LiveKit agents UI" could not be confirmed as its own library. It requires a LiveKit room, which adds a WebRTC server and cost. Source: https://github.com/livekit/components-js

**cult-ui.** MIT, active, mostly animated showcase components. No Daymark screen needs it. Source: https://github.com/nolly-studio/cult-ui

**Magic UI.** MIT, very active, marketing-site effects. Only the circular progress bar is relevant and is easy to write by hand. Source: https://github.com/magicuidesign/magicui

**Origin UI.** Dropped. The `user-attachments/origin-ui` guess returned 404 and I did not confirm its current repo or maintenance. Not needed since shadcn covers the primitives.

**shadcn/ui.** The base layer everything above sits on. Copy-in, zero runtime lock-in. `chart` wraps Recharts, which is the one real dependency; load it only on the staff Insights route with a dynamic import. Source: https://github.com/shadcn-ui/ui , https://ui.shadcn.com

**libraries.dev (user page).** Small set of GPU shader React effects: thinking orbs, bot avatars, voice glow, plus three on-device models. Good looking, but shader effects are the wrong cost for low-end Android. Source: https://libraries.dev/introduction

**aisdkagents.com/patterns (user page).** Fetch returned HTTP 429, and the Firecrawl fallback had no credits. Not read. Re-check by hand if it matters.

**AI SDK tool usage page.** Read. Server tools have `execute`; client tools use `onToolCall` and `addToolOutput`; render by `part.type` (`tool-<name>`) and `part.state`. Packages: `ai`, `@ai-sdk/react`, `zod`. Source: https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage

## Risks

Accessibility
- Workers read little, so every state needs an icon and a spoken cue, not colour alone. Tick and cross need 48px or larger targets with visible focus and an `aria-label` in Hindi.
- A canvas waveform is invisible to screen readers. Add `role="status"` text such as "Sun raha hoon" and keep the meter decorative (`aria-hidden`).
- Chart colours in Insights need a non-colour cue (labels, patterns). Add a table view for staff.
- Copied shadcn/Radix parts bring good keyboard and ARIA behaviour; hand-written replacements must keep it.

Low-end devices on patchy 4G
- Avoid WebGL and three.js (ElevenLabs `orb`, libraries.dev shaders). Keep the canvas meter small, throttle to about 30 fps, pause when the tab is hidden.
- Keep Recharts and any chart code out of the worker bundle; dynamic import on the staff page.
- Skip `motion`-heavy libraries (Magic UI, cult-ui) on the worker screens. Use CSS transitions.
- Each copied-in component pulls Tailwind classes and lucide icons; import icons by name to keep the bundle small.
- Noto Sans Devanagari: subset and self-host to avoid a font fetch blocking the first paint.

## Not verified

aisdkagents.com patterns page (429); ElevenLabs docs page (403); Next 16 and Tailwind v4 compatibility is inferred from shadcn base and recent pushes, not tested; Origin UI and LiveKit "agents UI" repo not confirmed.
