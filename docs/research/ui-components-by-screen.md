# UI components by screen for Daymark

Researched 26 Nov 2026. This extends `ai-ui-libraries.md` and does not repeat its verdicts (ElevenLabs `live-waveform` for the meter, shadcn for primitives, no chat kits, no `orb` on the worker app).

Method: catalogue pages via fetch (about 17 page fetches), GitHub API for licence, last push, file lists and import lines of component source, and npm metadata. No Daymark or Vercel URL was fetched. Component weights below are line counts and import lists from source, not measured bundle sizes. Nothing was built or run, so look and feel are judged from names and source only.

## Surface A: worker app (cheap Android)

Rules used: no WebGL, no three.js, no continuous animation loop on screens the worker sits on. One `motion` import is acceptable only if the app already ships it (motion/react is the main shared cost; size not measured, unverified). Prefer CSS only.

| Screen | Pick | Library | Weight and deps | Free? | Verdict |
|---|---|---|---|---|---|
| Mic button, live sound meter | `live-waveform` inside a hand-written big round button | ElevenLabs UI https://ui.elevenlabs.io | Canvas, about 560 lines, no extra deps | Free, MIT | Already settled. Cap size, 30 fps, pause when hidden |
| Listening / thinking / speaking states | `voice-button` state logic (idle, recording, processing, success) as reference | ElevenLabs UI | 239 lines, lucide icons, reuses live-waveform | Free, MIT | Copy the state machine, restyle |
| Thinking spinner | `loader` | Kokonut UI https://kokonutui.com | 156 lines, only `cn`, no motion import | Free, MIT | Best tiny option found |
| 90-day progress ring | `animated-circular-progress-bar` | Magic UI https://magicui.design/docs/components/animated-circular-progress-bar | No `motion` import found in source, SVG plus CSS | Free, MIT | Use it, or write 20 lines of SVG. Either is fine |
| Employer balance cards | shadcn `card` | shadcn/ui | CSS only | Free | Static number. Skip tickers here |
| Offline saved state | `save-status` (has CloudOff, WifiOff icons) | Kokonut UI | 434 lines, imports `motion/react` | Free, MIT | Optional. Cheaper to write one icon plus text line |
| Toasts | `sonner` | shadcn/ui | Small | Free | Keep |
| Read-back card, tick and cross, clarifying buttons | Hand-write on shadcn `button` and `card` | none | CSS only | n/a | Code generates the text. No library earns its place |
| Share card, printable statement, consent screen | Hand-write; print CSS table, `drawer` for consent | shadcn/ui | CSS only | n/a | No library |

Reject for A, with reasons:
- ElevenLabs `orb`: three.js, R3F, drei. WebGL on cheap Android (earlier pass, unchanged).
- ElevenLabs `matrix` and `waveform` (1,658 lines): continuous rAF canvas loops, far larger than `live-waveform`. Not needed.
- libraries.dev voice ring, thinking orbs, distortion waves: continuous animation, shader status unclear (see below). Not for A.
- React Bits `VoicePill`: 517 lines JSX plus 235 lines CSS, rAF loop, pulls `@hugeicons/react`. Heavier than the ElevenLabs pair for the same job.
- Kokonut `ai-voice`: 654 lines, `motion/react`, rAF. Its source has no `getUserMedia` call, so it is a visual demo you would still have to wire to a stream. Use as a design reference only.
- Kokonut `spending-ring`, `liquid-gauge`, `metric-card`, `uptime-card`: rAF animation loops. Good on a laptop, wasteful on the worker home screen.
- Kokonut `slide-to-confirm`, `hold-button`: gesture confirm. A worker who reads little needs one big tap on a tick, not a drag or hold. Also adds `motion`.
- Aceternity, Skiper, Magic UI effects (beams, meteors, flickering grid, globe, particles): decorative, many are canvas or `motion` based, none helps a worker screen.
- Animate UI as a whole: it replaces Radix primitives with `motion`-driven ones. Adds `motion` to every dialog. Skip for A.

## Surface B: judge-facing (desktop or good phone)

Heavier is allowed. Cost flagged per row. Put B on its own routes and lazy load so it never enters the worker bundle.

| Use | Pick | Library and URL | Cost | Free? |
|---|---|---|---|---|
| Landing hero background | `Light Rays` | Magic UI https://magicui.design/docs/components/light-rays | Imports `motion/react`, one animated layer | Free, MIT |
| Landing hero background (alt, CSS-heavy) | `Aurora Background` or `Background Beams` | Aceternity https://ui.aceternity.com/components | `Beams` is SVG with `motion`. `Aurora` is CSS | Free |
| Hero headline | `Text Generate Effect` or `Hero Highlight` | Aceternity | `motion`, light | Free |
| Pitch page "tied to Wispr" flourish | `Wispr Flow Text Animation` (Labs section) | Aceternity | Not inspected. Pro status not labelled on the page | Unverified |
| Numbers (workers, rupees tracked, cost per entry) | `Number Ticker` | Magic UI https://magicui.design/docs/components/number-ticker | `motion` useSpring and useInView, small | Free |
| Feature grid, how-it-works | `Bento Grid` | Magic UI https://magicui.design/docs/components/bento-grid | CSS plus Radix icon and shadcn button. Light | Free |
| "Runs across India" map | `Dotted Map` | Magic UI https://magicui.design/docs/components/dotted-map | `svg-dotted-map`, SVG, light | Free |
| Globe alternative | `Globe` | Magic UI | `cobe` WebGL canvas. Heavy. Skip, dotted map is lighter and fits India | Free |
| Demo intro: events appearing as the worker speaks | `Animated List` | Magic UI https://magicui.design/docs/components/animated-list | `motion` AnimatePresence | Free |
| Demo intro: highlighted card | `Border Beam` | Magic UI https://magicui.design/docs/components/border-beam | `motion` | Free |
| Demo intro orb (optional, one only) | `Thinking orbs` (`thinking-orbs`) | libraries.dev https://libraries.dev | MIT, npm, page lists no deps and says five libraries total about 83 KB gzip. Earlier pass called these GPU shaders; this page does not say. Unverified | Free base, paid Pro presets and Studio |
| Demo intro orb (alt) | `orb` | ElevenLabs UI | three.js stack. Heaviest option. Only if the demo is on a laptop | Free, MIT |
| Insights charts | shadcn `chart` (Recharts) | shadcn/ui | Recharts, lazy load on staff route | Free |
| Insights KPI tiles | `metric-card`, `uptime-card` as visual reference | Kokonut UI | rAF loops, 867 and 639 lines, reduced motion handled via matchMedia | Free, MIT |
| Insights heatmap (payment delays by day) | `contribution-graph` | Kibo UI https://www.kibo-ui.com | shadcn based | Free |

### Recommended stack

A (worker, 6 items plus hand-written):
1. ElevenLabs `live-waveform` (mic meter)
2. ElevenLabs `voice-button` as state-machine reference
3. Kokonut `loader` (thinking)
4. Magic UI `animated-circular-progress-bar` (90-day ring)
5. shadcn `card`, `button`, `skeleton`, `drawer`, `sonner`
6. Hand-write: read-back card with tick and cross, clarifying question buttons, offline line, share card, print statement, consent screen

B (8):
1. Magic UI `Light Rays` (hero background)
2. Aceternity `Text Generate Effect` (headline)
3. Magic UI `Number Ticker`
4. Magic UI `Bento Grid`
5. Magic UI `Dotted Map`
6. Magic UI `Animated List` plus `Border Beam` (demo intro)
7. shadcn `chart`, with Kibo `contribution-graph` for the delay heatmap
8. One orb, lazy loaded on the demo intro only: libraries.dev `thinking-orbs` if a build check shows no WebGL, else skip it and reuse `live-waveform`

Hand-write instead: the progress ring if you want zero imports, the whole read-back flow, offline status, share card, print statement. Everything on A that is a state change should use CSS transitions.

## Paid picks, and what to avoid buying

- Free and enough: everything in the two stacks above.
- Aceternity: free tier has 100+ components. Blocks (hero sections, bento grids, stats sections, text animations), 17 templates and 5 pages are paid. Lifetime $199 (list $299), 1-year $169. Do not buy for a hackathon.
- Skiper UI: 7 of the 8 components on its homepage are Premium ($129 one time). Only `Dynamic island` was shown as Free. Full catalogue is 106+ premium components. Skip.
- libraries.dev: five libraries MIT on npm. Pro adds a Studio, presets and agent skills. Price not stated.
- React Bits: Pro exists (pro.reactbits.dev), which components are Pro could not be read. `VoicePill`, `Counter`, `CountUp` are in the public repo.
- Magic UI: all 78 listed components free. Only templates are Pro.
- Kokonut UI, Motion Primitives, Kibo UI, Eldora UI, simple-ai, ElevenLabs UI, Pipecat: no paid tier found.

## Per library record

| Library | Licence | Install | Deps | Reduced motion | Last push | Notes |
|---|---|---|---|---|---|---|
| Aceternity UI | Not stated on catalogue page; Licence page not read. Free components are copy-paste | shadcn registry copy-paste | `motion` for most; some Three or canvas (Cloud Shader, Dither Shader, 3D Globe, Vortex) | Unverified | n/a (not on GitHub) | Free 100+ components, paid blocks |
| Skiper UI | Not stated | `npx shadcn add @skiper-ui/skiperNN` | Motion.dev, Tailwind | Unverified | n/a | Mostly premium |
| Magic UI | MIT | shadcn registry copy-in | `motion`; `globe` uses cobe; `confetti` uses canvas-confetti; `dotted-map` uses svg-dotted-map | Unverified: no `useReducedMotion` found in the 16 sources checked | 26 Nov 2026 | 23.5k stars |
| libraries.dev | MIT (stated on page) | npm per effect | `img-fx` needs `three`; others list none | Unverified | n/a | Pro tier |
| aisdkagents.com/patterns | n/a | n/a | n/a | n/a | n/a | Fetch returned 429. Not read. Unverified |
| Animate UI | MIT + Commons Clause (LICENSE.md) | shadcn registry and CLI | `motion`; Radix, Base UI, React Aria underneath | Yes, stated on docs ("respected everywhere") | 15 Nov 2026 | Commons Clause forbids selling the software itself; fine for an app |
| Motion Primitives | MIT | shadcn registry copy-in | `motion` | Unverified | 28 Sep 2026 | `animated-number`, `text-shimmer`, `text-loop`, `border-trail`. Not on npm usefully (0.1.0) |
| React Bits | MIT + Commons Clause (LICENSE.md) | shadcn, jsrepo, copy; JS/TS and CSS/Tailwind variants | Mixed. Page names WebGL for Warp Text and Morph Slider; `Counter` and `CountUp` use `motion` | Unverified | 24 Nov 2026 | 52k stars. Has `VoicePill`, `PromptBar`, `CallChip`, `SloshGauge` under Micro |
| Kokonut UI | MIT | shadcn registry | `motion/react` in many; several use plain rAF | Yes in most files checked (useReducedMotion or matchMedia) | 26 Nov 2026 | About 110 components, including `ai-voice`, `amount-pad`, `save-status`, `synced-transcript`, `status-island`, `split-flap-text` |
| Eldora UI | MIT | CLI and shadcn registry | Not stated | Unverified | 26 Sep 2026 | 35 items. Cobe Globe, Terminal, text animations. Nothing needed |
| Origin UI | Moved. originui.com redirects (301) to https://coss.com/ui | Source code to copy; CLI not stated | Base UI plus Tailwind | Unverified | n/a | Licence not stated on page. Has Progress, Meter, Skeleton, Spinner. No charts. Not needed |
| Kibo UI | MIT (GitHub shadcnblocks/kibo) | `npx kibo-ui add` or shadcn CLI | shadcn, Radix, lucide | Unverified | 4 May 2026 | 41 components, none labelled AI on the site. Useful: `contribution-graph`, `ticker`, `status`, `relative-time`, `spinner`. Slow maintenance |
| simple-ai | MIT | shadcn registry | AI SDK flavoured | Unverified | 18 Nov 2026 | Docs list only Chat input, Tool, Worked. Not relevant |
| Pipecat Voice UI Kit | BSD-2-Clause | npm `@pipecat-ai/voice-ui-kit` 0.14.2 | Pipecat client transport and WebRTC | Unverified | 23 Nov 2026 | `UserAudioControl`, `ConnectButton`, `Thinking`, `TranscriptOverlay`. Needs a Pipecat server. Not a fit |
| ElevenLabs UI | MIT | shadcn registry | `orb`: three.js. `live-waveform`, `bar-visualizer`, `voice-button`: React and canvas. `shimmering-text`: motion | Unverified | 16 Nov 2026 | Also has `speech-input`, `mic-selector`, `transcript-viewer`, `scrub-bar`, `voice-picker`, `matrix` |
| 21st.dev community | Per author, not checked | Via 21st.dev | Per component | Unverified | n/a | Search "voice" shows about 35 items: Voice Input, Siri Wave, Voice Orb, Waveform, Dictation Button, Live Transcript and Vercel `Speech Input`. Licences vary, check each before copying. The 21st Magic MCP failed to authenticate in this session |

Tailwind v4 and React 19 fit: not stated on the pages read for any of these. All are shadcn-based copy-in, so they follow shadcn's v4 and React 19 support (stated in the earlier pass), but none were test-installed. Treat as unverified until the first component builds.

## Not verified

- aisdkagents.com/patterns: HTTP 429, nothing read.
- Aceternity and Skiper Licence pages: not read. Aceternity commercial use terms unknown.
- Reduced motion for Magic UI, Aceternity, Skiper, Kibo, Motion Primitives: not confirmed.
- Whether libraries.dev effects use WebGL: page lists no shader dependency, earlier pass said GPU shaders. Resolve by reading the package source before using.
- React Bits Pro versus free split beyond what the public repo contains.
- Aceternity `Wispr Flow Text Animation`: only seen as a name in the Labs list.
- All bundle sizes. Weights are line counts and imports.
- Kokonut and others on a real cheap Android phone: not tested.

## Addendum (checked after the survey)

- Aceternity `Wispr Flow Text Animation` is verified: https://ui.aceternity.com/labs/wispr-flow-text-animation . It is a Labs item (added 11 Jun 2026), text on an SVG path animated with motion, built by copying the path from wisprflow.ai. Free or Pro is not stated on the search result. For the pitch page, use the technique with our own path and our own words (for example the worker's Hinglish sentence flowing into the read-back), not Wispr Flow's path or styling, so the page does not look like a copy of the sponsor's site.
- aisdkagents.com/patterns was read in the main session: a gallery of AI SDK examples (chat clones, text and structured-output generation, OpenAI and ElevenLabs speech and transcription, image generation, Exa and Firecrawl search). No worker-app components; the structured-output pattern matches what Daymark already does.

## ElevenLabs UI, full catalogue (read from github.com/elevenlabs/ui, MIT, pushed 16 Nov 2026)

Voice components (file sizes from the repo tree; imports read from source):

| Component | Size | Depends on | Daymark use |
|---|---|---|---|
| `live-waveform` | 17 KB | canvas, `getUserMedia` | Mic meter (worker app). Already picked. |
| `voice-button` | 6 KB | `live-waveform`, lucide | State model for the mic (idle, recording, processing, success). Already picked. |
| `transcript-viewer` | 10 KB | ElevenLabs TTS character alignment, audio element | Read-back card: highlights each word as the Hindi read-back is spoken, which helps workers who read little. Needs the TTS "with timestamps" response. Worker app, no animation library. New pick. |
| `scrub-bar` | 6 KB | shadcn `progress` | Replaying the worker's own voice clip on an entry or in the statement. Worker app. New pick. |
| `audio-player` | 17 KB | | Fuller player; `scrub-bar` is enough. |
| `bar-visualizer` | 15 KB | media stream | Alternative meter for the "speaking" state. Optional. |
| `matrix` | 15 KB | canvas, continuous `requestAnimationFrame` | LED-style display. Judge-facing only (pitch page or demo intro), not the worker app. |
| `shimmering-text` | 3 KB | `motion` | "Sun raha hoon..." status text. Pulls in `motion`, so use a CSS shimmer in the worker app; fine on the pitch page. |
| `speech-input` | 14 KB | ElevenLabs Scribe realtime (WebSocket, token) | Not used: tied to ElevenLabs speech-to-text, Daymark uses Wispr. |
| `mic-selector` | 8 KB | | Not needed on phones. |
| `conversation`, `conversation-bar`, `message`, `response` | | chat layout; `response` pulls `streamdown` | Not used. |
| `orb`, `voice-picker` | 16 KB, 6 KB | three.js (voice-picker embeds orb) | Not in the worker app. One lazy-loaded orb on the pitch page at most. |
| `waveform` | 47 KB | | Too large; `live-waveform` covers it. |

Blocks (whole example pages):
- `voice-form-01`: record, ElevenLabs Scribe speech-to-text, then `generateObject` with a Zod schema fills a form. Same shape as Daymark's pipeline (we use Wispr and Anthropic `messages.parse`). Reference only. Do not copy its error handling: every failure returns an empty object, which would hide a lost entry.
- `voice-nav-01`: speech, then an LLM picks a page from the sitemap. Daymark does navigation ("90 din dikhao") with keyword code to save model calls.
- `transcriber-01`, `realtime-transcriber-01`: Scribe batch and realtime transcription with a language selector. Not used.
- `speaker-01` (45 KB), `voice-chat-01..03`, `music-player-01..02`, `pong-01`: not relevant.

Note: ElevenLabs Scribe is a speech-to-text option from the same vendor as our TTS. Its Hindi accuracy and price were not checked here; Sarvam stays the fallback unless it is measured.
