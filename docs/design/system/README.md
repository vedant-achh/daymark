Daymark is a record of work and pay that informal workers keep by speaking. Most of them use cheap Android phones, often outdoors, and many read little. Build every screen so it works by ear first and by eye second. Keep it calm and exact. India shows in the content: rupees, scripts, names. There is no ornament.

## Words

- Address the worker as "आप". Write short sentences and put one action on each screen.
- Write every string the app speaks or shows from one template in code. The screen shows exactly what the voice says. The language model never writes text the worker sees.
- Show numbers as digits and speak them as words. Use Latin digits in every script, with Indian grouping: ₹1,00,000.
- Make errors say what to do next: "आवाज़ साफ़ नहीं आई। फिर से बोलिए।" An error code alone tells the worker nothing.
- Give each action one name everywhere. The tick is "सही", and the toast after every save says "सहेज लिया".
- No emoji, no all-caps, no exclamation marks.
- Have a native speaker check every string in every language before it ships.

## Colour

- Ground every screen in `canvas`. Put cards and sheets on `surface`, and wells inside a card on `sunken`.
- Set text in `ink` and secondary text in `ink-2`. Use `ink-3` for icons, control outlines and decorative marks only. It is too faint for text.
- Keep `signal` (cobalt) for what is live or needs a tap now: the mic, the confirm tick, the primary button, links and the focus ring. Nothing decorative uses it. Put `on-signal` on every `signal` fill.
- Show money received in `paid`, on `paid-soft` when it needs a ground. Show owed money in `ink`. Money still to come is normal, so it gets no warning colour.
- Use `gap` and `gap-soft` only for a mismatch between the worker's record and the contractor's count, and always add `WarningIcon`, words and the hatch. No state is ever shown by colour alone.
- Give each employer one of the six monogram tints (`tint-1-bg` with `tint-1-fg`, through `tint-6`) in order of first mention, and keep it for good. Tints appear on monograms and nowhere else.
- Light is the default theme because it reads better in sunlight. Dark follows the phone's setting. Every text pair named in a token's note passes WCAG AA in both themes.
- Draw the focus ring as 2px solid `signal` with a 2px offset. It clears 3:1 on every surface in both themes.

## Type

- Use one family, Anek by Ek Type, from Google Fonts, self-hosted through `next/font`. Load the worker's script at start and give every other script `preload: false`.
- Anek covers Latin, Devanagari, Bangla, Gujarati, Gurmukhi, Kannada, Malayalam, Odia, Tamil and Telugu, so a new language does not change the type system. Urdu, Kashmiri and Sindhi use Noto Nastaliq Urdu, right to left. Santali uses Noto Sans Ol Chiki and Manipuri uses Noto Sans Meetei Mayek.
- Set body copy in `body` (18px). Nothing in the worker app is smaller except `caption`. Set the read-back in `readback`, screen titles and employer names in `title`, and button labels in `label`.
- Set money and day counts in `figure-l` or `figure-xl`, with `font-stretch` at 82% or 78% and tabular figures. These condensed figures are the loudest thing on any screen, so keep everything around them quiet.
- Never letter-space an Indic script, and keep its line height at 1.5 or more. No all-caps labels.
- Show Hindi in Devanagari by default, with Roman Hindi as a setting for people who read Hinglish on WhatsApp.

## Space, size and shape

- Space in 4px steps: `space-4` for card padding and the screen gutter, `space-3` between cards, `space-8` between sections.
- Make anything pressable at least `target-min` (48px). The tick, the cross and the employer chips are `target-primary` (64px). The mic is `target-mic` (96px). Put primary actions in the bottom third of the screen, where the thumb reaches.
- Make buttons and chips full pills (`radius-pill`). Cards and sheets take `radius-l`; toasts, inputs and the DayStrip track take `radius-s`. The mic is a circle. Apply this everywhere.
- Keep surfaces flat with `hairline` edges. Use `shadow-sheet` only on sheets, the read-back card and the mic.
- Use logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`) from the first line of code, so right-to-left scripts cost nothing later.

## Icons

- Use Phosphor Icons, `@phosphor-icons/react` 2.1.10. Names end in `Icon` (`MicrophoneIcon`); the bare names are deprecated. Server components import from `@phosphor-icons/react/ssr`.
- In the worker app, use `bold` at 24px for chrome and `fill` at 28 to 32px for state glyphs (mic, stop, warning). Insights and the pitch page use `regular`.
- Ship one icon family. Files copied from shadcn, ElevenLabs UI and Magic UI import lucide, so swap each for Phosphor as it is added.
- Never draw an icon by hand. The icons in use, and what each one means, are in the Icons asset group.
- Mirror `ArrowLeftIcon` in right-to-left scripts.

## Motion

- Animate transform and opacity only. Every pressable element scales to 0.97 over 120ms on press.
- Move only when the worker acts. The two exceptions are the live states: the meter while listening and the orb while thinking.
- Daymark has one orchestrated moment. A confirmed entry folds into its ledger row, the balance ticks to its new value, and the DayStrip gains a mark.
- Under reduced motion, crossfade only. Durations, curves, scrolling and sound are in "Motion, scroll and sound".

## Logo

- Use `daymark-mark.svg`: a tally stroke for a day worked beside a half sun on the horizon, which together read as a D. It is `signal` on light grounds and `on-signal` on a `signal` fill.
- Set the name in Anek Latin at weight 650. The installed app uses `daymark-app-icon.svg`.

## Avoid

- Saffron, marigold, rangoli, tricolour motifs, rounded novelty type and cartoon people.
- Gradients, glass, glows and purple.
- Red for anything except a gap, and green for paid (paid is teal).
- More than one primary button on a screen.
