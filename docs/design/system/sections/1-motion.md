# Motion, scroll and sound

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
