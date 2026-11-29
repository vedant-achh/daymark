# Daymark design system

Written 26 Nov 2026. This file is the code-side copy of the published design system (https://claude.ai/artifact/TQybXtBysVdorHKadM3tNq). It covers the worker app (installable web app), the staff Insights page and the pitch page. Nothing here is product code yet: the hard gate in the design spec still applies, so the Tailwind block at the end is copied into `app/globals.css` only when the build starts.

## Direction

Daymark is a record that informal workers keep by voice, on cheap Android phones, often outdoors, often without reading much. It also has to impress judges in a few minutes. The look is calm, exact and modern, like a good instrument.

India shows up in the content: rupees with lakh grouping, real scripts set well, real names and places. There is no saffron or marigold, no rangoli or tricolour motifs, no rounded novelty type, no cartoon people and no gradient washes.

Boldness goes in one place: the figures. Money and day counts are set in condensed, heavy Anek numerals, and days worked show as a strip of marks (the DayStrip). Everything around them stays quiet.

The app is light-first because a bright screen reads better in sunlight on a site. Dark mode follows the phone's setting.

## Colour

All pairs below were checked for WCAG 2 contrast on 26 Nov (script in the session scratchpad). Values are sRGB hex converted from OKLCH.

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#f7f9fc` | `#11151b` | Page background |
| `surface` | `#fdfeff` | `#1b1f27` | Cards, sheets, the read-back card |
| `sunken` | `#edf0f4` | `#0b0e14` | Wells, the DayStrip track, skeletons |
| `hairline` | `#dce0e5` | `#30363f` | Dividers and card edges. Control outlines use `ink-3` |
| `ink` | `#121926` | `#f1f4f7` | Text and owed amounts. 16.7:1 on canvas (light), 16.5:1 (dark) |
| `ink-2` | `#515865` | `#acb1bc` | Secondary text. 6.8:1 light, 8.5:1 dark |
| `ink-3` | `#878c96` | `#7b808a` | Icons, control outlines and marks; too faint for text. 3.2:1 light, 4.6:1 dark |
| `signal` | `#2f59df` | `#729afb` | The live colour: mic, confirm tick, primary buttons, focus ring, links. 5.5:1 on canvas light, 6.7:1 dark |
| `on-signal` | `#fafcfe` | `#090f1d` | Text and icons on `signal`. 5.7:1 light, 7.0:1 dark |
| `signal-soft` | `#e5efff` | `#222d47` | Listening sheet, selected chip |
| `paid` | `#00736a` | `#5cd5c7` | Money received, settled weeks. 5.7:1 on surface light |
| `paid-soft` | `#dff6f2` | `#122f2b` | Paid row background |
| `gap` | `#c22826` | `#ed756a` | A mismatch: days or money that do not add up. 5.8:1 on surface light |
| `gap-soft` | `#ffeae7` | `#3f221f` | Gap row background, drawn with a hatch |
| `scrim` | `rgb(18 25 38 / .32)` | `rgb(0 0 0 / .6)` | The backdrop behind an open sheet |

Rules:
- `signal` means "live or act now". The mic, the confirm tick and the focus ring use it. Nothing decorative does.
- Owed money is `ink`. Money still to come is normal, so it gets no warning colour. Red (`gap`) appears only when the record and the contractor's count disagree.
- Paid is teal rather than green so it stays apart from red for people with red-green colour blindness. Every state also carries an icon, a word and a sound. Colour never works alone.
- The focus ring is 2px solid `signal` with a 2px offset. It clears 3:1 on every surface in both themes.
- Each employer gets one of six tints for their monogram chip, so a worker can recognise "Sharma ji" by colour and first letter. The tints appear only on monograms.

| Tint | Light bg / fg | Dark bg / fg | Contrast light / dark |
|---|---|---|---|
| `tint-1` teal | `#caf1f0` / `#005b5c` | `#093b3b` / `#a0e7e6` | 6.5 / 8.9 |
| `tint-2` ochre | `#f6e6cb` / `#664600` | `#403012` / `#f0d3a3` | 7.0 / 8.8 |
| `tint-3` plum | `#f8dff5` / `#683964` | `#41293f` / `#f3c7ee` | 7.1 / 8.8 |
| `tint-4` olive | `#ddeed4` / `#375822` | `#28391e` / `#c4e2b4` | 6.7 / 8.9 |
| `tint-5` violet | `#ece2ff` / `#554077` | `#372d49` / `#deceff` | 7.1 / 8.8 |
| `tint-6` clay | `#ffe0d2` / `#743b1f` | `#482a1d` / `#ffcab2` | 7.1 / 8.8 |

## Type

One family, Anek by Ek Type, from Google Fonts, self-hosted through `next/font`.

Why Anek: on 26 Nov six candidates were rendered with real strings (`₹4,200 बाकी`, `₹1,00,000`, the read-back sentence, conjuncts like क्ष, त्र, ज्ञ, द्धि). Anek, IBM Plex and Noto kept tabular figures aligned; Mukta and Hind did not. Anek also has a width axis, which is what makes the condensed figures possible. And it is one family across ten scripts: Latin, Devanagari, Bangla, Gujarati, Gurmukhi, Kannada, Malayalam, Odia, Tamil and Telugu all returned 200 from Google Fonts on 26 Nov. When Daymark adds Tamil or Bengali, the type system does not change.

Scripts Anek does not cover:
- Urdu, Kashmiri and Sindhi (Perso-Arabic): Noto Nastaliq Urdu, set right to left.
- Santali (Ol Chiki): Noto Sans Ol Chiki.
- Manipuri (Meetei Mayek): Noto Sans Meetei Mayek.

Scale (worker app):

| Style | Size / line | Weight | Width | Use |
|---|---|---|---|---|
| `figure-xl` | 56 / 56 | 700 | 78% | The one big number: a balance answer, the 90-day count |
| `figure-l` | 32 / 34 | 650 | 82% | Amounts on balance cards and ledger rows |
| `title` | 26 / 36 | 600 | 100% | Screen titles, employer names on cards |
| `readback` | 22 / 34 | 500 | 100% | The read-back sentence |
| `body` | 18 / 28 | 400 | 100% | Everything else |
| `label` | 15 / 22 | 600 | 100% | Button and chip labels |
| `caption` | 14 / 21 | 400 | 100% | Dates, provider badge, small print |

The pitch page adds `display` at 64 / 64, weight 650, width 85%.

Rules:
- Numbers are Latin digits with Indian grouping: `new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })` gives `₹1,00,000`.
- Any column of numbers uses `font-variant-numeric: tabular-nums`.
- No letter-spacing on Indic scripts (it breaks the headline bar that joins Devanagari letters). Indic text keeps a line height of at least 1.5.
- No all-caps labels, no small-caps eyebrows.
- The screen script follows the worker's language: Devanagari for Hindi. A setting switches Hindi to Roman letters for people who read Hinglish on WhatsApp. Saaras can return romanised text directly (its `translit` mode).
- Load only the active script's font file at start. In `next/font`, the other scripts get `preload: false`.

## Space, size and shape

- Spacing steps on a 4px base: 4, 8, 12, 16, 24, 32, 48, 64.
- Touch targets: `target-min` 48px, `target-primary` 64px for the tick, the cross and employer chips, `target-mic` 96px for the mic.
- `dock-h` is the dock's height above the safe area, 139px: 8px of padding, the 96px mic, a 4px gap, its 22px label, 8px and the 1px rule. A screen pads its foot by `dock-h`, the safe area and 24px, so nothing sits under the dock.
- Primary actions sit in the bottom third of the screen, where a thumb reaches.
- Shape rule, applied everywhere: buttons and chips are full pills; cards and sheets use 20px corners; small surfaces (toasts, inputs, tags) use 12px; the mic is a circle.
- Elevation is mostly flat with hairlines. One shadow, `shadow-sheet`, lifts sheets, the read-back card and the mic: `0 1px 2px rgba(18,25,38,0.06), 0 12px 32px -8px rgba(18,25,38,0.18)` in light, `0 1px 2px rgba(0,0,0,0.3), 0 16px 40px -8px rgba(0,0,0,0.55)` in dark.

## Motion

| Token | Value | Use |
|---|---|---|
| `press` | 120ms, `scale(.97)` | Every pressable element |
| `small` | 180ms | Chips, toasts, the DayStrip mark |
| `card` | 240ms | The read-back card entering |
| `sheet` | 320ms on the drawer curve | Drawers and the listening sheet |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Entrances, presses |
| `ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Things moving on screen |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets |
| `spring-fold` | `{ type: "spring", duration: 0.35, bounce: 0 }` | The read-back card folding into a ledger row |
| `spring-confirm` | `{ type: "spring", duration: 0.45, bounce: 0.15 }` | The tick confirming |

Rules:
- Animate transform and opacity only. Exits are faster than entrances.
- Continuous motion only while something is live: the sound meter while the mic is open, the thinking orb while the server works. Nothing loops at rest.
- The one orchestrated moment: a confirmed entry folds into its ledger row, the balance number ticks, and the DayStrip gains its mark. Everything else moves only when the worker acts.
- Reduced motion: crossfades only. The meter shows stepped bars without smoothing.

Implementation:
- `LazyMotion` loads `domMax` asynchronously after first paint, because the fold uses layout animation, which `domAnimation` lacks. Components use `m` from `motion/react-m`. `strict` is on.
- Components copied from ElevenLabs UI, Magic UI and Animate UI import `motion`, which would pull in the full bundle (or throw under `strict`). Each copied file gets `motion.` swapped for `m.` when it is added.
- `MotionConfig reducedMotion="user"` wraps the app.
- Press states are plain CSS transitions, which keep running when the main thread is busy.

## Scroll (Lenis)

Lenis 1.3.29 runs on the pitch page, on Insights and, since 27 Nov, in the worker app's shell. It mounts only for a mouse or trackpad (`(pointer: fine)`) with reduced motion off, so phones keep native touch scrolling.

- Use `ReactLenis root` with `autoRaf: false` and drive it from Motion's frame loop, the pattern in Motion's own Lenis docs, so `useScroll` keeps working.
- `syncTouch` stays at its default, `false`, so phones keep native touch scrolling. Forcing touch sync on cheap Android usually makes scrolling worse.
- Drawers, dialogs and inner scroll areas get `data-lenis-prevent`. Call `lenis.stop()` while a sheet is open and `lenis.start()` after.
- Do not mount Lenis when the user prefers reduced motion.

On phones, smoothness comes from instant press feedback, transform-only motion and a layout that never jumps.

## Sound and haptics

The app speaks, so it also needs a small set of sounds. Each is a static file under 300ms:
- `listen-start` and `listen-stop`: two short rising and falling notes around the mic.
- `saved`: a soft confirm when an entry is stored.
- `attention`: before a question or a gap warning.
- `error`: unclear audio or a failed save.

On Android, `navigator.vibrate(10)` marks the mic opening and `[8, 40, 8]` marks a save. iPhone Safari has no Vibration API, so sound carries it there.

Fixed spoken phrases ("सुन रहा हूँ", "सही है?") are pre-rendered static audio per language. Only read-backs with names and amounts go through text-to-speech, which is ElevenLabs. Sarvam Bulbul is proposed as a cheaper voice for the 11 languages it covers; the owner decides.

## Icons

Phosphor Icons, `@phosphor-icons/react` 2.1.10 (MIT, about 1,500 icons, six weights).

- Import by name with the `Icon` suffix (`MicrophoneIcon`); the bare names are deprecated in 2.1. Import each icon from its own file under `@phosphor-icons/react/dist/ssr/`, as in `import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone"`. The `ssr` files use no React context, so they render in Server Components, and since Daymark sets no `IconContext`, Client Components use them too and lose nothing. One file per icon means only the icons in use get compiled. Phosphor's README and the Next.js local development guide both advise this, and Next.js doesn't optimise this package's barrel import by default.
- Worker app: `bold` at 24px for chrome, `fill` at 28 to 32px for state glyphs. Insights and pitch: `regular`.
- One family ships. shadcn, ElevenLabs UI and Magic UI files arrive with lucide imports. Swap them for Phosphor when each file is added (a few icons each). Check at build time whether the shadcn CLI's `iconLibrary` setting can do this on install. If it cannot, edit by hand.
- Never hand-draw an icon. If Phosphor lacks one, compose from what it has.

| Meaning | Icon |
|---|---|
| Speak | `MicrophoneIcon` (fill) |
| Stop | `StopIcon` (fill) |
| Yes, correct | `CheckIcon` (bold, inside the signal disc) |
| No, wrong | `XIcon` (bold) |
| Filled from memory | `ClockCounterClockwiseIcon` |
| Gap or mismatch | `WarningIcon` (fill) |
| Money received | `HandCoinsIcon` (fill) |
| Waiting for network | `CloudSlashIcon` |
| Weekly hisaab | `CalendarCheckIcon` |
| Send to WhatsApp | `WhatsappLogoIcon` |
| Play my clip | `SpeakerHighIcon` |
| iPhone share button (install help) | `ExportIcon` |
| Back | `ArrowLeftIcon` (mirrored in right-to-left scripts) |
| Settings | `GearSixIcon` |
| UPI screenshot | `ReceiptIcon` |
| Add to Home Screen (install help) | `PlusSquareIcon` |
| Android install button | `DownloadSimpleIcon` |
| Microphone blocked | `MicrophoneSlashIcon` |
| Change language | `TranslateIcon` |
| Type (the dock) | `KeyboardIcon` |
| Add by hand (the dock) | `PlusCircleIcon` |
| Everything (the list of screens) | `ListIcon` |
| Log (all entries) | `ListBulletsIcon` |
| Employers | `UsersThreeIcon` |
| Board (the days a board counts) | `IdentificationCardIcon` |
| Open a screen (a row's caret) | `CaretRightIcon` (mirrored in right-to-left scripts) |
| Cards waiting for a tick | `HourglassMediumIcon` |
| Key not set | `WarningCircleIcon` (fill) |

## Components

The Round 2 spec's §6.10 (27 Nov) picks a part for every screen. Where this table and §6.10 differ, §6.10 wins.

| Component | Built from | States | Tier |
|---|---|---|---|
| MicDock | ElevenLabs `live-waveform` for the meter, state model from ElevenLabs `voice-button`, `thinking-orbs` (libraries.dev) for thinking, ElevenLabs `shimmering-text` for the status line | idle, listening (with a 28-second ring), thinking, speaking, waiting for yes or no, disabled | Demo |
| ReadbackCard | shadcn `card`, ElevenLabs `transcript-viewer` to light each word as it is spoken. The fold-into-a-row idea comes from the tool-approval pattern on aisdkagents.com | reading, waiting, confirmed (folds into a LedgerRow), rejected ("क्या गलत है?") | Demo |
| QuestionChips | shadcn `button` as 64px pills with employer monograms. The pattern is the multiple-choice question on aisdkagents.com | one question, two to five answers, plus "कोई और" | Demo |
| BalanceCard | Own markup on `surface`, motion-primitives `animated-number` for the amount, formatted with `Intl.NumberFormat` in the worker's locale | owed, settled, gap | Demo |
| DayStrip | Own component, about 30 lines: one 6 by 28px mark per day, 3px apart, weeks 8px apart, on a `sunken` track. Four weeks fit a phone card; the 90-day page stacks one strip per week | worked (ink), paid (paid), today (signal outline), gap (gap stripes), off (hairline) | Demo |
| EmployerChip | Own: monogram on a tint, name in `label` | default, selected | Demo |
| LedgerRow | Own, rows enter through Magic UI `animated-list` | confirmed, from memory (dashed underline plus icon), queued offline, corrected (struck through, links to the fix) | Demo |
| Toast | shadcn `toast` in the Base UI style | saved, queued, error | Demo |
| ConsentCard | Animate UI switch, Base UI version (`components-base-switch`), for the three separate consents | off, on | Demo |
| PermissionPrimer | Own sheet | before the browser prompt, after denial | Demo |
| InstallSheet | shadcn `drawer` | Android (one button), iPhone (spoken steps showing the share icon) | Demo |
| ClipPlayer | ElevenLabs `scrub-bar` | playing, paused | Later |
| Insights | shadcn `chart`, `tabs` (Animate UI version), `table`; Kibo `contribution-graph` for payment delays | | Demo, seeded data |
| Pitch page | Magic UI `light-rays`, Aceternity `text-generate-effect`, a text-on-path moment in our own words and path, Magic UI `border-beam` (libraries.dev also has one) around the phone, `bento-grid`, `dotted-map` | | Later, unless Round 2 asks for a site |

Not used: Skiper UI (mostly paid), the chat kits' runtimes (assistant-ui's runtime, prompt-kit, AI Elements as a dependency; the agent sheet copies assistant-ui's runtime-free elements, per §6.10), WebGL pieces in the worker app (ElevenLabs `orb`, libraries.dev `metal-fx` and `img-fx`, Magic UI `globe`), libraries.dev `liquid-gooey` (no screen needs it), Kokonut slide and hold gestures. aisdkagents.com components are mostly Premium and sit behind a bot checkpoint, so its patterns are used as references only.

## Flows and states

### Home is one screen with a state machine

```
idle ──tap mic──▶ listening ──stop or 28 s──▶ thinking ─┬─▶ readback ──haan──▶ saved ──▶ idle
                                                        ├─▶ question ──answer──▶ readback
                                                        ├─▶ balance ──▶ idle
                                                        └─▶ unclear ──▶ listening
readback ──nahi──▶ "क्या गलत है?" ──▶ listening (correction)
no network at stop ──▶ queued (clip kept on the phone) ──▶ readback when back online
mic denied ──▶ PermissionPrimer (spoken steps to allow it again)
```

| State | On screen | Spoken | Sound |
|---|---|---|---|
| idle | Greeting, balance cards, DayStrip, mic at the bottom | nothing | none |
| listening | Sheet rises to 40%, live meter, "सुन रहा हूँ…", stop button, 28-second ring | nothing | `listen-start` |
| thinking | Thinking orb at 64px, "समझ रहा हूँ…" | "एक पल…" if it takes over 4 seconds | `listen-stop` |
| readback | ReadbackCard; words light up as spoken; tick and cross at 64px | the read-back, ending "सही है?" | none |
| waiting | Small "बोलिए: हाँ या नहीं" under the card; the mic opens only after speech ends | nothing | none |
| question | One question, employer chips | the question | `attention` |
| saved | Card folds into its row, balance ticks, DayStrip gains a mark, toast "सहेज लिया" | nothing | `saved` |
| balance | `figure-xl` takeover: "शर्मा जी पर ₹4,200 बाकी", breakdown rows, gap highlighted | the answer | none |
| queued | Row with `CloudSlashIcon` | "आवाज़ सेव हो गई, नेटवर्क आते ही हिसाब बन जाएगा" | `saved` |
| unclear | "आवाज़ साफ़ नहीं आई। फिर से बोलिए।" with the mic ready | the same line | `error` |

### First run, about 90 seconds and mostly by voice

1. One large "शुरू करें" button. The tap unlocks audio playback, which iPhone and Android both require.
2. Language: the app speaks each language's name in that language, and each name is shown in its own script. Tap or say one.
3. Spoken consent naming every service that hears the audio. Record-keeping is the only switch turned on here; statistics and voice training are asked later, separately.
4. Mic primer: "अब फ़ोन माइक की इजाज़त माँगेगा। 'Allow' दबाइए।" with an arrow toward where the browser shows its prompt. Then the real prompt.
5. First employer by voice: "आप किसके यहाँ काम करते हैं?" creates the first EmployerChip.
6. First entry, guided. Read-back, "haan", saved. The DayStrip gets its first mark. After it, the worker has seen the whole loop once.
7. Install offer, only now that the worker has seen it work.

### Home, idle

```
┌────────────────────────────┐
│ नमस्ते रमेश जी          ⚙ │
│                            │
│ (श) शर्मा जी               │
│     ₹4,200 बाकी            │  ← figure-l, ink
│     ▮▮▮▮▮▯ ▮▮▮▮▮▮ ▮▮▮…     │  ← DayStrip, this employer
│ (व) वर्मा जी               │
│     हिसाब पूरा ✓           │  ← paid
│                            │
│ 90 दिन: 41 / 90            │
│                            │
│          ( mic )           │  ← 96px signal disc, thumb zone
└────────────────────────────┘
```

### Read-back

```
┌────────────────────────────┐
│ आज, शर्मा जी, पूरा दिन,    │  ← readback style, words light as spoken
│ 700 रुपये।                  │
│ एडवांस 500।                │
│ 700 ┄┄ पिछली बार जैसा ⟲    │  ← from memory: dashed underline + icon
│                            │
│ सही है?                    │
│   ( ✕ )          ( ✓ )     │  ← 64px; tick is signal, cross is outline
│ बोलिए: हाँ या नहीं          │
└────────────────────────────┘
```

## Copy

- Address the worker as "आप". Short sentences. One action per screen.
- The screen shows the same words the app speaks. Code writes both from one template; the language model writes neither.
- Numbers are digits on screen and spoken as words.
- Errors say what to do next ("फिर से बोलिए"). An error code alone tells the worker nothing.
- The same action keeps the same name everywhere: the tick is "सही", and the toast after it says "सहेज लिया".
- Every string in every language is checked by a native speaker before it ships.

## Install on Android and iPhone

Checked against WebKit, MDN-derived and vendor docs on 26 Nov:
- Android Chrome fires `beforeinstallprompt`. Daymark shows its own install button after the first saved entry. The manifest's `share_target` lets a worker share a UPI screenshot straight into the app.
- iPhone and iPad have no install prompt and no `beforeinstallprompt`. Installing is Share, then Add to Home Screen. Since iOS 26, every site added that way opens as a web app by default.
- iPhone has no share target, so the UPI screenshot uses a file picker there.
- On iPhone, Web Push works only inside the installed app, and only after the worker taps to allow it (iOS 16.4 and later).
- Safari 26 added PCM and ALAC recording to MediaRecorder. Daymark records raw PCM through Web Audio and encodes 16 kHz WAV itself, which Wispr requires and Saaras accepts. The same code runs on both platforms.

What the design needs:
- Manifest: `name`, `short_name` "Daymark", `start_url` "/?src=app", `display` "standalone", `background_color` = `canvas`, icons at 192 and 512, a maskable 512 with the mark inside the central 80%, and an opaque 180px `apple-touch-icon`.
- `theme_color` per scheme: two `<meta name="theme-color">` tags with `media="(prefers-color-scheme: …)"`, `#f7f9fc` and `#11151b`.
- `viewport-fit=cover`, with `env(safe-area-inset-*)` padding on the header and the mic dock.
- Standalone mode has no browser back button, so every sub-page has its own back button.
- InstallSheet on iPhone appears only in a Safari tab (`navigator.standalone === false`), after the first saved entry. It speaks the steps and shows the share icon.
- Audio on iPhone: create and resume one `AudioContext` on the mic tap, then play the read-back through it. This needs testing on a real iPhone.

Status to state plainly: it installs on both platforms; the voice loop has been tested on Android only until an iPhone runs it.

Later: a Play Store listing through a Trusted Web Activity (Bubblewrap); an App Store listing needs a native wrapper such as Capacitor.

## Demo or Later

Demo: tokens, Anek Latin and Devanagari, Phosphor, MicDock, ReadbackCard with the fold, QuestionChips, BalanceCard, DayStrip, EmployerChip, LedgerRow, toasts, first run, PermissionPrimer, InstallSheet, manifest and icons, sounds, Insights on seeded data with Lenis.

Later: the pitch page sections, fonts for other scripts (they switch on with each language), push, share-target polish, ClipPlayer, store listings, a high-contrast theme, right-to-left layouts for Urdu. Use logical CSS properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`) from the first line of code so right-to-left costs nothing later.

## Tailwind v4 tokens

Copied into `app/globals.css` when the build starts. shadcn's variable names map onto Daymark's.

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

:root {
  --canvas: #f7f9fc; --surface: #fdfeff; --sunken: #edf0f4; --hairline: #dce0e5;
  --ink: #121926; --ink-2: #515865; --ink-3: #878c96;
  --signal: #2f59df; --on-signal: #fafcfe; --signal-soft: #e5efff;
  --paid: #00736a; --paid-soft: #dff6f2; --gap: #c22826; --gap-soft: #ffeae7;
  --shadow-sheet: 0 1px 2px rgb(18 25 38 / .06), 0 12px 32px -8px rgb(18 25 38 / .18);
  --scrim: rgb(18 25 38 / .32);
  --dock-h: 139px; /* the dock above the safe area */

  /* shadcn names */
  --background: var(--canvas); --foreground: var(--ink);
  --card: var(--surface); --card-foreground: var(--ink);
  --popover: var(--surface); --popover-foreground: var(--ink);
  --primary: var(--signal); --primary-foreground: var(--on-signal);
  --secondary: var(--sunken); --secondary-foreground: var(--ink);
  --muted: var(--sunken); --muted-foreground: var(--ink-2);
  --accent: var(--signal-soft); --accent-foreground: var(--ink);
  --destructive: var(--gap); --border: var(--hairline); --input: var(--hairline); --ring: var(--signal);
  --radius: 20px;
}

.dark {
  --canvas: #11151b; --surface: #1b1f27; --sunken: #0b0e14; --hairline: #30363f;
  --ink: #f1f4f7; --ink-2: #acb1bc; --ink-3: #7b808a;
  --signal: #729afb; --on-signal: #090f1d; --signal-soft: #222d47;
  --paid: #5cd5c7; --paid-soft: #122f2b; --gap: #ed756a; --gap-soft: #3f221f;
  --shadow-sheet: 0 1px 2px rgb(0 0 0 / .3), 0 16px 40px -8px rgb(0 0 0 / .55);
  --scrim: rgb(0 0 0 / .6);
}

@theme inline {
  --color-background: var(--background); --color-foreground: var(--foreground);
  --color-card: var(--card); --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover); --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary); --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary); --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted); --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent); --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive); --color-border: var(--border);
  --color-input: var(--input); --color-ring: var(--ring);
  --color-canvas: var(--canvas); --color-surface: var(--surface); --color-sunken: var(--sunken);
  --color-ink: var(--ink); --color-ink-2: var(--ink-2); --color-ink-3: var(--ink-3);
  --color-signal: var(--signal); --color-on-signal: var(--on-signal); --color-signal-soft: var(--signal-soft);
  --color-paid: var(--paid); --color-paid-soft: var(--paid-soft);
  --color-gap: var(--gap); --color-gap-soft: var(--gap-soft);

  /* next/font variables: Anek_Latin and Anek_Devanagari with axes: ["wdth"] */
  --font-sans: var(--font-anek-latin), var(--font-anek-devanagari), system-ui, sans-serif;

  --radius-s: 12px; --radius-l: 20px; --radius-pill: 9999px;
  --shadow-sheet: var(--shadow-sheet);
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
}

@layer base {
  body { background: var(--background); color: var(--foreground); font-size: 18px; line-height: 1.55; }
  :focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
  .figure { font-variant-numeric: tabular-nums; font-stretch: 78%; font-weight: 700; line-height: 1; }
}
```

The six employer tints live as `--tint-1-bg` … `--tint-6-fg` in the same two blocks, with the values from the tint table above.
