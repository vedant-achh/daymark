# GodUI for Daymark

Researched 28 Nov 2026. Every claim below comes from the registry item JSON, the repository, the official docs or the npm registry. Nothing was installed and the shadcn CLI was not run, so what the CLI does to `app/globals.css` and `package.json` is read from the item files, not observed. Sizes are source characters, not bundle sizes. Nothing was tried on a phone.

## What the spec adopted

The owner made GodUI a must-have on 28 Nov, so the spec (§6.10) takes more from it than the pick list below recommends. Loading uses `skeleton`. The Log's kind filter uses `segmented-control`'s sliding pill on Base UI's `RadioGroup`, in place of Animate UI's tabs, because a single `ToggleGroup` clears its value when the pressed item is pressed again. Lab's `border-beam` makes the one pass at 90 in the design system's colours, and the about page uses `light-rays`, `bento-grid`, `world-map` and `border-beam` in place of Magic UI's. Each Lab part is read in full before it goes in, and it stays only if it respects reduced motion and costs no more than the part it replaces. Otherwise the earlier part is used. The rest of this file is the research as it was written.

## Pick list

GodUI has two parts, and neither fits Daymark well.

- The core set (34 items) is shadcn/ui re-skinned with CSS motion. Its items are built on Radix, `vaul`, `sonner` and `next-themes` and overwrite the file of the same name in `components/ui/`. Daymark's `base-nova` setup uses Base UI. Installing a core item over a Base UI file swaps the primitive underneath it.
- The Lab set (100 items) is decorative and showpiece components with no Radix. Every item imports `framer-motion`, depends on a theme item that carries a full colour palette, and most are built for a mouse or for a landing page.

The usable result is small: one low-risk install, two conditional ones, and a few ideas to borrow. If "must have" means a GodUI install in the app, `skeleton` is the safe one. The showpieces belong on the pitch page, which this research did not scope.

### By candidate

| Candidate | Screen or part | Adds or replaces | Cost | Reduced motion | Conflicts and edits needed |
|---|---|---|---|---|---|
| `@godui/skeleton` (core) | Loading state on every screen | Replaces the `base-nova` skeleton, which is `animate-pulse` with no reduced-motion variant. Adds a soft band that sweeps across the block with `translate` only | No npm packages. The item is 1.4 KB of source. It depends on `@godui/godui-motion`, which installs 35.9 KB of source in five hook files that skeleton never uses, plus 16 keyframes, 4 easing tokens, 17 animation tokens and 9 `:root` variables into the global stylesheet. On a cheap phone: one compositor-only loop per block while loading, no layout or paint. Many blocks on screen at once is untested | The sweep is hidden and the old pulse comes back. A pulse still loops, so add `motion-reduce:animate-none` to land on a static block, which matches the design system's "crossfades only" | Uses `bg-accent`, which is the blue `signal-soft` in Daymark's tokens. Change it to `bg-sunken` per the design system. The design rule against a shimmer that never stops is met only because loading ends. Check that the global CSS merge does not overwrite `--radius` or other tokens (see Install) |
| `@godui-lab/segmented-control` (Lab), conditional | Log kind filter | A fallback for the Animate UI Base tabs that the task list already picks. The sliding pill is an `m` element with a shared `layoutId`, the same technique as the employer chips | `framer-motion` only (the repo already ships `motion` 14.14.0, and `motion` 14.14.0 depends on `framer-motion` 14.14.0, so an exact pin to that version dedupes). 3.3 KB of source, no loops, no pointer handlers | `useReducedMotion` makes the pill jump with zero duration. That is an instant move, not a crossfade | Replace the `framer-motion` import and `motion.span` with `m` from `motion/react-m`, or `strict` throws. It sets `role="tablist"` and `role="tab"` with no arrow-key handling and no tab panel, so as a filter it needs `radiogroup` semantics or roving focus. Change `rounded-lg` and `rounded-md` to pills. Its theme item adds a palette (see Install). Prefer Animate UI's Base tabs unless the import rewrite there stalls |
| `@godui-lab/stepper` (Lab), conditional | Board pack steps at the CSC, only if the steps are truly in order | A read-only progress display: a line that fills and a number that morphs to a tick | `framer-motion`. 5.8 KB. No loops | `pathLength` is skipped and the line fill uses zero duration | Horizontal steps are `w-24` each, so seven first-run steps need 672 px and overflow a 360 px screen. Use the vertical form only. `origin-left` is physical and needs `origin-start` for right-to-left scripts. It is not a checklist: it has no tick control, so the Board checklist stays on Animate UI's checkbox |

### Ideas to borrow without installing anything

- The `--godui-motion` switch. `godui-motion` sets one root variable to 1 and to 0 under `prefers-reduced-motion: reduce`, and every keyframe multiplies its distance and scale by it. That is a tidy way to make CSS-only enters collapse to a fade. Daymark already has a `MotionConfig` for JS motion, so this only matters for CSS enters. Source: https://godui.design/r/godui-motion.json
- Spring curves written as CSS `linear()` lists (`ease-spring-snappy`, `ease-spring-smooth`, `ease-spring-bouncy`). They remove the need for a motion runtime on simple enters. Browser support for `linear()` was not checked here, and what an unsupported browser does with the declaration was not verified. Treat it as unconfirmed for old Android WebViews. Source: same item.
- GodUI's own motion test: a lint and a Chrome trace that fail a change which animates layout or paint (stated at https://godui.design/docs and in the README). It matches Daymark's "transform and opacity only" rule. Only the core set claims this. The Lab README says Lab is "maintained as-is", and `dynamic-island` animates `width` and `height`, so the claim does not cover Lab.

### Not scoped: the pitch page

The pitch page already has Magic UI picks (`light-rays`, `border-beam`, `bento-grid`, `dotted-map`). GodUI Lab has same-named equivalents (`light-rays`, `border-beam`, `bento-grid`, `world-map`, `marquee`, `text-animate`, `scroll-text-reveal`). None is clearly better, and a second library for the same job adds a second theme item and a second animation import path. If the owner wants GodUI visible on the pitch page, `light-rays` is the lightest: 3.4 KB of source, no npm packages, and its description says "pure CSS" with rays that sweep and breathe slowly, so it is a continuous animation. Not read in detail, and the pitch page is outside the worker app's low-end phone budget.

### Screens with no GodUI fit

Employers, an employer's page, Offline, the agent sheet, Help, Privacy, Settings, first run, and the Home and dock motion pass. The reasons are in the reject list: the agent sheet's one voice component is an orb, Settings needs Base UI switches that core only offers on Radix, and nothing in either set does the Daymark-specific parts (the DayStrip, the fold, the bars).

## Rejects

| Item | One-line reason |
|---|---|
| Core `button`, `dialog`, `alert-dialog`, `sheet`, `drawer`, `popover`, `dropdown-menu`, `tooltip`, `tabs`, `accordion`, `switch`, `checkbox`, `radio-group`, `toggle`, `toggle-group`, `slider`, `collapsible`, `hover-card`, `context-menu`, `select`, `progress`, `menubar`, `navigation-menu`, `sidebar` | Built on Radix (`radix-ui`) and overwrite the `base-nova` Base UI file of the same name. The docs say "the same Radix primitives" |
| Core `drawer` | Uses `vaul`, a different drawer from Base UI's, so the sheet behaviour the app already relies on would change |
| Core `sonner` | Pulls `sonner` and `next-themes`, both already refused in the repo, plus `lucide-react` |
| Core `input`, `textarea` | Mirror the shadcn `new-york-v4` snapshot of 1 Oct 2026 with `h-9` inputs and no motion, so no gain and a 48 px target would still need an override |
| Core `combobox` | The one core item on Base UI, but its chain pulls `@godui/button` (Radix) and `@godui/input-group`, so it still brings `radix-ui` and overwrites `button.tsx` |
| Core `command`, `calendar`, `carousel`, `input-otp` | No screen needs them. They add `cmdk`, `react-day-picker`, `date-fns`, `embla-carousel-react` or `input-otp` |
| Lab `voice-orb` | An orb. PRODUCT.md bans orbs. It also loops on a conic gradient with a 2xl blur and a `requestAnimationFrame` amplitude hook |
| Lab canvas backgrounds: `flow-field`, `warp-starfield`, `topographic-drift`, `pixel-grid`, `ascii-dither`, `particle-dissolve` | Canvas 2D frame loops, which is wasteful on a cheap phone and against "nothing loops at rest". The Product Hunt claim of "WebGL backgrounds" is not matched by the registry: these items call `getContext("2d")` |
| Lab `liquid-metaballs` | Blobs under an SVG goo filter that drift and collide continuously, with an optional cursor blob. A filter on moving content is a cost on a cheap phone, and nothing at rest should move |
| Lab `globe` | The only item confirmed to use WebGL (the `cobe` package). Same cost problem, and no screen shows a globe |
| Lab `liquid-glass-card`, `liquid-glass-lens` | `backdrop-filter` plus SVG displacement. The source says refraction works only on Chrome and Edge. The design system is flat with hairlines and one shadow, and heavy blur is a cost on low-end phones. No explicit glass ban was found in the design docs, so this is a cost and style call |
| Lab `fluid-cursor`, `image-trail`, `spotlight-card`, `spotlight-reveal`, `tilt-card`, `holographic-card`, `magnetic-button`, `encrypted-card`, `dock`, `live-cursors` | Driven by mouse position or hover, so they do nothing on a touch-only screen. This list comes from names and string matches for pointer events, not from running them |
| Lab `magic-button`, `shimmer-button`, `multi-button`, `progress-fold-button`, `border-beam`, `aurora-text` | All loop. The theme item adds `rainbow-1` to `rainbow-5` and a `god-gradient`, and `border-beam` defaults to the rainbow. The design system rules out gradient washes, and PRODUCT.md rules out fintech hustle. `border-beam` repeats forever and animates `offset-distance` |
| Lab `jelly-button`, `gooey-fab`, `mask-button` | Novelty effects (a jelly wobble, a gooey menu, a hover wipe). Daymark's press feedback is a plain CSS shrink, and a hover wipe means nothing on touch |
| Lab `confetti` | PRODUCT.md rules out confetti |
| Lab `hold-confirm-button`, `slide-confirm-button`, `swipe-deck`, `reorder-list` | Hold and drag gestures. The accessibility rules say nothing needs a hold and a gesture is never the only way |
| Lab `number-ticker`, `split-flap-display` | Replaced by the animated number already picked. `number-ticker` hard-codes the `en-US` format and starts at 0, which the repo's number rules forbid. `split-flap-display` spins characters through a Latin charset |
| Lab `dynamic-island` | Animates `width` and `height`, which is layout, against transform-only motion |
| Lab `morphing-dialog` | A card-to-modal layout morph with `backdrop-blur-sm` on its own portal and its own dialog. Daymark's entry detail is a Base UI sheet, and a large layout morph plus blur is a cost on a cheap phone |
| Lab `conversation-thread`, `prompt-composer`, `prompt-suggestions`, `agent-timeline`, `source-citations`, `agent-flow` | Chat-surface parts. The agent shows cards and answers, not a chat thread as the product. `prompt-composer` also uses blur and drag-and-drop, and has no reduced-motion string. `agent-flow` is 34.5 KB of source |
| Lab `text-animate`, `elastic-text`, `text-scramble`, `scroll-text-reveal` | Split text into characters or words (`text-animate` says "by character, word, or line"). The repo's rules refuse effects that split text into letters, and splitting by code point can break Indic conjuncts, which was not tested here |
| Lab `gravity`, `scroll-stack`, `hero-parallax`, `container-scroll`, `three-d-marquee`, `cover-flow`, `orbit-carousel` and similar | Landing-page effects with physics, parallax or scroll choreography. None is a worker screen. `gravity` adds `matter-js` |
| Lab `stack-badge`, `store-badge` | `store-badge` (App Store and Google Play badges, with a QR popover via `uqr`) serves store listings, which are "later". `stack-badge` is a 33.8 KB tech-logo wall, and the app has no logos to show |
| GodUI core theme item `godui-theme` | Not a component. It sets the shadcn colour variables (`background`, `primary`, `ring`, `radius` and more), fonts and a rainbow palette. See Install |

## What GodUI is

- Official site: https://godui.design (the docs call it "shadcn/ui, animated"). Source repository: https://github.com/LucasBassetti/godui. Licence: MIT, confirmed from the LICENSE file at https://raw.githubusercontent.com/LucasBassetti/godui/main/LICENSE and the GitHub API at https://api.github.com/repos/LucasBassetti/godui. The repo showed 149 stars on 28 Nov 2026.
- Components today: 34 core items plus 100 Lab items, counted from https://godui.design/r/registry.json (36 entries, two of them the shared theme and motion items) and https://godui.design/r/lab/registry.json (100 entries). Product Hunt says "90+": https://www.producthunt.com/products/godui. The 21st.dev listing shows 6 public components, all from the Lab set: https://21st.dev/@lucasbassetti/library/godui. The docs menu also lists an "Animated Icons" section; it was not examined, and Daymark uses Phosphor icons only.
- Dates: the repository was created on 15 Jun 2026 and last pushed on 9 Oct 2026, with the two newest commits on 3 Oct 2026 ("animated shadcn/ui drop-ins with GPU-only motion, and Lab"). Both come from the GitHub API. The maker's introduction post carries a 10 Jul 2026 date in its page data: https://www.lucasbassetti.com/blog/introducing-godui-ui-collection-for-modern-interfaces. That is the closest thing to a launch date. The exact Product Hunt launch date was not shown on the page (it said the one comment was "5mo ago"). The repo has no releases.
- Maintenance caveat: the core files carry the comment "mirrors shadcn/ui new-york-v4 ... (registry snapshot 2026-10-01)", so they track a snapshot of shadcn, not the current `base-nova` style.

## Install

Add the registries to `components.json`. This is the exact entry from https://github.com/LucasBassetti/godui (README) and https://godui.design/docs/installation:

```json
{
  "registries": {
    "@godui": "https://godui.design/r/{name}.json",
    "@godui-lab": "https://godui.design/r/lab/{name}.json"
  }
}
```

Then, for example:

```
pnpm dlx shadcn@latest add @godui/skeleton
pnpm dlx shadcn@latest add @godui-lab/segmented-control
```

Notes:

- GodUI is not in the shadcn directory index (checked https://ui.shadcn.com/r/registries.json on 28 Nov 2026), so the `registries` entry is needed. Core items depend on `@godui/godui-motion`, so the `@godui` entry is required even if only Lab items are wanted. The docs say so.
- Lab files install into `components/godui/`. Core files install over `components/ui/` and replace the existing file.
- Base UI support: none. Core is Radix on the `new-york-v4` snapshot. The one exception, `combobox`, imports `@base-ui/react` but chains to Radix through `button`. Lab has no Radix or Base UI at all, so there is nothing to conflict, but it was written for a plain-token theme.
- Every Lab item lists `@godui/godui-theme` as a registry dependency, and that item carries a full colour and shadow palette (`background`, `primary`, `ring`, `radius`, `font-sans`, `chart-1` to `chart-5`, sidebar tokens, rainbow and `god-gradient` tokens). Daymark already defines these names in its own `app/globals.css`. How the CLI merges values that already exist was not tested, so run `pnpm exec shadcn view @godui-lab/<name>` first and compare the theme item's variables with the design system's. Fetching the item JSON by URL and copying only the component file avoids the merge. Remember the item still lists `framer-motion`, which needs an exact pin to `14.14.0`.
- Dependencies are unpinned in the registry JSON. The repo pins exact versions, so each added package must be pinned by hand.
- Every Lab file needs the same edits Daymark already applies to copied parts: `framer-motion` and `motion.` become `motion/react` and `m.`, Phosphor icons replace inline icons, English strings move into the dictionary, and physical classes become logical ones. A string match found physical or direction-specific classes (`ml-`, `left-`, `origin-left` and similar) in about 45 of the 100 Lab items.
- `motion` 14.14.0 (https://registry.npmjs.org/motion/latest) depends on `framer-motion` 14.14.0 exactly, so GodUI's `framer-motion` import resolves to the same code the app already has, provided the pin matches.

## Reduced motion, as far as the source shows

- Core: a global root variable and a `prefers-reduced-motion` block in `godui-motion` turn movement into short fades. Source: https://godui.design/r/godui-motion.json.
- Lab: 92 of 100 items mention reduced motion in their source. The eight that do not are `animated-testimonials`, `animated-tooltip`, `comment-pin`, `dock`, `highlighter`, `hold-confirm-button`, `image-compare` and `prompt-composer`. A string match shows only that the source names it, not that it behaves.

## Appendix: every item

Pulled from the registry item files. "What it does" is the item's own description.

### Core registry (34 items, @godui/<name>)

| Name | Built on | npm packages the item lists | What it does (from the item) |
|---|---|---|---|
| button | Radix | radix-ui, class-variance-authority | Displays a button or a component that looks like a button. |
| dialog | Radix | radix-ui, lucide-react | A window overlaid on the primary window, rendering the content underneath inert. |
| alert-dialog | Radix | radix-ui | A modal dialog that interrupts the user with important content and expects a response. |
| sheet | Radix | radix-ui, lucide-react | Extends the Dialog component to display content that complements the main content of the screen. |
| sidebar | Radix | radix-ui, class-variance-authority, lucide-react | A composable, themeable and customizable sidebar component. |
| popover | Radix | radix-ui | Displays rich content in a portal, triggered by a button. |
| dropdown-menu | Radix | radix-ui, lucide-react | Displays a menu to the user (such as a set of actions or functions), triggered by a button. |
| tooltip | Radix | radix-ui | A popup that displays information related to an element when the element receives keyboard focus or the mou... |
| tabs | Radix | radix-ui, class-variance-authority | A set of layered sections of content (known as tab panels) that are displayed one at a time. |
| accordion | Radix | radix-ui, lucide-react | A vertically stacked set of interactive headings that each reveal a section of content. |
| switch | Radix | radix-ui | A control that allows the user to toggle between checked and not checked. |
| sonner | sonner | sonner, next-themes, lucide-react | An opinionated toast component for React. |
| drawer | vaul | vaul | A drawer component for React, built on vaul. |
| input | plain React | none | Displays a form input field or a component that looks like an input field. |
| textarea | plain React | none | Displays a form textarea or a component that looks like a textarea. |
| input-group | plain React | class-variance-authority | Display additional information or actions to an input or textarea. |
| checkbox | Radix | radix-ui, lucide-react | A control that allows the user to toggle between checked and not checked. |
| radio-group | Radix | radix-ui, lucide-react | A set of checkable buttons (known as radio buttons) where no more than one of the buttons can be checked at... |
| toggle | Radix | radix-ui, class-variance-authority | A two-state button that can be either on or off. |
| toggle-group | Radix | radix-ui, class-variance-authority | A set of two-state buttons that can be toggled on or off. |
| slider | Radix | radix-ui | An input where the user selects a value from within a given range. |
| collapsible | Radix | radix-ui | An interactive component which expands/collapses a panel. |
| hover-card | Radix | radix-ui | For sighted users to preview content available behind a link. |
| context-menu | Radix | radix-ui, lucide-react | Displays a menu to the user (such as a set of actions or functions), triggered by a right click. |
| select | Radix | radix-ui, lucide-react | Displays a list of options for the user to pick from, triggered by a button. |
| command | third-party primitive | cmdk, lucide-react | Fast, composable, unstyled command menu for React. |
| combobox | Base UI | @base-ui/react, lucide-react | Autocomplete input and command palette with a list of suggestions. |
| input-otp | third-party primitive | input-otp, lucide-react | Accessible one-time password component with copy paste functionality. |
| progress | Radix | radix-ui | Displays an indicator showing the completion progress of a task, typically displayed as a progress bar. |
| menubar | Radix | radix-ui, lucide-react | A visually persistent menu common in desktop applications that provides quick access to a consistent set of... |
| navigation-menu | Radix | radix-ui, lucide-react, class-variance-authority | A collection of links for navigating websites. |
| carousel | third-party primitive | embla-carousel-react, lucide-react | A carousel with motion and swipe built using Embla. |
| skeleton | plain React | none | Use to show a placeholder while content is loading. |
| calendar | third-party primitive | react-day-picker@latest, date-fns, lucide-react | A date field component that allows users to enter and edit date. |

### Lab registry (100 items, @godui-lab/<name>)

Columns: src KB is the item's source in thousands of characters, not a bundle size. Loop means the source has an infinite repeat, a timer or a frame loop (string match). Pointer means it reads mouse, pointer or hover events (string match). RM means the source mentions reduced motion (string match, not behaviour tested).

| Name | npm packages | src KB | Loop | Pointer | RM | What it does (from the item) |
|---|---|---|---|---|---|---|
| magic-button | none | 6.5 | yes | no | yes | A tactile 3D push button with an animated rainbow edge and shadow. |
| magic-tab | none | 11.2 | yes | no | yes | A segmented tab bar where the selected option lifts into a 3D button with an optional rainbow edge. |
| magic-input | none | 16.5 | yes | no | yes | A 3D layered text input that lifts on focus with an optional rainbow edge animation. |
| shimmer-button | none | 7 | yes | yes | yes | A button with an animated shimmering border light that speeds up on hover. |
| progress-fold-button | none | 6.3 | yes | no | yes | A button whose front face folds back to reveal a controlled progress bar while loading. |
| mask-button | none | 5.4 | no | no | yes | A button whose face wipes away on hover via an animated CSS sprite-sheet mask, revealing the label behind it. |
| magnetic-button | framer-motion | 5.1 | no | yes | yes | A button whose content is magnetically pulled toward the cursor within a sensor range, springing back on exit. |
| multi-button | framer-motion | 41.4 | yes | yes | yes | A responsive action rail where Standard reserves width, Compact collapses, Original pairs ease-out redistri... |
| progressive-card-reveal | framer-motion | 8.9 | no | yes | yes | A vertical stack of cards where one card expands to its full view while the rest collapse to compact pills,... |
| aurora-text | none | 2.2 | yes | no | yes | Gradient text with a rainbow aurora that drifts across the letters. |
| elastic-text | framer-motion | 9.9 | yes | yes | yes | Variable-font text whose weight springs up under an automatic spotlight or the pointer. |
| text-animate | framer-motion | 11.7 | no | no | yes | Staggered text entrance animations (fade, blur, slide) by character, word, or line. |
| highlighter | framer-motion, rough-notation | 3.4 | no | no | no | Hand-drawn rough-notation annotations (highlight, underline, box, circle) over text. |
| number-ticker | framer-motion | 2.9 | no | no | yes | Animates a number to its target value with spring physics when scrolled into view. |
| marquee | none | 2.6 | no | yes | yes | An infinite scrolling row or column of content that loops without a gap and pauses on hover. |
| animated-testimonials | framer-motion | 6 | no | no | no | A testimonial carousel with a shuffling image stack, word-by-word quote reveal, and autoplay. |
| dock | framer-motion | 3.9 | yes | yes | no | A macOS-style dock whose items magnify with spring physics as the pointer moves across them. |
| animated-tooltip | framer-motion | 3.2 | no | yes | no | A tooltip that springs in and tilts in 3D as the pointer moves across its trigger. |
| ascii-dither | none | 20.5 | yes | yes | yes | Renders an image or video as a live field of ASCII characters or halftone dither dots, inked by theme or so... |
| bento-grid | framer-motion | 4.5 | no | yes | yes | A modular bento layout of mixed-size cards that stagger in on scroll and lift with a spotlight on hover. |
| scroll-reveal | framer-motion | 2.8 | no | no | yes | Reveals its children with a spring as they scroll into view, with optional scroll-velocity skew. |
| gooey-stack | framer-motion | 13.6 | no | no | yes | A stack of cards that fuse with a liquid metaball bridge and collapse behind an anchor with a spring. |
| swipe-deck | framer-motion | 9.3 | no | no | yes | A physics, Tinder-style swipeable card deck with throw-to-dismiss, directional intent, and keyboard controls. |
| image-accordion | none | 4.8 | no | no | yes | A space-efficient gallery of horizontal image panels that expand on hover to reveal their caption. |
| card-swap | framer-motion | 5.4 | yes | yes | yes | A 3D stack of cards that cycles through a showcase loop, with pointer parallax and spring re-flow. |
| scroll-stack | framer-motion | 4.7 | no | no | yes | Pinned cards that scale, recede, and stack as the page scrolls, for a feature-reveal section. |
| scroll-text-reveal | framer-motion | 6.7 | no | no | yes | Kinetic typography that scrubs each word from dim to sharp as the paragraph scrolls through view, and rever... |
| liquid-image | framer-motion | 6.1 | yes | yes | yes | A hover effect that ripples and distorts an image like liquid, intensifying with cursor speed. |
| text-scramble | framer-motion | 5.4 | yes | no | yes | Characters cycle through random glyphs and resolve into the target text, like a decrypt / matrix reveal. |
| particle-dissolve | framer-motion | 9.3 | yes | no | yes | Text or an image is sampled into particles that scatter and reform, as an entrance or a transition. |
| spotlight-reveal | framer-motion | 4.6 | yes | yes | yes | A cursor-following flashlight that cuts through the top layer to expose a hidden layer beneath. |
| image-trail | none | 4.5 | no | yes | yes | Images spawn along the pointer's path, pop in, and drift away, as a portfolio-style hover effect. |
| spotlight-card | none | 2.9 | no | yes | yes | A card with a radial spotlight glow that follows the pointer, optionally lighting the border. |
| border-beam | framer-motion | 4.1 | yes | no | yes | An animated beam of light that travels around the border of its container. |
| liquid-glass-card | none | 9.2 | no | yes | yes | A glass panel that refracts the content behind it with a mouse-tracked specular highlight. |
| liquid-glass-lens | none | 8.8 | no | yes | yes | A circular glass lens that floats over your content and follows the cursor, refracting everything beneath it. |
| pixel-grid | none | 10.5 | yes | yes | yes | A grid of flickering squares with an optional cursor spotlight that lights up nearby pixels. |
| dynamic-island | framer-motion | 2.7 | no | no | yes | An Apple-inspired pill that springs between size presets while its content cross-fades. |
| tilt-card | framer-motion | 3.7 | no | yes | yes | A card that tilts in 3D toward the pointer with parallax depth and a specular glare. |
| holographic-card | framer-motion | 8.6 | no | yes | yes | A trading-card holo effect: iridescent foil, specular glare, and glitter that tilt and shift with the point... |
| animated-beam | framer-motion | 5 | yes | no | yes | An animated gradient beam that travels along a path connecting two separate nodes. |
| globe | cobe | 4 | yes | yes | yes | A draggable, auto-rotating WebGL globe with glowing location markers. |
| orbiting-circles | framer-motion | 3.4 | yes | no | yes | Icons that orbit a center point on a configurable ring, staying upright as they travel. |
| lamp | framer-motion | 3.4 | no | no | yes | A conic-gradient lamp that ignites and reveals a headline as it scrolls into view. |
| confetti | canvas-confetti | 2.2 | no | no | yes | A physics-based confetti burst with an imperative fire API for celebratory moments. |
| encrypted-card | none | 4.8 | yes | yes | yes | A card whose surface hides a live stream of scrambling ciphertext, revealed only through a soft spotlight t... |
| terminal | none | 7.5 | yes | no | yes | An animated terminal window that types out a scripted sequence of commands and output, with window chrome a... |
| spin-viewer | none | 5.7 | yes | yes | yes | A 360-degree product viewer: drag to spin an object through a sequence of frames, with optional idle auto-r... |
| otp-input | framer-motion | 5.5 | yes | no | yes | A segmented one-time-code input with auto-advance, paste-to-fill, a traveling caret, and error shake. |
| avatar-group | framer-motion | 4 | no | yes | yes | Overlapping avatars that fan apart on hover, with a +N overflow chip. |
| scroll-progress | framer-motion | 6.6 | no | no | yes | A spring-smoothed reading indicator: a pinned top bar or a fading back-to-top ring. |
| image-compare | none | 6.2 | yes | yes | no | A draggable before/after slider with clip-path reveal, keyboard support, and a pulsing handle hint. |
| segmented-control | framer-motion | 3.3 | no | no | yes | An iOS-style selector with a sliding pill that springs between options. |
| floating-toolbar | framer-motion | 2.8 | no | yes | yes | A context toolbar that springs into view with magnetic, morphing action buttons. |
| split-flap-display | framer-motion | 10.4 | no | no | yes | A Solari departure-board display. |
| stack-badge | framer-motion | 33.8 | no | yes | yes | A tech-stack wall of monochrome logo chips that stagger in on scroll and lift into their full brand color w... |
| stepper | framer-motion | 5.8 | no | no | yes | A step indicator with a spring-filled progress line and a number-to-checkmark morph. |
| resizable-header | framer-motion | 7.9 | no | yes | yes | A sticky navbar that springs into a compact, blurred floating pill as you scroll, with a shared-element act... |
| mega-menu | framer-motion | 18.7 | no | yes | yes | A Vercel-style navigation menu with a direction-aware highlight and a panel that springs and height-morphs ... |
| breadcrumbs | framer-motion | 11.5 | no | yes | yes | A breadcrumb trail with hover-fill pills, animated path changes, and an overflow that collapses into an exp... |
| filter-bar | framer-motion | 13.3 | no | no | yes | A faceted filter bar with searchable multi-select popovers, count badges, and active filters that spring in... |
| tab-bar | framer-motion | 4 | no | no | yes | A mobile bottom navigation where a shared-element blob slides under the active tab and the icon gives a hap... |
| prompt-composer | framer-motion | 15.5 | no | no | no | An AI input box with an auto-growing textarea, attachment chips, an inline model picker, and a send button ... |
| conversation-thread | framer-motion | 10.9 | yes | no | yes | A streaming AI chat surface where messages spring in, tokens reveal with a blinking caret, hover actions fa... |
| cover-flow | framer-motion | 7.1 | no | no | yes | A physics 3D cover flow: the centered slide faces front while neighbours rotate away in perspective, with m... |
| inertia-gallery | framer-motion | 6.8 | no | no | yes | A horizontal gallery you throw with the pointer. |
| morph-gallery | framer-motion | 8.4 | no | no | yes | A thumbnail grid where a tile morphs into a fullscreen detail view via a shared-element transition, with sw... |
| orbit-carousel | framer-motion | 5.9 | no | no | yes | Slides ride an arc and rotate around a pivot, tilting and receding with angular distance from the front, wi... |
| agent-flow | framer-motion | 34.5 | yes | yes | yes | A draggable, pannable node-graph that visualizes an agent workflow: labelled nodes with live run status and... |
| agent-timeline | framer-motion | 6.7 | yes | no | yes | A vertical timeline of agent steps with live status, a spring-filled connector, and collapsible reasoning o... |
| prompt-suggestions | framer-motion | 5.6 | yes | no | yes | Animated starter prompts for AI empty states that stagger in, lift on hover, and feed straight into the com... |
| source-citations | framer-motion | 8.1 | no | yes | yes | Inline numbered citation pills that spring out a rich preview card on hover, plus a collapsible source list... |
| live-cursors | framer-motion | 6.1 | yes | no | yes | Interpolated multiplayer cursors with trailing name flags and optional cursor-chat, plus a self-driving sim... |
| presence-facepile | framer-motion | 7.2 | yes | no | yes | Live avatars with animated status rings, spring join/leave, and a +N overflow that expands into a presence ... |
| comment-pin | framer-motion | 8.4 | no | no | no | Figma-style annotation pins that spring in over any surface and expand into a threaded comment popover with... |
| notification-inbox | framer-motion | 9.6 | yes | no | yes | A Linear-style notification center with time-bucketed groups, unread accent rails, swipe-to-archive, mark-a... |
| flow-field | none | 8.8 | yes | no | yes | Particles streaming along an evolving noise vector field, leaving fading trails. |
| blueprint-grid | none | 5.6 | no | yes | yes | A technical blueprint lattice (ruled lines, a dot matrix, or a perspective floor) with a diagonal light swe... |
| topographic-drift | none | 9.7 | yes | no | yes | Slowly drifting topographic contour lines: an animated elevation map drawn with marching squares on a Canvas. |
| liquid-metaballs | none | 7.5 | yes | yes | yes | Gooey blobs that drift, collide, and merge under an SVG goo filter, with an optional cursor blob. |
| light-rays | none | 3.4 | no | no | yes | Volumetric god-rays that slowly sweep and breathe, with optional film grain. |
| warp-starfield | none | 8.6 | yes | yes | yes | A depth starfield you fly through. |
| hold-confirm-button | framer-motion | 6.9 | no | no | no | Press and hold to confirm a destructive action; a radial fill commits at 100% and releasing early cancels. |
| slide-confirm-button | framer-motion | 9.6 | yes | no | yes | A drag-to-confirm thumb for high-stakes actions that snaps past a threshold and springs back otherwise. |
| jelly-button | none | 4.3 | no | no | yes | A squishy button that deforms on press and springs back with a jelly wobble, running entirely on the compos... |
| gooey-fab | framer-motion | 8.2 | no | no | yes | A floating action button that gooey-morphs to extrude its satellite actions like liquid metaballs. |
| voice-orb | none | 4.9 | yes | no | yes | A Siri-style audio-reactive orb that breathes when idle, pulses while listening, and swells with the voice ... |
| morphing-dialog | framer-motion | 7.8 | no | no | yes | A card that physically morphs into a modal through a shared layout, then springs back on close. |
| reorder-list | framer-motion | 4 | no | no | yes | A drag-to-reorder list where items lift on grab, spring to place, and neighbours flow around them. |
| fluid-cursor | none | 6 | yes | yes | yes | A spring-lagged blend-mode cursor that trails the pointer and swells over interactive elements. |
| world-map | dotted-map, framer-motion | 7.9 | yes | no | yes | A dotted world map that draws animated arcs between locations, with pulsing endpoint pins. |
| gravity | matter-js | 12 | yes | no | yes | A physics playground where elements fall, pile, collide, and can be dragged and flung. |
| hero-parallax | framer-motion | 5.8 | no | yes | yes | A scroll-driven grid of cards that drift in alternating directions on a tilted perspective plane. |
| scroll-timeline | framer-motion | 5.1 | no | no | yes | A scrollytelling timeline whose progress line grows as you scroll, revealing entries with sticky labels. |
| container-scroll | framer-motion | 3.1 | no | no | yes | A device frame that un-tilts from a 3D perspective and scales to rest as you scroll, for a product hero sec... |
| three-d-marquee | framer-motion | 2.8 | yes | no | yes | A perspective grid of images whose columns drift in alternating directions on a tilted plane. |
| sticky-scroll | framer-motion | 5.4 | no | no | yes | A pinned two-column reveal where scrolling the text steps a synced visual panel through each item. |
| beam-draw | framer-motion | 2.7 | no | no | yes | SVG beams that draw themselves along scroll progress with a soft glow. |
| app-showcase | framer-motion | 15.6 | yes | yes | yes | A realistic iPhone or Android device frame that shows your app on screen, with scroll, loop, carousel, and ... |
| store-badge | framer-motion, uqr | 11.7 | no | yes | yes | App Store and Google Play download badges with light/dark finishes, a hover sheen, and an optional scan-to-... |

