# Where the components come from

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

## Demo or Later

Demo: tokens, Anek Latin and Devanagari, Phosphor, MicDock, ReadbackCard with the fold, QuestionChips, BalanceCard, DayStrip, EmployerChip, LedgerRow, toasts, first run, PermissionPrimer, InstallSheet, manifest and icons, sounds, Insights on seeded data with Lenis.

Later: the pitch page sections, fonts for other scripts (they switch on with each language), push, share-target polish, ClipPlayer, store listings, a high-contrast theme, right-to-left layouts for Urdu. Use logical CSS properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`) from the first line of code so right-to-left costs nothing later.
