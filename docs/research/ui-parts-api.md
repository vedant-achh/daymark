# UI parts API facts

Researched 27 Nov 2026, for Task 9 (app shell, Home, dock) and Task 10 (hand entry, read-back card, toast with Undo). It records exact APIs and makes no design choices.

Each fact has a source line. The sources are the installed packages under `node_modules`, the published Lenis 1.3.29 files on jsDelivr, the shadcn registry through the installed CLI, and the official docs sites (motion.dev, react.dev, ui.shadcn.com, base-ui.com). Nothing was installed or run, no `shadcn add` or `init` was used, and no live URL of this app was fetched. Anything I could not confirm is in the last section.

Pinned versions read: lenis 1.3.29 (published only), motion 14.14.0 (with framer-motion 14.14.0 and motion-dom 14.14.0), react and react-dom 19.3.1, @types/react 19.3.3, @base-ui/react 1.9.0, shadcn 4.23.1 with @shadcn/registry 0.2.2.

Paths below that start `node_modules/` are relative to the repo root. `FM` means `node_modules/.pnpm/framer-motion@14.14.0_react_cfaa507e7ed8d5ff86fc9a9cfc801b22/node_modules/framer-motion/dist`. `MD` means `node_modules/.pnpm/motion-dom@14.14.0/node_modules/motion-dom/dist`. `BU` means `node_modules/@base-ui/react`.

## 1. Lenis 1.3.29

Read from `https://cdn.jsdelivr.net/npm/lenis@1.3.29/<path>`: `package.json`, `dist/lenis-react.d.ts`, `dist/lenis-react.mjs`, `dist/lenis.d.ts`, `dist/lenis.mjs`, `dist/lenis.css`, `README.md`. The file list came from `https://data.jsdelivr.com/v1/package/npm/lenis@1.3.29/flat`.

### Exports of `lenis/react`

`package.json` maps `"./react"` to types `./dist/lenis-react.d.ts` and default `./dist/lenis-react.mjs`. The `react` peer dependency is `>=17.0.0` and optional. The module starts with `"use client"`.

Named exports (last line of `dist/lenis-react.mjs`):

```js
export { ReactLenis as Lenis, ReactLenis, ReactLenis as default, LenisContext, useLenis };
```

Types exported from `dist/lenis-react.d.ts`: `LenisContextValue`, `LenisProps`, `LenisRef`.

Source: lenis@1.3.29 `package.json` (exports, peerDependencies), `dist/lenis-react.mjs` last line, `dist/lenis-react.d.ts`.

### `ReactLenis` props and ref

```ts
type LenisProps = ComponentPropsWithoutRef<'div'> & {
  root?: boolean | 'asChild';      // default false
  options?: LenisOptions;
  autoRaf?: boolean;               // default true, marked @deprecated, use options.autoRaf
  children?: ReactNode;
  className?: string | undefined;  // default ''
};
type LenisRef = {
  wrapper: HTMLDivElement | null;  // only set when root is false or 'asChild'
  content: HTMLDivElement | null;  // same
  lenis?: Lenis;
};
const ReactLenis: ForwardRefExoticComponent<LenisProps & RefAttributes<LenisRef>>;
```

Behaviour read from `dist/lenis-react.mjs`:

- The effective auto loop flag is `autoRaf: options?.autoRaf ?? autoRaf`. The React prop defaults to `true`, but the core class defaults `autoRaf` to `false`. So `<ReactLenis>` runs its own `requestAnimationFrame` loop unless you pass `options={{ autoRaf: false }}`.
- With `root` truthy and not `'asChild'`, the component renders `children` only, with no wrapper div. Lenis then runs on `window` and `document.documentElement`. Without `root`, it renders a wrapper div and a content div and passes them to Lenis as `wrapper` and `content`.
- It returns `null` when `children` is falsy.
- The Lenis instance is created in a `useEffect`, so `ref.current.lenis` and `useLenis()` are `undefined` on the first render. The instance is destroyed in the effect cleanup.
- The effect re-runs, and so rebuilds the instance, when `autoRaf` or `JSON.stringify({ ...options, wrapper: null, content: null })` changes. Function options such as `easing` or `prevent` are dropped by `JSON.stringify`, so changing only a function does not rebuild it.
- `ref` is set with `useImperativeHandle(ref, () => ({ wrapper, content, lenis }), [lenis])`.
- With `root`, the instance is also put in a module-level store, so `useLenis()` works in components that are not under the provider.

Source: `dist/lenis-react.mjs` (the `ReactLenis` forwardRef and the effects), `dist/lenis-react.d.ts`.

### Driving `lenis.raf(time)` from an outside loop

`raf` is `raf: (time: number) => void`, documented as "The time in ms from an external clock like `requestAnimationFrame` or Tempus". Inside, `deltaTime = time - (this.time || time)`, then `this.animate.advance(deltaTime * .001)`. It only re-schedules itself when `options.autoRaf` is true. Core README, "Custom raf loop":

```js
const lenis = new Lenis();
function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);
```

Motion's own guidance (section "Motion's guidance" below) drives it from Motion's frame loop with `autoRaf: false`.

Source: `dist/lenis.d.ts` (`raf`), `dist/lenis.mjs` lines 764 to 776, README.md "Custom raf loop".

### `useLenis`

```ts
declare function useLenis(callback?: ScrollCallback, deps?: unknown[], priority?: number): Lenis | undefined;
```

- It resolves its instance as local `LenisContext` value, else the root store, else an empty fallback, so it returns `undefined` until the instance exists.
- With a `callback`, it registers the callback (sorted by `priority`) and also calls it once immediately with the instance, then on every Lenis `scroll` event. It unregisters on cleanup.
- With no arguments it just returns the instance: `const lenis = useLenis()`.

Source: `dist/lenis-react.d.ts`, `dist/lenis-react.mjs` (`useLenis`).

### `stop()`, `start()`, `data-lenis-prevent`

- `start(): void` "Start lenis scroll after it has been stopped". `stop(): void` "Stop lenis scroll". Each is a no-op if the instance is already in that state. Without `autoToggle` they set `isStopped` and the `lenis-stopped` class on the root element.
- While stopped, a wheel or touch gesture that does not start inside a prevented or nested node gets `event.preventDefault()` (when cancelable) and nothing scrolls. The check order in the virtual scroll handler is: prevented node found, return (native scroll); then `if (this.isStopped || this.isLocked)` prevent default and return.
- `data-lenis-prevent`: the handler walks `event.composedPath()` from the target up to the Lenis root element and returns early (native scroll, no smoothing) if any node has `data-lenis-prevent`. So the attribute works on the scrolling element or on any ancestor of it. Variants: `data-lenis-prevent-wheel`, `-touch`, `-vertical`, `-horizontal`. The README table lists the same five. A `prevent?: (node: HTMLElement) => boolean` option does the same by function.
- `lenis.css` adds `overscroll-behavior: contain` only to the element that carries the attribute (`.lenis [data-lenis-prevent]`), not to its descendants.
- README on `allowNestedScroll`: "If you experience performance problems, use `data-lenis-prevent` instead."

Source: `dist/lenis.mjs` lines 625 to 655 (handler), 725 to 760 (`start`, `stop`), `dist/lenis.d.ts`, `dist/lenis.css`, README.md ("Using HTML attributes", nested scroll section).

### Defaults and the stylesheet

From the constructor in `dist/lenis.mjs` line 445 and the doc comments in `dist/lenis.d.ts`:

| Option | Default |
|---|---|
| `syncTouch` | `false` ("Mimic touch device scroll while allowing scroll sync"; README adds "can be unstable on iOS<16") |
| `smoothWheel` | `true` |
| `lerp` | `0.1` |
| `autoRaf` | `false` (core class) |
| `allowNestedScroll` | `false` |
| `respectReducedMotion` | `true` |
| `autoToggle` | `false` |

By default, touch scrolling on phones stays native and only wheel input is smoothed.

Stylesheet path: `lenis/dist/lenis.css`. It resolves because `package.json` exports `"./dist/*": "./dist/*"`. README: `import 'lenis/dist/lenis.css'`. The file (513 bytes) holds five rules: `html.lenis, html.lenis body { height: auto; }`; `.lenis:not(.lenis-autoToggle).lenis-stopped { overflow: clip; }` (this locks page scroll while `stop()` is active); `overscroll-behavior: contain` on the `data-lenis-prevent*` elements; `.lenis.lenis-smooth iframe { pointer-events: none; }`; and an `autoToggle` transition rule.

Source: `dist/lenis.css`, `package.json` exports, README.md "Recommended CSS".

### Reduced motion in Lenis

From 1.3.26, Lenis honours `prefers-reduced-motion` by default: smoothing off (`lerp` forced to 1), programmatic scrolls instant, live updates. `lenis.prefersReducedMotion` is a getter. This repo's version (1.3.29) is above that.

Source: `dist/lenis.d.ts` (`respectReducedMotion`), `dist/lenis.mjs` line 1157, README.md "Reduced motion", motion.dev/docs/lenis ("From version `1.3.26`").

### Motion's guidance on Lenis

motion.dev has a page for it: `https://motion.dev/docs/lenis` (fetched as `https://motion.dev/docs/lenis.md`, listed in `https://motion.dev/llms.txt`). Its points:

- Create Lenis with `autoRaf: false` and call `lenis.raf()` from Motion's frame loop. The page uses `frame.setup`, not `frame.update`:

```js
function update({ timestamp }) {
  lenis.raf(timestamp)
}
frame.setup(update, true)
// remove:
cancelFrame(update)
lenis.destroy()
```

- "Motion's `timestamp` is in milliseconds, which is the unit `lenis.raf()` expects."
- Why `setup`: it is the first step in each frame, before `read`. `scroll()` and `useScroll` measure in `read`, so Lenis in `setup` writes the new scroll position before Motion measures it. Lenis's own guide uses `frame.update`; Motion says that works but main-thread scroll animations then render one frame behind. Hardware-accelerated scroll animations are not affected.
- React example:

```tsx
import { ReactLenis } from "lenis/react"
import { frame, cancelFrame } from "motion/react"
import { useEffect, useRef } from "react"
import "lenis/dist/lenis.css"

export function SmoothScroll({ children }) {
  const lenisRef = useRef(null)
  useEffect(() => {
    function update({ timestamp }) {
      lenisRef.current?.lenis?.raf(timestamp)
    }
    frame.setup(update, true)
    return () => cancelFrame(update)
  }, [])
  return (
    <ReactLenis root options={{ autoRaf: false }} ref={lenisRef}>
      {children}
    </ReactLenis>
  )
}
```

- `useScroll` and `scroll()` work unchanged, because Lenis moves the native scroll position. `useLenis` is for calling `scrollTo()` and similar.
- "To let an inner element, like a modal or a code block, scroll natively, give it a `data-lenis-prevent` attribute." "To lock page scroll, for example while a modal is open, call `lenis.stop()`, then `lenis.start()` to unlock it."
- Limitations it lists: no CSS scroll snap (use `lenis/snap`), smooth scroll stops over iframes, Safari caps at 60 fps (30 in Low Power Mode), and a long main-thread task pauses the smoothed scroll and every animation linked to it.
- It also says the stylesheet must be imported by hand ("Importing `lenis` doesn't load it").

Source: motion.dev/docs/lenis.md. The Motion examples pages (`examples.motion.dev/react/lenis-smooth-scroll`) were not read.

## 2. motion 14.14.0

`node_modules/motion` 14.14.0 depends on `framer-motion` 14.14.0 and `tslib`. `motion/react` is `export * from 'framer-motion'` plus `m` and `motion`. `motion/react-m` is `export * from 'framer-motion/m'`. framer-motion re-exports everything from `motion-dom` and `motion-utils`.

Source: `node_modules/motion/package.json`, `node_modules/motion/dist/react.d.ts`, `node_modules/motion/dist/react-m.d.ts`, `FM/index.d.ts` lines 4 and 10.

### `LazyMotion`, `domMax`, async features, `strict`

```ts
type LazyFeatureBundle = () => Promise<FeatureBundle>;
interface LazyProps {
  children?: React.ReactNode;
  features: FeatureBundle | LazyFeatureBundle;
  strict?: boolean;                 // default false
}
declare function LazyMotion({ children, features, strict }: LazyProps): JSX.Element;
declare const domAnimation: FeatureBundle;
declare const domMax: FeatureBundle;
declare const domMin: FeatureBundle;
```

Async pattern from motion.dev "Reduce bundle size":

```tsx
// features.ts
import { domMax } from "motion/react"
export default domMax

// provider.tsx
import { LazyMotion } from "motion/react"
import * as m from "motion/react-m"
const loadFeatures = () => import("./features").then((res) => res.default)
<LazyMotion features={loadFeatures} strict>{children}</LazyMotion>
```

The function must return the bundle itself, not the module ("Make sure to return the specific export containing the feature bundle").

What the code does (`FM/es/components/LazyMotion/index.mjs`):

- If `features` is a function, `LazyMotion` calls it once in a mount `useEffect`, registers the features, then calls `startTransition(() => setIsLoaded(true))`. The source comment says the transition lets React finish hydrating pending Suspense boundaries.
- Until that resolves, there is no renderer in `LazyContext`, so an `m` component has no visual element (`use-visual-element.mjs`: "if we haven't preloaded a renderer, check to see if we have one lazy-loaded"). Nothing animates and no MotionValue child updates until the bundle has loaded and the tree has re-rendered. This is read from source, not run.

Bundle contents (motion.dev "Reduce bundle size"): `domAnimation` is animations, variants, exit animations and tap, hover, focus gestures (+24kb). `domMax` is all of that plus pan and drag gestures and layout animations (+38kb). So the `layout` prop needs `domMax`.

`strict`: "If `true`, will throw an error if a `motion` component renders within a `LazyMotion` component". In `FM/es/motion/index.mjs` (`useStrictMode`) the check runs only when `process.env.NODE_ENV !== "production"` and the component was built with preloaded features (that is, a full `motion.*` component). The message is: "You have rendered a `motion` component within a `LazyMotion` component. This will break tree shaking. Import and render a `m` component instead". The built-in `Reorder` sets `ignoreStrict`.

Source: `FM/index.d.ts` lines 532 to 620 and 1240 to 1250, `FM/es/components/LazyMotion/index.mjs`, `FM/es/motion/index.mjs` lines 106 to 120, motion.dev/docs/react-lazy-motion.md and /docs/react-reduce-bundle-size.md.

### `m` from `motion/react-m`

Documented import: `import * as m from "motion/react-m"`, used as `<m.div />`. `FM/m.d.ts` exports one named export per element (`div`, `span`, `section`, and so on), plus `create` (`createMinimalMotionComponent`) and `Reorder`. The `create` signature is `createMinimalMotionComponent<Props, TagName>(Component: TagName | string | React.ComponentType<Props>, options?)`. An `m` object (typed `MotionProxy`) is also exported from `motion/react` (`FM/index.d.ts` line 1208, `motion/dist/react.d.ts`).

Source: motion.dev/docs/react-lazy-motion.md, `FM/m.d.ts` lines 240 and 563.

### `MotionConfig reducedMotion="user"`

```ts
type ReducedMotionConfig = "always" | "never" | "user";
interface MotionConfigProps extends Partial<MotionConfigContext> { children?: React.ReactNode }
// MotionConfigContext includes: transition?, reducedMotion?: ReducedMotionConfig, nonce?, skipAnimations?, isValidProp?, transformPagePoint
```

Default is `"never"` (`FM/es/context/MotionConfigContext.mjs`: `reducedMotion: "never"`). Docs: `"user"` respects the device setting, `"always"` enforces it. "When reduced motion is on, transform and layout animations will be disabled. Other animations, like `opacity` and `backgroundColor`, will persist."

It does not touch motion values driven by `useSpring`. The reduced-motion check sits in `VisualElement.mjs` and the `useReducedMotion*` hooks only. `attachSpring`, `followValue` and `spring-value.mjs` in motion-dom contain no reduced-motion code.

`useReducedMotion(): boolean | null` takes its value once with `useState(prefersReducedMotion.current)`; the source has a TODO about not updating live. `useReducedMotionConfig()` returns `false` for `"never"`, `true` for `"always"`, else the device preference.

Source: `FM/index.d.ts` lines 210 to 260 and 1588, `FM/es/utils/reduced-motion/*.mjs`, motion.dev/docs/react-motion-config.md, grep of `MD/es` (files mentioning `educedMotion`: `index.mjs`, `render/VisualElement.mjs`, `render/utils/reduced-motion/*`, `scope/media.mjs`).

### `AnimatePresence initial={false}`

```ts
interface AnimatePresenceProps {
  initial?: boolean;          // false: children present on first render skip their initial animation
  custom?: any;
  onExitComplete?: () => void;
  mode?: "sync" | "popLayout" | "wait";
  presenceAffectsLayout?: boolean;
  propagate?: boolean;
  anchorX?; anchorY?; root?;  // also in the destructured props list
}
```

Doc comment: "By passing `initial={false}`, `AnimatePresence` will disable any initial animations on children that are present when the component is first rendered." Exit animations are part of `domAnimation`, so `domMax` covers them.

Source: `FM/index.d.ts` lines 18 to 60 and 127.

### `frame.update(callback, keepAlive)` and `cancelFrame(callback)`

Both are exported from `motion/react` (via `export * from 'motion-dom'`) and from `motion` (motion.dev/docs/frame imports from `"motion"`). Types in `MD/index.d.ts` lines 3813 to 3830 and 4215 to 4216:

```ts
type Process = (data: FrameData) => void;
type Schedule = (process: Process, keepAlive?: boolean, immediate?: boolean) => Process;
type StepId = "setup" | "read" | "resolveKeyframes" | "preUpdate" | "update" | "preRender" | "render" | "postRender";
type Batcher = { [key in StepId]: Schedule };
interface FrameData { delta: number; timestamp: number; isProcessing: boolean }
declare const frame: Batcher;
declare const cancelFrame: (process: Process) => void;
```

So `frame.update(cb, true)` and `frame.setup(cb, true)` share one signature. The callback receives one object `{ delta, timestamp, isProcessing }`, not two arguments. `schedule` returns the same function, and `cancelFrame(cb)` removes it from every step, so keep a stable reference.

From `MD/es/frameloop/batcher.mjs` and `frame.mjs`:

- `timestamp` is `performance.now()` in ms (not the `requestAnimationFrame` argument), unless `MotionGlobalConfig.useManualTiming` is set.
- `delta` is `1000 / 60` on the first frame after a wake, then `Math.max(Math.min(timestamp - previous, 40), 1)` ms.
- A keep-alive callback re-schedules itself each frame; the loop stops when nothing is kept alive. Step order inside a frame is the `StepId` order above, so `setup` runs first.
- motion.dev/docs/frame: "Often, you'll want to keep firing a function every frame. You can do so by passing `true` as the second argument." Its example stops a loop with `cancelFrame(update)`.

Source: `MD/index.d.ts`, `MD/es/frameloop/batcher.mjs`, `MD/es/frameloop/frame.mjs`, motion.dev/docs/frame.md.

## 3. React 19.3.1: `useSyncExternalStore` for `matchMedia`

Signature (`node_modules/@types/react/index.d.ts` 19.3.3):

```ts
function useSyncExternalStore<Snapshot>(
  subscribe: (onStoreChange: () => void) => () => void,
  getSnapshot: () => Snapshot,
  getServerSnapshot?: () => Snapshot,
): Snapshot;
```

react.dev facts (`https://react.dev/reference/react/useSyncExternalStore.md`):

- `getServerSnapshot` "will be used only during server rendering and during hydration of server-rendered content on the client." It "must be the same between the client and the server".
- If you omit it, rendering the component on the server throws an error.
- `getSnapshot` must return the same value while the store is unchanged (compared with `Object.is`), otherwise you get the "should be cached" error and an infinite loop. A boolean from `matchMedia(q).matches` is a primitive, so it is safe.
- `getServerSnapshot` runs "on the server when generating the HTML" and "on the client during hydration".

What React does when the client snapshot differs from the server snapshot (read from `node_modules/react-dom/cjs/react-dom-client.development.js`, version 19.3.1, `mountSyncExternalStore`):

1. During hydration it calls `getServerSnapshot()` for the first client render, not `getSnapshot()`. It throws "Missing getServerSnapshot, which is required for server-rendered content. Will revert to client rendering." if you passed none. In development it logs a warning if `getServerSnapshot()` returns a non-identical value on two calls.
2. After that render commits, a passive effect (`updateStoreInstance`) runs `checkIfSnapshotChanged`, which compares the stored value with a fresh `getSnapshot()` using `Object.is`. If it differs it calls `forceStoreRerender`, which schedules an update on lane 2 (SyncLane).
3. So the hydration itself matches the server HTML, with no hydration mismatch error. The component then re-renders with the real client value straight after. That component shows server-snapshot output for one frame.

react.dev's page does not describe step 2 in prose; it comes from the source above.

Example written for this note (uses only the documented signature; not run). The server value is `false` for both queries:

```ts
"use client"
import { useCallback, useSyncExternalStore } from "react"

export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => mql.removeEventListener("change", onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue,
  )
}
// useMediaQuery("(prefers-reduced-motion: reduce)")
// useMediaQuery("(pointer: fine)")
```

Motion's `useReducedMotion()` reads the preference once at first render and does not update live (section 2), so it differs from this hook after a settings change.

## 4. shadcn base-nova registry items

How the data was gathered: `pnpm exec shadcn view <item>` prints the registry item JSON, including each file's full source. `pnpm exec shadcn docs <item>` prints only three URLs (docs, examples, api), no docs text. For toast, drawer and sheet, the docs text was read from `https://ui.shadcn.com/docs/components/base/<item>.md`, and Base UI's pages from `https://base-ui.com/react/components/<item>.md`.

Facts that apply to every item below:

- `components.json` has `"style": "base-nova"`, `"iconLibrary": "phosphor"`, `"rtl": true`, and aliases `ui: "@/components/ui"`, `utils: "@/lib/utils"`. `lib/utils.ts` is `export { cn } from "cn"`, and `cn` 0.5.2 is installed.
- `view` shows the registry source before the CLI transforms it. Two things in it are placeholders: `IconPlaceholder` from `@/app/(create)/components/icon-placeholder` and `import ... from "@/registry/base-nova/ui/button"`. The CLI step `transformIcons` (`@shadcn/registry` 0.2.2, `dist/chunk-UL3BFSP3.js`) swaps `IconPlaceholder` for the icon named under the configured `iconLibrary`, here the `phosphor="..."` attribute (`XIcon`, `CheckCircleIcon`, `InfoIcon`, `WarningIcon`, `XCircleIcon`, `SpinnerIcon`). I did not run `add`, so the final written file was not seen.
- Registry paths are `registry/base-nova/ui/<name>.tsx`. The shadcn docs name the target as `components/ui/<name>.tsx`.
- All items come from one source file each.

Source: `pnpm exec shadcn view/docs` output, `components.json`, `lib/utils.ts`, `@shadcn/registry` chunk above, ui.shadcn.com docs pages.

### drawer

- File: `ui/drawer.tsx`. `dependencies`: `cn`, `@base-ui/react`. No `registryDependencies`.
- Wraps `@base-ui/react/drawer`: `Root`, `Trigger`, `Portal`, `Close`, `Backdrop` (as `DrawerOverlay`), `Viewport`, `Popup`, `Content`, `Title`, `Description`.
- Exports: `Drawer`, `DrawerPortal`, `DrawerOverlay`, `DrawerSwipeHandle`, `DrawerTrigger`, `DrawerClose`, `DrawerContent`, `DrawerHeader`, `DrawerFooter`, `DrawerTitle`, `DrawerDescription`.
- `Drawer` props: all of `DrawerPrimitive.Root.Props` plus `showSwipeHandle?: boolean`. Defaults set in the wrapper: `modal = true`, `showSwipeHandle = false`, `swipeDirection = "down"`, `snapPoints` undefined. Everything else (`open`, `onOpenChange`, ...) is spread onto `DrawerPrimitive.Root`.
- `DrawerContent` takes `DrawerPrimitive.Popup.Props` (so `className`, `children`, `initialFocus`, `finalFocus`, `render`, and any div attribute). It renders: `Portal` > `DrawerOverlay` (only when `modal === true`) > `Viewport` (`fixed inset-0`, `data-slot="drawer-viewport"`) > `Popup` (`data-slot="drawer-popup"`, `data-swipe-axis`) > optional `DrawerSwipeHandle` > `Content` (`data-slot="drawer-content"`).
- `DrawerHeader`, `DrawerFooter`, `DrawerSwipeHandle` are plain divs. `DrawerTitle` and `DrawerDescription` wrap Base UI parts, so a title is needed for the accessible name.
- The part that scrolls: none of the shipped parts scrolls. `Popup` has `flex flex-col` and `max-h-(--drawer-content-max-height)` (`calc(100dvh-6rem)` on the y axis). The inner `Content` is `flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain`. The shadcn page says: "To make a region of the drawer scrollable, make the scroll container a flex item. Avoid `h-full`", with `<div className="flex-1 overflow-y-auto p-4">`. So the scroll region is a child you write inside `DrawerContent`.
- Where `data-lenis-prevent` goes: on that scrolling child (it then also gets `overscroll-behavior: contain` from `lenis.css`). Putting it on `<DrawerContent data-lenis-prevent>` also works for Lenis, because the props spread onto `Popup`, an ancestor of everything inside, and Lenis checks every node on the event path; but `overscroll-behavior` then applies to the popup, not the inner scroller.
- Where `lenis.stop()` and `lenis.start()` go: `onOpenChange` on `<Drawer>`, signature `(open: boolean, eventDetails) => void`. See section 5.
- Page setup the docs ask for: `body { position: relative; }` in global styles (iOS Safari overlay).

Source: `shadcn view drawer`, ui.shadcn.com/docs/components/base/drawer.md ("Usage" and scroll note, global-style note).

### sheet

- File: `ui/sheet.tsx`. `dependencies`: `cn`. `registryDependencies`: `button`. The file also imports `@base-ui/react/dialog`, which is not listed under `dependencies`, but `@base-ui/react` is already in `package.json`.
- Wraps `@base-ui/react/dialog` (`Root`, `Trigger`, `Close`, `Portal`, `Backdrop`, `Popup`, `Title`, `Description`) and uses the `Button` item for the close button.
- Exports: `Sheet`, `SheetTrigger`, `SheetClose`, `SheetContent`, `SheetHeader`, `SheetFooter`, `SheetTitle`, `SheetDescription`.
- `Sheet` takes `Dialog.Root.Props`. `SheetContent` takes `Dialog.Popup.Props & { side?: "top" | "right" | "bottom" | "left"; showCloseButton?: boolean }`, defaults `side = "right"`, `showCloseButton = true`. It renders `Portal` > `SheetOverlay` > `Popup` (`data-slot="sheet-content"`, `data-side`). The close button is `Dialog.Close` rendered as `Button variant="ghost" size="icon-sm"` with a Phosphor `XIcon` and an `sr-only` "Close".
- There is no swipe to dismiss. Dismissal reasons are in section 5.
- Scrolling: the popup is `flex flex-col gap-4` with no overflow rule, and `h-full` for left and right, `h-auto` for top and bottom. You add an `overflow-y-auto` child. Same `data-lenis-prevent` placement as the drawer: on the scrolling child, or on `SheetContent` (spread onto `Popup`).
- `lenis.stop()` and `lenis.start()`: `onOpenChange` on `<Sheet>`.

Source: `shadcn view sheet`, ui.shadcn.com/docs/components/base/sheet.md.

### toast

- File: `ui/toast.tsx`. `dependencies`: `cn`, `@base-ui/react`. `registryDependencies`: `button`. It uses the `IconPlaceholder` placeholder for the close button and type icons.
- Wraps `@base-ui/react/toast`: `Provider`, `Portal`, `Viewport`, `Root`, `Content`, `Title`, `Description`, `Action`, `Close`, `useToastManager`, `createToastManager`.
- Exports: `Toaster`, `Toast`, `ToastAction`, `ToastClose`, `ToastContent`, `ToastDescription`, `ToastPortal`, `ToastProvider`, `ToastTitle`, `ToastViewport`, `createToastManager`, `toast`, `useToastManager`.
- `const toast = ToastPrimitive.createToastManager()` is a module-level manager. `Toaster` takes `ToastPrimitive.Provider.Props` plus children, defaulting `toastManager = toast`, and renders `Provider` > children + `Portal` > `Viewport` > `ToastList`. `ToastList` maps `useToastManager().toasts` to `Toast` > `ToastContent` > `ToastIcon`, `ToastTitle`, `ToastDescription`, `ToastAction`, `ToastClose`.
- `ToastIcon` draws an icon for `type` of `success`, `info`, `warning`, `error`, `loading`, and nothing for other values.
- Mount `<Toaster />` once in the root layout (docs show it as a sibling of `children` in `app/layout.tsx`). Then import `toast` from `@/components/ui/toast` anywhere in client code.
- Show a toast with one action and a custom timeout (Undo for 8 seconds). The option names come from `ToastManagerAddOptions` in `BU/toast/useToastManager.d.ts`; the `actionProps` shape comes from the shadcn docs:

```tsx
import { toast } from "@/components/ui/toast"

const id = toast.add({
  title: "Saved",
  timeout: 8000,                    // ms; default is 5000; 0 means never auto-dismiss
  actionProps: {
    children: "Undo",
    onClick() {
      // run the undo, then:
      toast.close(id)
    },
  },
})
```

- Closing from code: `toast.close(id)` closes one toast. `toast.close()` with no id closes all of them (`closeToast`: `const closeAll = toastId === undefined`). `toast.update(id, {...})` changes a live toast. `toast.add({ id })` with an existing id updates that toast in place and refreshes its timer.
- The action button does not close the toast by itself. In `ToastAction.js` the button's props are `[elementProps, toast.actionProps, getButtonProps, { children }]` and nothing calls close, so `onClick` must call `toast.close(id)` (the shadcn docs example does).
- `ToastAction` renders only when `toast.actionProps.children` (or its own children) is renderable; otherwise it returns `null`. The shadcn `ToastClose` (an X button, `aria-label="Close toast"`) always renders.
- The auto-dismiss timer pauses while the viewport is hovered or focused and while the window is blurred (`store.js`: `expandedOrOutOfFocus = hovering || focused || !isWindowFocused`, `pauseTimers`, `resumeTimers`). It resumes afterwards, so on a phone the timeout counts down normally unless the toast has focus.
- Other options: `priority: "low" | "high"` (announce politely or urgently, default `"low"`), `type`, `description`, `data`, `onClose` (when closed), `onRemove` (after the exit animation). Provider-level: `timeout` default 5000, `limit` default 3.

Source: `shadcn view toast`, ui.shadcn.com/docs/components/base/toast.md ("Action"), `BU/toast/useToastManager.d.ts`, `BU/toast/createToastManager.d.ts`, `BU/toast/provider/ToastProvider.d.ts`, `BU/toast/action/ToastAction.js`, `BU/toast/store.js` lines 64 to 66 and 277 to 310, base-ui.com/react/components/toast.md ("Undo action").

### skeleton

- File: `ui/skeleton.tsx`. `dependencies`: `cn`. No Base UI.
- `Skeleton({ className, ...props }: React.ComponentProps<"div">)` renders `<div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-muted", className)} />`. No props of its own. The pulse is a Tailwind `animate-pulse` class with no reduced-motion variant in the file.

Source: `shadcn view skeleton`.

### button

- File: `ui/button.tsx`. `dependencies` field lists `cn` only; the file also imports `class-variance-authority` and `@base-ui/react/button`, both already in `package.json`.
- `Button({ className, variant = "default", size = "default", ...props }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>)`, exported with `buttonVariants`.
- `variant`: `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`. `size`: `default` (h-8), `xs`, `sm`, `lg` (h-9), `icon`, `icon-xs`, `icon-sm`, `icon-lg`. There is no size above `h-9`, so a 44 px or larger touch target needs a `className` override.
- Base UI `Button.Props` adds `nativeButton?: boolean`, `focusableWhenDisabled?: boolean` (default false), `render?: ReactElement | function`, and `className` and `style` that can be functions of state.

Source: `shadcn view button`, `BU/button/Button.d.ts`, `BU/internals/types.d.ts`.

### card

- File: `ui/card.tsx`. `dependencies`: `cn`. No Base UI.
- `Card({ className, size = "default", ...props }: React.ComponentProps<"div"> & { size?: "default" | "sm" })` sets `data-slot="card"` and `data-size`. Parts, all plain divs: `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter`. `CardHeader` becomes a two-column grid when it contains a `CardAction`.
- Spacing comes from the CSS variable `--card-spacing` (`--spacing(4)`, or `--spacing(3)` for `size="sm"`).

Source: `shadcn view card`.

## 5. Base UI 1.9.0 types

Read from `node_modules/@base-ui/react` (version 1.9.0).

### `onOpenChange` arguments

Drawer and Dialog (so Sheet) share one shape. Toast has no `onOpenChange`:

```ts
onOpenChange?: (open: boolean, eventDetails: DrawerRoot.ChangeEventDetails) => void   // Dialog: DialogRoot.ChangeEventDetails
onOpenChangeComplete?: (open: boolean) => void   // after animations finish
```

`eventDetails` (`BU/internals/createBaseUIEventDetails.d.ts`):

```ts
{ reason, event, cancel(), allowPropagation(), isCanceled, isPropagationAllowed, trigger: Element | undefined }
// Drawer and Dialog add: preventUnmountOnClose(): void
```

- Drawer `reason`: `trigger-press`, `outside-press`, `escape-key`, `close-watcher`, `close-press`, `focus-out`, `imperative-action`, `swipe`, `none`.
- Dialog (and so Sheet) `reason`: `trigger-press`, `outside-press`, `escape-key`, `close-press`, `focus-out`, `imperative-action`, `none`.
- Calling `eventDetails.cancel()` stops Base UI from handling the change.

Source: `BU/drawer/root/DrawerRoot.d.ts`, `BU/dialog/root/DialogRoot.d.ts`, `BU/internals/createBaseUIEventDetails.d.ts`.

### Drawer

- Parts (`BU/drawer/index.parts.d.ts`): `Backdrop`, `Close`, `Content`, `Description`, `Indent`, `IndentBackground`, `Popup`, `Portal`, `Provider`, `Root`, `SwipeArea`, `Title`, `Trigger`, `Viewport`, `VirtualKeyboardProvider`, plus `createHandle` and `Handle`.
- `Root` props: `open`, `defaultOpen`, `modal` (`boolean | 'trap-focus'`, default `true`), `onOpenChange`, `onOpenChangeComplete`, `disablePointerDismissal` (default false), `actionsRef` (`{ unmount(), close() }`), `handle`, `triggerId`, `defaultTriggerId`, `swipeDirection`, `snapPoints`, `snapToSequentialPoints`, `snapPoint`, `defaultSnapPoint`, `onSnapPointChange`.
- Modal `true` means focus is trapped, document page scroll is locked and pointer interactions outside are disabled. This is Base UI's own scroll lock, separate from `lenis.stop()`.
- Swipe to dismiss: `swipeDirection` is "The swipe direction used to dismiss the drawer", default `'down'`, type `'up' | 'down' | 'left' | 'right'`. `swipe` is one of the drawer's `onOpenChange` reasons, so a swipe dismiss should arrive as `onOpenChange(false, details)` with `details.reason === "swipe"` (read from the type; the firing code was not traced). The shadcn wrapper keeps `down` as its default; its docs example switches to `right` on desktop.
- A swipe that starts on scrolling content: `utils/useSwipeDismiss.js` finds the scrollable ancestor of the touch target and only allows the swipe when that scroller is at its start edge (for a downward swipe, scroll offset `<= 0`). So a scrollable list inside a bottom drawer scrolls first and only drags the drawer once it is at the top.
- `DrawerSwipeArea` is a separate part that opens the drawer on swipe (default direction is the opposite of `swipeDirection`). The shadcn item does not wrap it.
- `Viewport` is documented as "A positioning container for the drawer popup that can be made scrollable". Base UI's own examples put `overflow-y-auto overscroll-contain touch-auto` on `Drawer.Popup` or `Drawer.Content`. `Drawer.VirtualKeyboardProvider` is for bottom sheets with form fields; "Drawers without this provider are unaffected." The shadcn item does not wrap it, which matters for the hand-entry drawer on a phone.
- Popup data attributes in the shadcn source: `data-swipe-direction`, `data-swipe-axis`, `data-swiping`, `data-snap-points`, `data-expanded`, `data-nested-drawer-open`.

Source: `BU/drawer/root/DrawerRoot.d.ts`, `BU/drawer/popup/DrawerPopup.d.ts`, `BU/drawer/viewport/DrawerViewport.d.ts`, `BU/drawer/swipe-area/DrawerSwipeArea.d.ts`, `BU/utils/useSwipeDismiss.js` lines 309 to 340 and 434 to 437, `BU/utils/useSwipeDismiss.d.ts` (`SwipeDirection`), base-ui.com/react/components/drawer.md.

### Dialog (what Sheet uses)

`Dialog.Root` has `open`, `defaultOpen`, `modal` (`boolean | 'trap-focus'`, default `true`), `onOpenChange`, `onOpenChangeComplete`, `disablePointerDismissal` (default false), and an actions ref with `unmount` and `close`. No swipe. `Dialog.Popup` has `initialFocus` and `finalFocus`.

Source: `BU/dialog/root/DialogRoot.d.ts`, `BU/dialog/popup/DialogPopup.d.ts`.

### Toast

```ts
createToastManager<Data extends object = any>(): ToastManager<Data>
interface ToastManager<Data> {
  add: <T extends Data = Data>(options: ToastManagerAddOptions<T>) => string;   // returns the toast id
  close: (id?: string) => void;                                                 // no id: close all
  update: <T>(id: string, updates: ToastManagerUpdateOptions<T> | ((prev: ToastObject<T>) => ToastManagerUpdateOptions<T>)) => void;
  promise: <Value, T>(promise: Promise<Value>, options: ToastManagerPromiseOptions<Value, T>) => Promise<Value>;
}
```

`useToastManager()` returns the same four methods plus the reactive `toasts: ToastObject[]`. The global manager from `createToastManager` has no `toasts` array; it must be given to the Provider as `toastManager`.

`ToastManagerAddOptions` fields (from `ToastObject` minus `animation`, `height`, `ref`, `limited`, `updateKey`, plus `id?`): `title`, `description`, `type`, `timeout` (default 5000, `0` disables auto-dismiss), `priority` (`'low' | 'high'`, default `'low'`), `transitionStatus`, `onClose`, `onRemove`, `actionProps` (`React.ComponentPropsWithoutRef<'button'>`), `positionerProps` (for anchored toasts), `data`, `id`.

`ToastManagerPromiseOptions`: `loading`, `success`, `error`, each a string, an options object, or (for success and error) a function of the result.

`Toast.Root` props: `toast` (required), `swipeDirection` (`'up' | 'down' | 'left' | 'right'` or an array, default `['down', 'right']`). `Toast.Action` and `Toast.Close` render `<button>` and take `NativeButtonProps` plus `render`.

Source: `BU/toast/createToastManager.d.ts`, `BU/toast/useToastManager.d.ts`, `BU/toast/provider/ToastProvider.d.ts`, `BU/toast/root/ToastRoot.d.ts`, `BU/toast/action/ToastAction.d.ts`, `BU/toast/close/ToastClose.d.ts`.

## 6. `@motion-primitives/animated-number` and `@magicui/animated-list`

Both read with `pnpm exec shadcn view <item>`. Neither registry item has `registryDependencies`. Both import `cn` from `@/lib/utils`, which exists here.

### animated-number

`dependencies`: `motion`. One file `animated-number.tsx`. Full source as published:

```tsx
'use client';
import { cn } from '@/lib/utils';
import { motion, SpringOptions, useSpring, useTransform } from 'motion/react';
import { useEffect } from 'react';

export type AnimatedNumberProps = {
  value: number;
  className?: string;
  springOptions?: SpringOptions;
  as?: React.ElementType;
};

export function AnimatedNumber({ value, className, springOptions, as = 'span' }: AnimatedNumberProps) {
  const MotionComponent = motion.create(as as keyof JSX.IntrinsicElements);

  const spring = useSpring(value, springOptions);
  const display = useTransform(spring, (current) =>
    Math.round(current).toLocaleString()
  );

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return (
    <MotionComponent className={cn('tabular-nums', className)}>
      {display}
    </MotionComponent>
  );
}
```

- Props: `value: number`, `className?`, `springOptions?: SpringOptions` (from `motion/react`), `as?: React.ElementType` (default `'span'`).
- Where `Intl.NumberFormat` goes: the formatter inside the `useTransform` callback. Today it is `Math.round(current).toLocaleString()`, which uses the runtime's default locale. Replace it with `format.format(Math.round(current))`, where `format = useMemo(() => new Intl.NumberFormat(locale, options), [locale])`. A new closure each render is picked up: `useCombineMotionValues` calls the transformer synchronously on every render (`updateValue()` during render, and the layout effect re-subscribes every render).
- Starting at the current value so the first paint does not roll: `useSpring(value, ...)` already starts at `value`, and `use-render.mjs` renders a MotionValue child as `children.get()`, so the first paint shows the current value. The roll only happens when `spring.set(value)` later gets a different number. The effect's first `set(value)` equals the start value, so it does not move. `useSpring` also has `skipInitialAnimation` for sources that change after mount (`FollowValueOptions`).
- Skipping the spring under reduced motion: `MotionConfig reducedMotion="user"` does not affect `useSpring` (section 2), so it needs code. Use `spring.jump(value)` (`MotionValue.jump(v, endAnimation?)`) in place of `spring.set(value)` when the user prefers reduced motion, with the preference from `useReducedMotion()` (read once at mount) or the `useMediaQuery` hook in section 3 (live). Example, written for this note, not run:

```tsx
const reduce = useMediaQuery("(prefers-reduced-motion: reduce)")
const format = useMemo(() => new Intl.NumberFormat(locale), [locale])
const spring = useSpring(value, springOptions)
const display = useTransform(spring, (v) => format.format(Math.round(v)))
useEffect(() => {
  if (reduce) spring.jump(value)
  else spring.set(value)
}, [spring, value, reduce])
```

- `motion.` elements to change for `LazyMotion strict`: one, the dynamic `motion.create(as ...)`. Use `m.create(as)` with `import * as m from "motion/react-m"`; `create` is exported there as `createMinimalMotionComponent`. The imports `useSpring`, `useTransform` and `SpringOptions` stay on `motion/react`. Under `strict` the full `motion.create(...)` component would throw in development.
- Defects in the published source, seen by reading:
  - `motion.create(...)` runs on every render, so the component type changes each render and React remounts the element each time the parent renders. Build it once, outside the component or in `useMemo`.
  - `JSX.IntrinsicElements` is a global `JSX` namespace; `@types/react` 19.3.3 declares `JSX` only as `React.JSX` (`index.d.ts` line 4234, no `declare global` in the package). Use `React.JSX.IntrinsicElements`. I did not check whether another installed package supplies a global `JSX`.
  - Rounding with `Math.round` drops decimals; it is fine for whole units.
- With `m`, the text does not update until the async feature bundle has loaded (section 2).

Source: `shadcn view @motion-primitives/animated-number`, `FM/es/render/dom/use-render.mjs` line 20, `FM/es/value/use-combine-values.mjs`, `MD/index.d.ts` line 3320 (`jump`) and lines 5164 to 5173 (`FollowValueOptions`), `FM/index.d.ts` lines 1408 to 1411 (`useSpring`), motion.dev/docs/react-use-spring.md.

### animated-list

`dependencies`: `motion`. One file `registry/magicui/animated-list.tsx`. Exports `AnimatedList`, `AnimatedListItem`, `AnimatedListProps`. Source:

```tsx
export function AnimatedListItem({ children }: { children: React.ReactNode }) {
  const animations: MotionProps = {
    initial: { scale: 0, opacity: 0 },
    animate: { scale: 1, opacity: 1, originY: 0 },
    exit: { scale: 0, opacity: 0 },
    transition: { type: "spring", stiffness: 350, damping: 40 },
  }
  return <motion.div {...animations} layout className="mx-auto w-full">{children}</motion.div>
}

export interface AnimatedListProps extends ComponentPropsWithoutRef<"div"> {
  children: React.ReactNode
  delay?: number   // default 1000
}

export const AnimatedList = React.memo(({ children, className, delay = 1000, ...props }: AnimatedListProps) => {
  const [index, setIndex] = useState(0)
  const childrenArray = useMemo(() => React.Children.toArray(children), [children])

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | null = null
    if (index < childrenArray.length - 1) {
      timeout = setTimeout(() => {
        setIndex((prevIndex) => (prevIndex + 1) % childrenArray.length)
      }, delay)
    }
    return () => { if (timeout !== null) clearTimeout(timeout) }
  }, [index, delay, childrenArray.length])

  const itemsToShow = useMemo(() => childrenArray.slice(0, index + 1).reverse(), [index, childrenArray])

  return (
    <div className={cn(`flex flex-col items-center gap-4`, className)} {...props}>
      <AnimatePresence>
        {itemsToShow.map((item) => (
          <AnimatedListItem key={(item as React.ReactElement).key}>{item}</AnimatedListItem>
        ))}
      </AnimatePresence>
    </div>
  )
})
```

(The `"use client"` line and the imports `React, useEffect, useMemo, useState, ComponentPropsWithoutRef` from `react`, `AnimatePresence, motion, MotionProps` from `motion/react`, and `cn` are at the top of the file.)

- Props: `children`, `delay?: number` (ms between reveals, default 1000), plus any div props.
- How the timed reveal works: `index` starts at 0, so on mount only the first child shows. While `index < childrenArray.length - 1`, a `setTimeout(delay)` bumps `index` by one, and the effect runs again. Each render shows `childrenArray.slice(0, index + 1).reverse()`, so the newest child is on top. It stops at the last child (it does not loop, despite the `% length`). `index` is never reset if `children` change, and each child must have a stable `key` (`React.Children.toArray` supplies prefixed keys). `AnimatePresence` has no `initial={false}`, so the first child also runs its enter animation on mount.
- To drop the timer in favour of `AnimatePresence initial={false}`: delete `index`, `useEffect`, `itemsToShow` and the `delay` prop; render all items inside `<AnimatePresence initial={false}>` as keyed `m.div` children with the same `initial`, `animate`, `exit`, `layout` props. Items present at first render appear without animating. Items added later animate in, and removed items run `exit`.
- `motion.` elements to change for `LazyMotion strict`: one, `<motion.div ...>` in `AnimatedListItem`, to `<m.div ...>`. Imports: `AnimatePresence` and `type MotionProps` stay on `motion/react`; add `import * as m from "motion/react-m"`.
- Features needed: `layout` needs `domMax`; `exit` needs `AnimatePresence` plus `domAnimation` or `domMax`. So the Home list only works with the `domMax` bundle, or after removing `layout`, with `domAnimation`.
- Reduced motion: the source has none. With `MotionConfig reducedMotion="user"` the `scale` (a transform) and `layout` animations are disabled and `opacity` still animates.

Source: `shadcn view @magicui/animated-list`, `FM/index.d.ts` (`AnimatePresenceProps`), motion.dev/docs/react-reduce-bundle-size.md, motion.dev/docs/react-motion-config.md.

## Not confirmed

- **Written files after `shadcn add`.** I did not run `add`, so I did not see the final file contents. That `IconPlaceholder` is replaced with Phosphor icons comes from reading `@shadcn/registry` 0.2.2 `transformIcons`. That `@/registry/base-nova/ui/button` is rewritten to `@/components/ui/button` is inferred from the docs ("Update the import paths") and was not seen. Whether `rtl: true` rewrites the physical classes (`right-3`, `text-left`) in these six items was not checked.
- **Parent-driven closes.** Whether `onOpenChange` fires when the parent changes a controlled `open` prop was not checked in source. The safer pattern for `lenis.stop()` and `lenis.start()` is a `useEffect` keyed on the open state, with a cleanup that calls `start()`, so an unmount while open also restarts scrolling. That is a design suggestion, not a source fact.
- **Lenis and Base UI scroll lock together.** A modal Base UI drawer locks page scroll itself, and `lenis.stop()` adds Lenis's own lock. How the two interact on a real phone was not run.
- **ReactLenis in Next 16 App Router.** Nothing was run, so SSR and hydration behaviour of `<ReactLenis root>` (the instance exists only after the first effect) was not tested. The GitHub `packages/react/README.md` for `lenis/react` was not read; the published `.d.ts` and `.mjs` were used instead.
- **`m` before the bundle loads.** The claim that an `m` component does nothing until the async bundle resolves is read from `use-visual-element.mjs` and `LazyMotion/index.mjs`, not observed in a browser.
- **`MediaQueryList` `change` events.** The example hook uses the standard `addEventListener("change")`; MDN was not fetched. React's behaviour in section 3 is from `react-dom-client.development.js`; the production build (`react-dom-client.production.js`) was not compared.
- **Global `JSX` namespace.** Only `@types/react` was checked; another package might declare a global `JSX`, which would make `JSX.IntrinsicElements` compile.
- **Motion's live examples.** `examples.motion.dev/react/lenis-smooth-scroll` was not read; the motion.dev/docs/lenis page was.
- **`motion` entry types.** `frame` and `cancelFrame` were verified through `motion/react` (framer-motion and motion-dom). The `motion` package's main entry (`motion/dist/index.d.ts`), which motion.dev's docs import from, was not read.
- **Base UI docs pages.** The `.md` pages for Toast and Drawer are large; only the sections named above were read, and the installed `.d.ts` and `.js` files were treated as the authority where the two could differ.
