"use client";

// GodUI's Drawer (vaul), kept behind the API the sheets were written against: `finalFocus` on the content,
// `onOpenChange(open, { trigger })` and `onOpenChangeComplete` on the root, and a drawer opened inside an open one
// stacks over it.
// - vaul only calls onOpenChange and onAnimationEnd for changes it makes itself (a drag, Escape, a tap on the scrim),
//   not when the `open` prop changes, and the sheets are all controlled. So the complete callback is timed here, and
//   the sheet under another is dropped back by this file's own context, not by vaul's NestedRoot.
// - A sheet is nested when it mounts under one that is open. One that mounts under a closed one shows on its own.

import * as React from "react";
import { Drawer as DrawerPrimitive } from "vaul";
import { cn } from "@/lib/utils";

type DrawerContextProps = {
  open: boolean;
  // Another sheet is open over this one.
  covered: boolean;
  // This one is nested in a sheet that is open, so the scrim under it already dims the page.
  behind: boolean;
  cover: (by: 1 | -1) => void;
  // The control that was last pressed to open this sheet.
  remember: (trigger: Element) => void;
};

const DrawerContext = React.createContext<DrawerContextProps | null>(null);

// vaul's own close animation is half a second.
const CLOSE_MS = 500;

// The sheets open from the bottom and have no snap points, so only these of vaul's props are passed.
type DrawerProps = {
  open?: boolean;
  onOpenChange?: (open: boolean, details?: { trigger: Element | undefined }) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  modal?: boolean;
  dismissible?: boolean;
  children?: React.ReactNode;
};

function Drawer({ open, onOpenChange, onOpenChangeComplete, ...props }: DrawerProps) {
  const parent = React.useContext(DrawerContext);
  const [nested] = React.useState(() => parent?.open === true);
  const trigger = React.useRef<Element | null>(null);
  const [covers, setCovers] = React.useState(0);
  const cover = React.useCallback((by: 1 | -1) => setCovers((n) => n + by), []);
  const remember = React.useCallback((element: Element) => {
    trigger.current = element;
  }, []);
  const shown = open === true;
  const behind = nested && parent?.open === true;

  const complete = React.useEffectEvent((now: boolean) => onOpenChangeComplete?.(now));
  const last = React.useRef(shown);
  React.useEffect(() => {
    if (last.current === shown) return;
    last.current = shown;
    const timer = setTimeout(() => complete(shown), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  const parentCover = parent?.cover;
  React.useEffect(() => {
    if (!behind || !shown || !parentCover) return;
    parentCover(1);
    return () => parentCover(-1);
  }, [behind, shown, parentCover]);

  const covered = covers > 0;
  const value = React.useMemo(() => ({ open: shown, covered, behind, cover, remember }), [shown, covered, behind, cover, remember]);

  return (
    <DrawerContext.Provider value={value}>
      <DrawerPrimitive.Root
        data-slot="drawer"
        autoFocus
        nested={nested}
        open={open}
        onOpenChange={(next) => onOpenChange?.(next, { trigger: next ? (trigger.current ?? undefined) : undefined })}
        {...props}
      />
    </DrawerContext.Provider>
  );
}

function DrawerTrigger({ onClick, ...props }: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  const context = React.useContext(DrawerContext);
  return (
    <DrawerPrimitive.Trigger
      data-slot="drawer-trigger"
      onClick={(event) => {
        // Safari doesn't focus a tapped button, so the opener is the element the tap landed on.
        context?.remember(event.currentTarget);
        onClick?.(event);
      }}
      {...props}
    />
  );
}

function DrawerPortal({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Portal>) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

function DrawerClose({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

function DrawerOverlay({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn("fixed inset-0 z-50", className)}
      {...props}
    />
  );
}

// What Base UI called finalFocus: the element to focus when the sheet closes, true for the browser's own choice, false
// for none.
type FinalFocus = () => HTMLElement | boolean | null;

function DrawerContent({
  className,
  children,
  finalFocus,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Content> & { finalFocus?: FinalFocus }) {
  const context = React.useContext(DrawerContext);
  const covered = context?.covered === true;

  return (
    <DrawerPortal>
      {/* A sheet over another has no scrim of its own, since the one under it is still there. It keeps an invisible one,
          which is what holds the page still and takes the tap that closes it. */}
      <DrawerOverlay className={context?.behind ? undefined : "bg-(--scrim)"} />
      <DrawerPrimitive.Content
        data-slot="drawer-popup"
        data-nested-drawer-open={covered ? "" : undefined}
        // Lenis (the About page's smooth scroll) checks every node on a wheel or touch's path, so this one attribute
        // lets each sheet's scrolling body scroll natively.
        data-lenis-prevent=""
        aria-describedby={undefined}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-6rem)] w-full max-w-120 flex-col rounded-t-lg bg-surface text-ink shadow-sheet outline-none",
          // Reduced motion: a crossfade in place of the slide.
          "motion-reduce:transform-none! motion-reduce:data-[state=closed]:animate-godui-fade-out! motion-reduce:data-[state=open]:animate-godui-fade-in!",
          className
        )}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event);
          // A touch opens the sheet with focus on the sheet itself, so no keyboard comes up under the first field.
          if (event.defaultPrevented || !window.matchMedia("(pointer: coarse)").matches) return;
          event.preventDefault();
          if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          if (event.defaultPrevented || finalFocus === undefined) return;
          const target = finalFocus();
          if (target instanceof HTMLElement) {
            event.preventDefault();
            target.focus();
            if (document.activeElement === target) return;
          } else if (target !== true) {
            event.preventDefault();
            return;
          }
          // Nothing to go back to: a sheet closing over another leaves focus in the one under it, not on the page.
          const under = [...document.querySelectorAll<HTMLElement>('[data-slot="drawer-popup"]')].filter((popup) => popup !== event.target).at(-1);
          if (under) {
            event.preventDefault();
            under.focus({ preventScroll: true });
          }
        }}
        {...props}
      >
        <div
          data-slot="drawer-content"
          className={cn(
            "flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain rounded-[inherit] transition-opacity duration-300 select-text",
            covered && "opacity-0"
          )}
        >
          {children}
        </div>
      </DrawerPrimitive.Content>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="drawer-header" className={cn("flex shrink-0 flex-col gap-0.5 p-4 pb-0", className)} {...props} />;
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="drawer-footer" className={cn("mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0", className)} {...props} />;
}

function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return <DrawerPrimitive.Title data-slot="drawer-title" className={cn("text-ink", className)} {...props} />;
}

function DrawerDescription({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("body text-balance text-ink-2", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
