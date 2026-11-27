# Agentic UI catalogue

Researched 27 Nov 2026. This extends `ai-ui-libraries.md` and `ui-components-by-screen.md` and reports only what changed. ElevenLabs UI is reviewed separately and is left out here.

The surfaces covered are the voice sheet and its states, the chat thread, the composer, tool rows, confirm cards, the thinking indicator, streamed text, captions, number changes, and sheets or drawers. The target is a PWA on cheap Android phones, used outdoors, in 22 Indian languages plus English, some written right to left.

## What changed since the earlier notes

1. Chat kits are back in scope. The app now has a full chat agent, so the line "skip every chat-layout library" in `ai-ui-libraries.md` no longer holds. They are judged again below.
2. Vercel AI Elements is being retired. Its README at commit ca8be60 says the project "will be deprecated at the end of November 2026" and replaced by AI Elements in shadcn/ui. shadcn/ui now ships its own chat parts: `message-scroller`, `message`, `bubble`, `marker` and `attachment` (June 2026), `toast` (July), `questionnaire` (August), `trace` and `code-block` (October), plus 21 copy-in AI Elements patterns built from them. Base UI became shadcn's default in July 2026, and a `cn` package replaced clsx and tailwind-merge in September. The Base UI styles build `toast` on Base UI's own toast, so they need no sonner; radix-nova offers only `sonner`.
3. shadcn/ui supports right to left. With `rtl: true` in `components.json`, the CLI turns physical classes into logical ones at install time, for the nova styles (`base-nova`, `radix-nova`). `shadcn migrate rtl` converts files already in the project, and `direction` adds a provider.
4. Inside AI Elements, `loader` is gone (prompt-input and speech-input use shadcn `spinner`), and `response`, `actions` and `branch` now live inside `message`. No component calls `useChat`. 12 of the 49 import types from `ai`.
5. assistant-ui now publishes about 120 `elements-*` items in its shadcn registry. The 27 read here include voice-conversation, approval-card, thinking-indicator, streaming-text and number-roll. They need no assistant-ui runtime and animate with CSS, and most stop under reduced motion; the gaps in the picks are listed under "State props of the picks". The separate tool-ui repo was archived on 31 Aug 2026.
6. libraries.dev `thinking-orbs` 0.3.2 has no WebGL in its build. It draws on a 2D canvas, pauses when off screen or when the tab is hidden, and honours reduced motion. It is free to use: MIT in its package.json and its LICENSE file, with no dependencies. This settles an open question in `ui-components-by-screen.md`. `voice-ring` does use a WebGL pass, and it opens the mic itself.
7. A2UI moved from Google's GitHub organisation to a2ui-project/a2ui. Its site shows spec v1.0. The React renderer on npm is `@a2ui/react` 0.16.1.
8. aisdkagents.com is now a paid store of AI SDK templates (128 templates, "From $199").
9. The MCP configured as Origin UI's (`originkit`) serves Originkit (originkit.dev), a different catalogue of effects ported from Framer. Origin UI itself is now coss.com/ui, a Base UI registry of 608 items listed in the shadcn directory.
10. smoothui is new to these notes: about 60 relevant items, including an `ai-*` set, all built on motion.

## Method

- GitHub API through the authenticated `gh` CLI: licence, head commit and push date for the 14 repos below.
- Source at the head commit for Vercel AI Elements (all 49 files in `packages/elements/src`) and prompt-kit (21 files in `components/prompt-kit`). For each file: every import, the gzip size, and the patterns listed under "registry items".
- Registry indexes: AI Elements (`ai-sdk.dev/elements/api/registry/registry.json`, 49 components; the older `registry.ai-sdk.dev/registry.json` lists 30 and is out of date), prompt-kit (23), assistant-ui (175), tool-ui (27), shadcn `r/index.json` (65), motion-primitives (33), animate-ui (789, nearly all icons; its text primitives are missing from the index and were fetched by direct URL), Magic UI (258), cult-ui (307), Kibo UI (41), React Bits (1,286, four variants per component), smoothui (275), coss (608).
- Registry items: about 80 read in full, since the item JSON carries the source. Checked for imports, gzip size of the source, `requestAnimationFrame`, CSS or motion animation that repeats forever, canvas or WebGL, reduced-motion handling, left and right classes against start and end classes, how numbers are formatted, and whether text is split into characters. The base-nova `trace`, `toast` and `sonner` items and the radix-nova `sonner` item were also read; the radix-nova `toast` URL returns 404.
- npm metadata from `npm view` for 31 packages, gzip sizes from the bundlephobia API, and the published files of `thinking-orbs` (its LICENSE included), `voice-ring`, `lenis`, `@rive-app/webgl2` and `@shadcn/react` (the questionnaire type declarations and build) from jsDelivr.
- Pages: the shadcn changelog and RTL docs, a2ui.org, libraries.dev (introduction, orbs, voice, voice ring, pricing), aisdkagents.com (two direct fetches returned HTTP 429, then read through Exa), and the Originkit MCP (search and get_component).
- No production URL of this app was fetched. Nothing was installed, built or run. The repo has no `components.json` or `package.json` yet, so the picks assume a new shadcn project on a Base UI nova style with `rtl: true`.

| Repo | Head commit | Date | Licence |
|---|---|---|---|
| vercel/ai-elements | ca8be60 | 14 Oct 2026 | Apache-2.0 per LICENSE file (GitHub shows NOASSERTION) |
| ibelick/prompt-kit | 5a94966 | 28 Sep 2026 | MIT |
| assistant-ui/assistant-ui | 98c2aa0 | 27 Nov 2026 | MIT |
| assistant-ui/tool-ui | 49a8702 | 31 Aug 2026, archived | MIT |
| shadcn-ui/ui | 0e5b2e6 | 25 Nov 2026 | MIT |
| ibelick/motion-primitives | 120f64f | 28 Sep 2026 | MIT |
| imskyleen/animate-ui | 9873c62 | 15 Nov 2026 | MIT + Commons Clause per LICENSE.md (GitHub shows NOASSERTION) |
| magicuidesign/magicui | a54d9ed | 26 Nov 2026 | MIT |
| nolly-studio/cult-ui | d71b142 | 29 Oct 2026 | MIT |
| shadcnblocks/kibo | 3d63cdb | 4 May 2026 | MIT |
| DavidHDev/react-bits | a30a9da | 26 Nov 2026 | MIT + Commons Clause per LICENSE.md (GitHub shows NOASSERTION) |
| educlopez/smoothui | e43e6ef | 24 Nov 2026 | MIT |
| a2ui-project/a2ui | 36725ee | 26 Nov 2026 | Apache-2.0 |
| darkroomengineering/lenis | 153eeb8 | 26 Nov 2026 | MIT |

How to read the cost and fit columns:

- `src` is the gzip size of the component's raw source, all files of the registry item together. It is a rough guide: the build drops the types but can pull in shared parts.
- `pkg` is bundlephobia's gzip size for an npm package's main entry. It is an upper bound, and entries overlap, so do not add them up.
- `ai (types)` is a type-only import from the `ai` package. It costs nothing at run time, but `ai` must be installed or the type copied into the file.
- "Loop" means work on every frame while the component is on screen. "Loop on change" means frames run only while a value animates.
- motion is already in the stack, so a motion-based component adds only its own source. Its cost is the animation work while it runs.
- React 19 and Tailwind v4: "peer" means the npm peer range allows React 19. "Inferred" means copy-in code with no peer range. "v4 style" means it ships in shadcn's Tailwind v4 styles. "v4 plugin" means it needs tw-shimmer, which requires Tailwind 4. Nothing was test-installed.

## Catalogue

| Surface or state | Component | Library | Install | Dependencies | Licence | React 19 and Tailwind v4 | Cost on a cheap Android |
|---|---|---|---|---|---|---|---|
| Voice: connecting | `elements-voice-conversation`, mode `connecting` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-voice-conversation` | lucide-react; elements-surfaces, elements-range; tw-shimmer | MIT | inferred; v4 plugin | src 1.8 KB; CSS transitions; reduced motion stops neither the pulse in `connecting` and `thinking` nor the one-shot 300 ms fade of each new transcript turn; no canvas |
| Voice: listening | same component, mode `listening` | assistant-ui | as above | as above | MIT | as above | as above |
| Voice: worker speaking | same component, mode `listening`, with `amplitude` (0 to 1) taken from the mic level | assistant-ui | as connecting | input level from the voice SDK (separate ElevenLabs review) | MIT | as connecting | one re-render per level update, so throttle the updates |
| Voice: thinking | same component, mode `thinking`, with `elements-thinking-indicator` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-thinking-indicator` | tw-shimmer; elements-surfaces | MIT | inferred; v4 plugin | src 0.6 KB; CSS pulse and shimmer while shown; reduced motion handled |
| Voice: tool running | `trace` line with status `running` | shadcn/ui | `npx shadcn@latest add trace` | cn; collapsible | MIT | inferred; v4 style | src 1.3 KB; reduced motion handled |
| Voice: speaking | `elements-voice-conversation`, mode `speaking`, with its interrupt button | assistant-ui | as connecting | as connecting | MIT | as connecting | as connecting |
| Voice: waiting for the worker's answer to a card | `elements-approval-card`, state `request`, shown in the sheet; hand-write the "say it or tap" hint | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-approval-card` | lucide-react; elements-surfaces, elements-receipt-focus | MIT | inferred | src 1.9 KB; the receipt line is `role="status"`; reduced motion handled |
| Voice: saving | `elements-approval-card`, state `running`, relabelled with `statusLabel` | assistant-ui | as above | as above | MIT | inferred | as above |
| Voice: saved | `elements-approval-card`, state `done`, with its receipt line | assistant-ui | as above | as above | MIT | inferred | as above |
| Voice: ended | Hand-written summary panel; `elements-stopped-run` is the nearest kit part (not read) | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-stopped-run` | elements-surfaces | MIT | inferred | not measured |
| Voice: errors | `elements-error-state` for agent and tool errors; `elements-connection-state` (`online`, `dropped`, `reconnecting`, `resumed`) for the network | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-error-state @assistant-ui/elements-connection-state` | lucide-react; elements-surfaces | MIT | inferred | src 0.8 and 0.9 KB; CSS while reconnecting; reduced motion handled in error-state, while the connection banner's one-shot 300 ms slide-in has no reduced-motion class |
| Voice: status line in any state | `elements-agent-status` (`working`, `waiting`, `done`, `failed`) | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-agent-status` | lucide-react; elements-surfaces | MIT | inferred | src 0.9 KB; CSS while working; reduced motion handled |
| Voice visual: avatar (`idle`, `listening`, `thinking`, `speaking`, `asleep`) | `persona` | Vercel AI Elements | `npx shadcn@latest add @ai-elements/persona` | @rive-app/react-webgl2; `.riv` files fetched from a Vercel Blob URL | Apache-2.0 | peer; inferred | pkg 89 KB plus rive.wasm of 2.4 MB uncompressed; WebGL2; loop |
| Voice visual: orb | `thinking-orbs` 0.3.2 | libraries.dev | `npm install thinking-orbs` | none (peer react >=18) | MIT (package.json and LICENSE); free | peer; no Tailwind needed | pkg 10.7 KB (128 KB unpacked); 2D canvas, no WebGL; loop while visible, paused off screen and when hidden; reduced motion handled |
| Voice visual: ring | `voice-ring` 0.2.0 | libraries.dev | `npm install voice-ring` | none (peer react, react-dom >=18) | MIT | peer | pkg 18.5 KB; 2D canvas plus a WebGL pass; opens the mic itself; loop |
| Voice visual: glow | `voice-glow` 0.5.0 | libraries.dev | `npm install voice-glow` | none | MIT | peer | pkg 22.4 KB; renderer not scanned; emotion detection and live transcript are paid (Pro) |
| Voice visual: orb | `elements-voice` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-voice` | none | MIT | inferred | src 3.8 KB; WebGL2; loop |
| Voice visual: orb | `siri-orb` | smoothui | `npx shadcn@latest add @smoothui/siri-orb` | motion; ai-core | MIT | motion peer; inferred | src 4.5 KB; motion and CSS rotation that never stops; reduced motion handled |
| Voice visual: orb | `orb`, `ai-orb-face` | smoothui | `npx shadcn@latest add @smoothui/orb` | motion | MIT | motion peer; inferred | src 9.0 and 6.7 KB; WebGL; loop |
| Voice visual: orb | `Orb` | React Bits | `npx shadcn@latest add @react-bits/Orb-TS-TW` | none | MIT + Commons Clause | inferred | src 6.6 KB; WebGL; loop |
| Voice visual: blob | `ai-blob-warp` | cult-ui | `npx shadcn@latest add @cult-ui/ai-blob-warp` | @paper-design/shaders-react, motion | MIT (shader package Apache-2.0) | peer | pkg 81 KB for the shader package; WebGL |
| Voice visual: orbs | `capsule-orb` and the other orbs | Originkit | `originkit add capsule-orb` | three 0.170.0 imported from esm.sh at run time | not stated | Tailwind v4 per its install notes | three.js WebGL scene of 3,000 instanced meshes with bloom; loop |
| Chat thread | `message-scroller` | shadcn/ui | `npx shadcn@latest add message-scroller` | @shadcn/react 0.3.1 (no dependencies), cn; button | MIT | peer React >=19; v4 style | src 1.1 KB plus the headless package (55 KB unpacked in all; entry not measured) |
| Chat turn | `message`, `bubble`, `marker`, `attachment` | shadcn/ui | `npx shadcn@latest add message bubble marker attachment` | cn; radix-ui for bubble, marker and attachment | MIT | inferred; v4 style | src 0.6, 1.3, 0.7 and 1.6 KB; CSS only; the new-york-v4 files use left and right classes, so set `rtl: true` |
| Chat thread | `chat-container`, `scroll-button` | prompt-kit | `npx shadcn@latest add @prompt-kit/chat-container @prompt-kit/scroll-button` | use-stick-to-bottom | MIT | peer (use-stick-to-bottom); inferred | src 0.5 and 0.6 KB; pkg 2.5 KB |
| Chat thread | `conversation` | Vercel AI Elements | `npx shadcn@latest add @ai-elements/conversation` | use-stick-to-bottom; ai (types) | Apache-2.0 | inferred | src 1.5 KB; project ends November 2026 |
| Chat runtime | `@assistant-ui/react` 0.15.38 | assistant-ui | `npm install @assistant-ui/react` | zustand, radix-ui, assistant-stream and 7 more | MIT | peer | pkg 274 KB |
| Composer | `input-group` with `textarea`, as in shadcn's chat pattern | shadcn/ui | `npx shadcn@latest add input-group textarea` | cn | MIT | v4 style | not measured; CSS only |
| Composer | `prompt-input` | prompt-kit | `npx shadcn@latest add @prompt-kit/prompt-input` | shadcn textarea, tooltip | MIT | inferred | src 1.7 KB |
| Composer | `elements-mobile-composer` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-mobile-composer` | lucide-react; elements-surfaces | MIT | inferred | src 1.4 KB; only its imports were read |
| Composer | `prompt-input` | Vercel AI Elements | `npx shadcn@latest add @ai-elements/prompt-input` | ai (types), nanoid; shadcn command, dropdown-menu, hover-card, input-group, select, spinner, tooltip | Apache-2.0 | inferred | src 8.8 KB (1,464 lines) plus those parts |
| Composer: dictation | `speech-input` | Vercel AI Elements | `npx shadcn@latest add @ai-elements/speech-input` | browser speech recognition, MediaRecorder fallback; spinner | Apache-2.0 | inferred | src 2.6 KB; pulse while recording |
| Tool row | `trace` | shadcn/ui | `npx shadcn@latest add trace` | cn; collapsible | MIT | inferred; v4 style | src 1.3 KB; statuses `running`, `error`, `pending`; lines nest; reduced motion handled |
| Tool row | `elements-tool-call`, `elements-tool-timeline` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-tool-call` | lucide-react; elements-surfaces, elements-collapsible-root | MIT | inferred | src 1.1 and 1.3 KB; reduced motion handled |
| Tool row | `tool`, `steps` | prompt-kit | `npx shadcn@latest add @prompt-kit/tool` | shadcn button, collapsible; its own tool-part type, no `ai` | MIT | inferred | src 1.6 and 1.0 KB; spinner while running |
| Tool row | `tool` | Vercel AI Elements | `npx shadcn@latest add @ai-elements/tool` | ai (types); `code-block`, which pulls in shiki | Apache-2.0 | inferred | src 1.6 KB plus shiki pkg 64 KB |
| Tool detail | `code-block` | shadcn/ui | `npx shadcn@latest add code-block` | cn; use-highlighted-code | MIT | v4 style | src 2.4 KB; highlighter not checked |
| Confirm: yes or no | `elements-approval-card` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-approval-card` | lucide-react; elements-surfaces, elements-receipt-focus | MIT | inferred | src 1.9 KB; states `request`, `running`, `done`, `denied`; the receipt line is `role="status"` |
| Confirm: choices or free text | `questionnaire` | shadcn/ui | `npx shadcn@latest add questionnaire` | @shadcn/react; button | MIT | peer React >=19; v4 style | src 2.0 KB; single and multiple choice, free text, skip, validation; keeps its own state unless controlled; start and end classes |
| Confirm: approve before a tool runs | AI Elements `confirmation` pattern (a docs page) | shadcn/ui | `npx shadcn@latest add item button`, then copy the pattern | item, button | MIT | v4 style | CSS only; the docs example uses `useChat`, the parts do not |
| Confirm: choices | `elements-option-list`, `elements-question-flow` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-question-flow` | lucide-react; elements-surfaces, elements-receipt-focus | MIT | inferred | src 2.9 and 2.5 KB; reduced motion handled |
| Confirm | `confirmation`, `question` | Vercel AI Elements | `npx shadcn@latest add @ai-elements/question` | confirmation: ai (types); question: none | Apache-2.0 | inferred | src 1.0 and 2.0 KB |
| Confirm | `ai-approval` | smoothui | `npx shadcn@latest add @smoothui/ai-approval` | motion | MIT | motion peer; inferred | src 1.8 KB; reduced motion handled |
| Thinking | `elements-thinking-indicator` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-thinking-indicator` | tw-shimmer; elements-surfaces | MIT | inferred; v4 plugin | src 0.6 KB; CSS while shown; reduced motion handled |
| Thinking | `text-shimmer`, `thinking-bar`, `loader` | prompt-kit | `npx shadcn@latest add @prompt-kit/thinking-bar` | none | MIT | inferred | src 0.5, 0.5 and 1.8 KB; CSS that repeats while shown; no reduced-motion handling found |
| Thinking | `shimmer` | Vercel AI Elements | `npx shadcn@latest add @ai-elements/shimmer` | motion | Apache-2.0 | motion peer; inferred | src 0.9 KB; motion with `repeat: Number.POSITIVE_INFINITY` |
| Thinking | `text-shimmer` | motion-primitives | `npx shadcn@latest add @motion-primitives/text-shimmer` | motion | MIT | motion peer; inferred | src 0.7 KB; motion that repeats forever |
| Thinking | `animated-shiny-text` | Magic UI | `npx shadcn@latest add @magicui/animated-shiny-text` | none | MIT | inferred | src 0.5 KB; CSS that repeats forever |
| Thinking | `ShinyText` | React Bits | `npx shadcn@latest add @react-bits/ShinyText-TS-TW` | none | MIT + Commons Clause | inferred | src 3.9 KB; canvas; loop |
| Thinking | `ai-loader`, `spinner` | smoothui | `npx shadcn@latest add @smoothui/ai-loader` | motion | MIT | motion peer; inferred | src 1.9 and 1.0 KB; reduced motion handled |
| Thinking: status dot | `status`, `spinner` | Kibo UI | `npx shadcn@latest add @kibo-ui/status` | shadcn badge | MIT | inferred | src 0.6 and 1.6 KB; CSS ping that repeats forever |
| Streamed text | `elements-streaming-text` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-streaming-text` | elements-range; tw-animate-css classes, which shadcn projects include | MIT | inferred | src 0.8 KB; CSS fade on each new word and a pulsing caret; reduced motion stops the fade but not the caret; splits on spaces, never inside a word |
| Streamed text | `response-stream` | prompt-kit | `npx shadcn@latest add @prompt-kit/response-stream` | none | MIT | inferred | src 2.6 KB; loop while streaming (typewriter or fade); splits with Intl.Segmenter |
| Streamed markdown | `message`, response part | Vercel AI Elements | `npx shadcn@latest add @ai-elements/message` | streamdown with @streamdown/cjk, code, math and mermaid; ai (types) | Apache-2.0 | peer (streamdown) | pkg streamdown 161 KB, mermaid plugin 155 KB, math 87 KB, code 63 KB, cjk 17 KB |
| Streamed markdown | `markdown` | prompt-kit | `npx shadcn@latest add @prompt-kit/markdown` | react-markdown, remark-gfm, remark-breaks, marked | MIT | inferred | pkg react-markdown 35 KB plus plugins |
| Typing effects | `typing-animation` and `text-animate` (Magic UI), `typewriter` (cult-ui), `TextType` (React Bits), `typewriter-text` (smoothui), `primitives-texts-typing` (animate-ui) | several | per registry | motion; TextType uses gsap | MIT; React Bits and animate-ui add Commons Clause; gsap has its own licence | inferred | src 0.8 to 4.4 KB; see the avoid list on text splitting |
| Captions: live | the `transcript` turns that `elements-voice-conversation` renders, with the same transcript in the chat thread parts | assistant-ui, shadcn/ui | as above | as above | MIT | as above | as above; the turns sit outside any live region |
| Captions: speaker label | `elements-speaker-identity` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-speaker-identity` | lucide-react; elements-surfaces | MIT | inferred | src 0.8 KB |
| Captions: replay with seek | `transcription` | Vercel AI Elements | `npx shadcn@latest add @ai-elements/transcription` | ai (types); @radix-ui/react-use-controllable-state | Apache-2.0 | inferred | src 1.1 KB; highlight follows `currentTime` |
| Captions: read aloud | `elements-read-aloud` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-read-aloud` | lucide-react; elements-surfaces, elements-range | MIT | inferred | src 1.3 KB |
| Number change | `animated-number` | motion-primitives | `npx shadcn@latest add @motion-primitives/animated-number` | motion | MIT | motion peer; inferred | src 0.4 KB; loop on change; formats each frame with `toLocaleString()`; no reduced-motion handling |
| Number change | `number-roll` | assistant-ui | `npx shadcn@latest add @assistant-ui/number-roll` | none | MIT | inferred | src 4.0 KB; `Intl.NumberFormat` with a locale argument; reduced motion handled |
| Number change | `elements-number-ticker` | assistant-ui | `npx shadcn@latest add @assistant-ui/elements-number-ticker` | elements-surfaces | MIT | inferred | src 0.7 KB; CSS digit columns; reduced motion handled; `toLocaleString("en-US")` fixed in the code |
| Number change | `number-ticker` | Magic UI | `npx shadcn@latest add @magicui/number-ticker` | motion | MIT | motion peer; inferred | src 0.8 KB; loop on change; `Intl.NumberFormat("en-US")` fixed in the code |
| Number change | `sliding-number` | motion-primitives | `npx shadcn@latest add @motion-primitives/sliding-number` | motion, react-use-measure | MIT | motion peer; inferred | src 1.2 KB; loop on change |
| Number change | `rolling-number` | cult-ui | `npx shadcn@latest add @cult-ui/rolling-number` | motion | MIT | motion peer; inferred | src 0.5 KB; `toLocaleString()` |
| Number change | `number-flow`, `digit-roll` | smoothui | `npx shadcn@latest add @smoothui/digit-roll` | none; motion | MIT | inferred | src 1.9 and 4.1 KB; digit-roll uses `Intl.NumberFormat`; reduced motion handled |
| Number change | `primitives-texts-sliding-number`, `primitives-texts-counting-number` | animate-ui | `npx shadcn@latest add @animate-ui/primitives-texts-sliding-number` | motion (the sliding one also react-use-measure) | MIT + Commons Clause | inferred | 354 and 120 lines; `toFixed` only; no reduced-motion handling found |
| Number change | `CountUp`, `Counter` | React Bits | `npx shadcn@latest add @react-bits/Counter-TS-TW` | motion; none | MIT + Commons Clause | inferred | src 5.3 and 6.1 KB; Counter takes a locale and a numbering system; loop |
| Number change | `@number-flow/react` 0.6.2 | NumberFlow | `npm install @number-flow/react` | number-flow, esm-env | MIT | peer | pkg 6.1 KB |
| Number stepper | `rolling-counter` | Originkit (functional catalogue) | `originkit add rolling-counter` | none | not stated | styles itself, no Tailwind | loop only while digits settle; reduced motion handled; a comma every three digits, fixed |
| Sheet: bottom | `drawer`, Base UI style | shadcn/ui | `npx shadcn@latest add drawer` | @base-ui/react | MIT | v4 style | src 2.7 KB |
| Sheet: bottom | `drawer`, new-york-v4 style | shadcn/ui | `npx shadcn@latest add drawer` | vaul 1.1.2 | MIT | peer (vaul) | src 0.9 KB plus vaul pkg 18 KB; vaul last published Dec 2024 |
| Sheet: side | `sheet` | shadcn/ui | `npx shadcn@latest add sheet` | radix-ui or Base UI, by style | MIT | v4 style | src 1.1 to 1.2 KB |
| Sheet: bottom | `drawer` | smoothui | `npx shadcn@latest add @smoothui/drawer` | @base-ui/react, motion | MIT | inferred | src 2.9 KB; reduced motion handled |
| Sheet: bottom | `family-drawer` | cult-ui | `npx shadcn@latest add @cult-ui/family-drawer` | vaul, motion, react-use-measure | MIT | inferred | src 3.3 KB |
| Sheet: side | `components-radix-sheet` | animate-ui | `npx shadcn@latest add @animate-ui/components-radix-sheet` | motion, radix-ui | MIT + Commons Clause | inferred | 156 plus 192 lines; motion on every open |
| Dialog that grows from a card | `morphing-dialog` | motion-primitives | `npx shadcn@latest add @motion-primitives/morphing-dialog` | motion | MIT | motion peer; inferred | src 2.5 KB |
| Sheet: bottom and side | `drawer`, `sheet` | coss.com/ui (formerly Origin UI) | `npx shadcn@latest add @coss/drawer` | @base-ui/react | not checked | inferred | not measured |
| Notice: saved or failed | `toast`, Base UI style | shadcn/ui | `npx shadcn@latest add toast` | @base-ui/react, cn; button | MIT | v4 style | src 2.1 KB (279 lines); a `toast` manager from Base UI's `createToastManager`; styles for swiping away in four directions; no sonner |
| Notice | `sonner` | shadcn/ui | `npx shadcn@latest add sonner` | sonner, next-themes | MIT | v4 style | not measured; the only toast item in radix-nova, which has no `toast` |
| Smooth scroll | `lenis` 1.3.29 | Lenis | `npm install lenis` | none | MIT | peer (React optional) | pkg 6 KB; `lenis.raf()` must run every frame; touch scroll stays native by default |
| Agent-built UI | `@a2ui/react` 0.16.1 | A2UI | `npm install @a2ui/react` | zod, clsx, markdown-it, @a2ui/web_core (lit, @preact/signals-core, zod-to-json-schema) | Apache-2.0 | peer React 17 to 19 | not measured; web_core is 11 MB unpacked |
| Templates | 128 AI SDK templates | aisdkagents.com | shadcn registry or download | AI SDK | paid licence, "From $199" | not checked | not measured |

## Vercel AI Elements, all 49 components at ca8be60

None of the 49 calls `useChat`, so all of them run without the AI SDK. The 12 marked "types" need `ai` installed, or the type copied into the file, for TypeScript to compile.

| Component | From `ai` | Other run-time needs |
|---|---|---|
| conversation | types | use-stick-to-bottom |
| message (now holds response, actions and branch) | types | streamdown plus @streamdown/cjk, code, math and mermaid |
| prompt-input | types | nanoid; shadcn command, dropdown-menu, hover-card, input-group, select, spinner, tooltip |
| tool | types | code-block, which pulls in shiki |
| confirmation | types (the tool approval part) | shadcn alert, button; pass an object shaped like the approval part |
| context | types | tokenlens |
| transcription | types | @radix-ui/react-use-controllable-state |
| audio-player | types | media-chrome |
| attachments, image, sandbox, agent | types | agent pulls in code-block (shiki); sandbox pulls in tool |
| reasoning | none | streamdown plus its four plugins; shimmer (motion) |
| chain-of-thought | none | @radix-ui/react-use-controllable-state; badge, collapsible |
| task, queue, suggestion, sources, artifact, checkpoint | none | shadcn collapsible, scroll-area, button, tooltip, separator |
| plan | none | shimmer (motion); card, collapsible |
| shimmer | none | motion, repeating forever |
| inline-citation | none | shadcn carousel (embla), hover-card |
| speech-input | none | browser speech recognition, MediaRecorder |
| persona (new) | none | @rive-app/react-webgl2 and remote `.riv` files |
| question (new) | none | button, textarea |
| mic-selector, voice-selector (new) | none | device list through getUserMedia; command, popover, dialog |
| code-block, snippet, terminal, stack-trace, test-results, schema-display, file-tree, commit, environment-variables, package-info, jsx-preview, web-preview, open-in-chat, model-selector | none | shiki (code-block), ansi-to-react (terminal), react-jsx-parser (jsx-preview) |
| canvas, node, edge, connection, controls, panel, toolbar | none | @xyflow/react |
| loader | removed at this commit | prompt-input and speech-input use shadcn spinner |
| response, actions, branch | merged into `message` | |

## Picks

- **Voice sheet:** a shadcn `drawer` in a Base UI style holding assistant-ui `elements-voice-conversation` for connecting, listening, thinking and speaking, with worker speaking shown through its `amplitude` prop. `elements-approval-card`, `trace`, `elements-error-state` and `elements-connection-state` cover the rest, and the waiting hint and the ended panel are hand-written. Why: every state is plain CSS driven by props, with no runtime package and no WebGL. Add `motion-reduce:animate-none` to its pulsing dot.
- **Chat thread:** shadcn `message-scroller` with `message`, `bubble` and `marker`. Why: it is shadcn's own and is made to follow streaming replies without jumps. It needs no AI SDK, the four parts come to about 4 KB of source, and `rtl: true` converts their classes.
- **Composer:** shadcn `input-group` with `textarea`, as in shadcn's chat pattern, plus a mic button that opens the voice sheet. Why: there is nothing new to install. prompt-kit `prompt-input` (1.7 KB) is the fallback if autosize and Enter handling should come ready-made.
- **Tool rows:** shadcn `trace`, without `code-block`. Why: it has running, error and pending statuses, nests lines and respects reduced motion in 1.3 KB. A worker needs one plain line per tool, so the code block can stay out.
- **Confirm card:** assistant-ui `elements-approval-card` for yes or no, and shadcn `questionnaire` for choices and free text. Why: in both, a spoken, typed or tapped answer can set the same value. The approval card takes all its state from props, and its `request`, `running`, `done` and `denied` states cover waiting, saving, saved and declined. The questionnaire works that way only when the app passes `item`, `checked` and `value`.
- **Thinking indicator:** assistant-ui `elements-thinking-indicator`. Why: it is CSS only, stops under reduced motion and weighs 0.6 KB. Restyle it so the label keeps full contrast in sunlight while the shimmer runs.
- **Streamed text:** assistant-ui `elements-streaming-text`, plain text only. Why: it reveals whole words, split on spaces, with a CSS fade. It never cuts inside a word, so Indic conjuncts and Perso-Arabic joining stay intact, and worker replies need no markdown renderer.
- **Captions:** one transcript, rendered with the chat thread parts inside an `aria-live="polite"` region and passed as `transcript` to `elements-voice-conversation` for the sheet. Copy AI Elements `transcription` with a local type only if replay with seek is needed. Why: voice and chat then show the same history with no extra component.
- **Number changes:** motion-primitives `animated-number`, edited to format with `Intl.NumberFormat(locale)` and to skip the spring under reduced motion. Why: motion is already shipped, it is 0.4 KB, it runs only during a change, and because it formats the whole string on each frame, Indian grouping (12,34,567) and native digits come out right.
- **Sheets and drawers:** shadcn `drawer` and `sheet` in a Base UI style. Why: Base UI has been shadcn's default since July 2026, the Radix-style drawer depends on vaul (last published Dec 2024), and the portals accept `dir` for right-to-left.
- **Notices:** shadcn `toast` in a Base UI style. Why: it is built on `@base-ui/react`, which the drawer already brings in, so `sonner` and `next-themes` stay out of the bundle.

Before copying the picks:

- The assistant-ui, prompt-kit and AI Elements items import lucide-react. Swap the icons for Phosphor at copy time. shadcn's own items name an icon for each library, Phosphor included.
- assistant-ui elements carry English strings in code: the captions, hints, aria labels and "you" and "ai" labels in voice-conversation, all the text in connection-state, and "Retry" and "Retrying" in error-state. Move those to the translation files. The approval card already takes its labels as props. Palette classes such as `bg-blue-500` should become theme tokens.
- shadcn's RTL guide notes a tw-animate-css issue with logical slide utilities: pass `dir` to portal content such as popovers and tooltips.
- Copy-in code can be fixed by hand where it still uses left and right classes. `rtl: true` covers shadcn's own nova styles; whether it rewrites third-party registry items was not checked.

## State props of the picks

The app drives these parts from its own state machine. Six of the eight take every state value through props and keep none of their own. `trace` keeps only whether a collapsible line is open, and `questionnaire` keeps the current question and the answers unless the app passes `item`, `checked` and `value`. It always works out each question's status itself.

| Component | Props that carry state, with allowed values | Where the state lives | Notes for the app |
|---|---|---|---|
| `elements-voice-conversation` | `mode`: `connecting`, `listening`, `thinking` or `speaking` (required). `amplitude`: a number, clamped to 0 to 1 (required). `transcript`: an array of `{ id, role, text }`, with `role` either `user` or `assistant` (required). `muted`: boolean. Callbacks: `onToggleMute`, `onInterrupt`, `onEnd`. | Props only. The component keeps no state. | Interrupt works only in `speaking`, and each button is disabled while its callback is missing. `amplitude` scales the rings in `listening` and `speaking` and re-renders the whole component on each change, so throttle it and let the 150 and 200 ms CSS transitions smooth the steps. There is no mode for tool running, waiting, saving, saved, ended or errors: keep `mode` on the one that matches the mic and show the other parts beside it. The pulse in `connecting` and `thinking` ignores reduced motion. |
| `elements-approval-card` | `state`: `request`, `running`, `done` or `denied` (required). `variant`: `default` or `destructive`. Callbacks: `onAllowOnce`, `onAlwaysAllow`, `onDeny`. Labels: `allowOnceLabel`, `alwaysAllowLabel`, `denyLabel`, `statusLabel`. Content: `title` and `subtitle` (required), `description`, `command`, `details` (label and value pairs), `icon`. | Props. Inside, it keeps only element ids and a focus ref: when the buttons give way to the receipt line, focus moves to that line. | Buttons show only in `request`, and only for the callbacks passed, so leaving out `onAlwaysAllow` gives a two-button card. `statusLabel` replaces the receipt text ("Approved, running", "Finished", "Denied"). Every label takes a translated string without code edits. There is no error state; show `elements-error-state` next to it. |
| `elements-connection-state` | `phase`: `online`, `dropped`, `reconnecting` or `resumed` (required). `attempt`: a number, shown while reconnecting. `resumedTokens`: a number, shown once resumed. `onRetry`: the Reconnect button in `dropped`. | Props only. No timers inside. | `online` renders nothing, and the app decides when `resumed` goes back to `online`. The text is fixed English written for developers ("Connection lost. The run kept going on the server.", "+N tokens"), so rewrite it for workers. |
| `elements-error-state` | `retrying`: boolean (required). `title` and `detail`: strings (required). `onRetry` (required). | Props only. | `retrying` swaps the alert (`role="alert"`) for a "Retrying" status line (`role="status"`). "Retry" and "Retrying" are fixed English. It already uses `ms-auto`, a logical class. |
| `elements-thinking-indicator` | `label`: string (required). `elapsed`: string (optional). | Props only. No timer inside. | The parent shows and hides it. A new `label` remounts the text, so each change fades in. The app formats `elapsed` itself, in the worker's locale. The dot and the shimmer stop under reduced motion. |
| `elements-streaming-text` | `segments`: an array of `{ text, mono }`, with `mono` optional (required). `count`: how many words to show (required). `streaming`: boolean (required). | Props only. No timer inside. | It splits the segments on spaces and shows the first `count` words, so the app sets the pace: pass the full word count as text arrives, or raise `count` step by step to slow the reveal. While `streaming` is true, the newest two words are tinted blue and a caret pulses. The caret ignores reduced motion and uses `ml-0.5`, a physical class. |
| `trace` (shadcn) | `TraceLine` `status`: `running`, `error` or `pending`, or left out for a finished line. `TraceCollapsible`: `open` together with `onOpenChange` (the type requires both), or neither. | `status` comes from props. Whether a line is open is kept by Base UI's collapsible unless the app passes `open`. | There is no `done` value. A finished line is one with no status, with a check in `TraceIcon` if wanted. `running` shimmers the title, `error` uses the destructive colour and `pending` dims the line to 60% opacity. `TraceDescription` holds a time or count in tabular figures. |
| `questionnaire` (shadcn, on `@shadcn/react` 0.3.1) | Root, a `<form>`: `item` with `onItemChange`, or `defaultItem`; `items`, an array of `{ name, required, disabled, choices }` (all but `name` optional) where each choice is `{ value, disabled }`; `shortcuts`: `letters` or `numbers`; `onSubmit`, `onReset`. Item, a `<fieldset>`: `name` (required), `multiple`, `required`, `invalid`, `disabled`, and `onStatusChange`, which reports `unanswered`, `answered` or `skipped`. Choice: `value` (required), `checked` or `defaultChecked`, `onChange`, `disabled`. Input: `value` or `defaultValue`, `onChange`, and `type`: `text`, `number`, `tel`, `date`, `time`, `datetime-local`, `month`, `week`, `email`, `url`, `search` or `password`. | Inside by default: the form fields hold the answers, and the primitive tracks the current question and each question's status. Pass `item` to control the current question, and `checked` or `value` to control the answers. Status can only be read, through `onStatusChange`. | With those props, a spoken answer sets `checked` on the matching choice, and moving on sets `item`. The progress part gets `current`, `first`, `last` and `total`, and each choice gets `checked`, `type` (`checkbox` or `radio`) and `shortcut`. The built-in strings are English ("Previous", "Skip", "Next", "Submit", and "Questionnaire progress", which looks like the progress label), so pass translated children. |

## Avoid

- **Vercel AI Elements as a dependency.** Its README says the project will be deprecated at the end of November 2026 and replaced by shadcn's AI Elements. Read its files for reference only.
- **AI Elements `message` and `reasoning` as shipped.** They statically import streamdown and its cjk, code, math and mermaid plugins (pkg 161, 17, 63, 87 and 155 KB; the entries overlap).
- **AI Elements `persona`.** Rive on WebGL2: 89 KB of JS, a 2.4 MB WASM file, animation files fetched from a remote blob store, and a per-frame loop.
- **AI Elements `tool` and `agent` as shipped.** Both import `code-block`, which pulls in shiki (pkg 64 KB plus grammar files). Copy them without it.
- **AI Elements `prompt-input`.** 1,464 lines with command, select and hover-card parts, for a composer that needs a text box and two buttons.
- **AI Elements `audio-player`, `context`, `inline-citation` and the canvas set.** media-chrome (pkg 41 KB), tokenlens (pkg 29 KB), a carousel and @xyflow/react serve no worker surface. A native `<audio>` element covers playback.
- **AI Elements `speech-input`.** Browser speech recognition becomes a second owner of the mic beside the voice agent.
- **Shimmers driven by JS that never stop:** AI Elements `shimmer` (also inside `plan` and `reasoning`) and motion-primitives `text-shimmer`. Use a CSS shimmer and stop it when the state ends.
- **WebGL visuals:** assistant-ui `elements-voice`, smoothui `orb` and `ai-orb-face`, React Bits `Orb`, cult-ui `ai-blob-warp` and `prompt-composer` (@paper-design/shaders-react, pkg 81 KB), libraries.dev `voice-ring` (which also opens the mic itself), and Originkit's orbs, which import three.js from esm.sh at run time and so also fail offline.
- **Effects that split text into characters:** Magic UI `text-animate` (`split("")`), motion-primitives `text-shimmer-wave` and animate-ui `primitives-texts-shimmering` (`split('')`). One span per character breaks Indic conjuncts and Perso-Arabic joining.
- **Typewriter effects on agent text:** Magic UI `typing-animation`, cult-ui `typewriter`, animate-ui `primitives-texts-typing`, React Bits `TextType` and prompt-kit `response-stream` in typewriter mode hold back text that has already arrived. cult-ui and animate-ui also cut by string index and show broken half-letters mid-word.
- **US number formats fixed in code:** assistant-ui `elements-number-ticker` (`toLocaleString("en-US")`) and Magic UI `number-ticker` (`Intl.NumberFormat("en-US")`) print 1,234,567 where an Indian reader expects 12,34,567. Edit them before use.
- **`@assistant-ui/react` runtime and tool-ui.** The runtime is pkg 274 KB, and the tool-ui repo was archived on 31 Aug 2026. The runtime-free elements cover the same ground.
- **React Bits `ShinyText` and `TextType`.** ShinyText now draws a text shine on a canvas every frame. TextType needs gsap, which ships under its own no-charge licence rather than MIT. React Bits and animate-ui both add a Commons Clause, which allows use in an app but not resale of the components.
- **vaul-based drawers:** shadcn's new-york-v4 `drawer` and cult-ui `family-drawer`. vaul was last published in Dec 2024; the Base UI drawer is maintained.
- **Kibo UI for these surfaces.** The last commit was on 4 May 2026, and it offers nothing beyond a spinner and a status dot here.
- **A2UI for now, and aisdkagents.com templates** (paid and tied to the AI SDK). See below for A2UI, and for Lenis, which this list once included.

## A2UI

A2UI is an open protocol, with renderers, for UI that an agent generates. The agent streams declarative JSON (a `createSurface` message, then components such as Card, Text and Button, with data bindings), and it can use only components from a catalogue the client registers. The site says this is "never executable code". It shows spec v1.0 and lists renderers for React, Lit, Angular, Flutter, SwiftUI and Jetpack Compose, plus community ones. The React renderer on npm is `@a2ui/react` 0.16.1 (Apache-2.0), which brings in `@a2ui/web_core` with lit and a signals library. It is not worth adopting here yet. The app owns both the agent and the client, and it needs a handful of agent surfaces: confirm card, tool row, number card, question. A typed union of tool results switched in one React component, the pattern already described in `ai-ui-libraries.md`, gives the same safety with no new runtime and keeps every string in the app's translation files. Take the catalogue idea from it: the agent names a card type and sends data, never markup. Look again if a native Android client or third-party agents arrive, because one JSON surface could then render on several platforms.

## Lenis

Lenis 1.3.29 (MIT, about 6 KB gzipped) smooths wheel scrolling by taking over the scroll position, and it needs `lenis.raf()` on every animation frame (`autoRaf` is off by default, so the app or the React wrapper runs that loop). Its defaults leave touch scrolling native (`syncTouch: false`), so on the Android phones this app targets it would change nothing a worker can see while still running a per-frame loop. In an app shell, scrolling happens inside containers (the chat thread, the voice sheet, drawers) that already manage their own position, and a page-wide smooth-scroll layer would sit on top of that logic. Leave it out of the app. On a desktop marketing page it is a matter of taste.

Update, 27 Nov: the owner asked for Lenis in the worker app, working with Motion. It now mounts in the app shell only for a mouse or trackpad with reduced motion off, and Motion's frame loop drives it. Phones never mount it, so the per-frame cost above doesn't reach them. Sheets and inner scroll areas carry `data-lenis-prevent`, which keeps it off the containers that manage their own scrolling.

## Not verified

- Nothing was built, installed or run, and nothing was tried on a phone. The sizes are gzip of raw source (`src`) or bundlephobia entry sizes (`pkg`), not measured bundles.
- The React 19 and Tailwind v4 column comes from peer ranges or is inferred. None of it was test-installed.
- The entry sizes of `@shadcn/react` for message-scroller and questionnaire. Bundlephobia cannot read a package without a root export; the whole package is 55 KB unpacked with no dependencies.
- The renderer used by libraries.dev `voice-glow`.
- How `persona` loads `rive.wasm` (bundled or from a CDN).
- Whether `rtl: true` rewrites classes in third-party registry items such as assistant-ui and prompt-kit, or only in shadcn's own styles.
- Whether assistant-ui `number-roll` rolls native digits or only Latin ones.
- The licence of the assistant-ui `elements-*` items is taken from the repo's MIT licence; the items carry no licence field. Only 27 of about 120 were read, and `elements-mobile-composer` and `elements-stopped-run` were not read beyond their imports.
- Three of the 21 shadcn AI Elements pattern pages were read (confirmation, chat, tool).
- The highlighter behind shadcn `code-block` (`use-highlighted-code`).
- Where the `shimmer` and `shimmer-none` utilities used by `trace` are defined. The base-nova item carries no CSS of its own.
- The visible progress text of `questionnaire`. The strings found in the primitive's build are "Previous", "Skip", "Next", "Submit" and "Questionnaire progress".
- Controlling `questionnaire` through `item`, `checked` and `value` is taken from its type declarations and was not tried. One open case: whether Next still moves on by itself when `item` is passed.
- The `trace` and `questionnaire` source read in full is the base-vega file. The base-nova `trace` was checked only for its dependencies, size and reduced-motion class.
- That `thinking-orbs` is free rests on its MIT licence and on the libraries.dev pricing page, which puts all libraries in the free tier.
- The licence of coss.com/ui and its `chat` item (motion and Base UI).
- Originkit's licence, which the MCP payload does not state. Only `rolling-counter` and `capsule-orb` were read.
- animate-ui's docs say reduced motion is respected; the four text primitives and the sheet read here show no handling for it.
- aisdkagents.com: only the landing page, through Exa.
- The repo has no `components.json` or `package.json` yet (three folder levels searched), so the shadcn style, icon setting and installed packages are assumptions.
