"use client"

import * as React from "react"
import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowCounterClockwise"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { WarningIcon } from "@phosphor-icons/react/dist/ssr/Warning"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"
import { cn } from "cn"

import type { Lang } from "@/lib/engine/types"
import { t } from "@/lib/i18n"

// One toast at a time: a new one takes the place of the last.
const toast = ToastPrimitive.createToastManager()

function ToastProvider({ ...props }: ToastPrimitive.Provider.Props) {
  return <ToastPrimitive.Provider {...props} />
}

function ToastPortal({ ...props }: ToastPrimitive.Portal.Props) {
  return <ToastPrimitive.Portal data-slot="toast-portal" {...props} />
}

function ToastViewport({ className, ...props }: ToastPrimitive.Viewport.Props) {
  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      className={cn(
        // Above the dock, in the app's centred column. While a sheet is open it moves to the band a sheet leaves free at
        // the top, so it never covers the sheet's buttons, and slides in from that edge.
        "pointer-events-none fixed inset-x-4 bottom-[calc(var(--dock-h)+env(safe-area-inset-bottom,0px)+0.5rem)] z-60 mx-auto w-auto max-w-112 outline-none [--toast-from:150%]",
        "sheet-open:top-[calc(env(safe-area-inset-top,0px)+0.5rem)] sheet-open:bottom-auto sheet-open:[--toast-from:-150%]",
        className
      )}
      {...props}
    />
  )
}

function Toast({ className, ...props }: ToastPrimitive.Root.Props) {
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      className={cn(
        // Inverse colours: an ink ground with canvas text.
        "group/toast pointer-events-auto absolute end-0 bottom-0 sheet-open:top-0 sheet-open:bottom-auto z-[calc(1000-var(--toast-index))] w-full origin-bottom sheet-open:origin-top rounded-(--radius-s) bg-ink text-canvas shadow-sheet will-change-transform outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal",
        "[--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]",
        "h-(--height) [transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_320ms_var(--ease-drawer),opacity_320ms,height_150ms]",
        "after:absolute after:top-full after:start-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        "data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]",
        "data-limited:opacity-0 data-starting-style:[transform:translateY(var(--toast-from))]",
        "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(var(--toast-from))]",
        // Reduced motion: a crossfade in place of the slide.
        "motion-reduce:data-starting-style:transform-none motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:transform-none motion-reduce:data-ending-style:opacity-0",
        "data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
        "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
        "data-expanded:data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
        "data-expanded:data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
        "data-expanded:data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
        "data-expanded:data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
        className
      )}
      {...props}
    />
  )
}

function ToastContent({ className, ...props }: ToastPrimitive.Content.Props) {
  return (
    <ToastPrimitive.Content
      data-slot="toast-content"
      className={cn(
        "flex h-full items-center gap-2 overflow-hidden px-4 py-3 transition-opacity duration-250 ease-(--ease-drawer) data-behind:opacity-0 data-expanded:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function ToastTitle({ className, ...props }: ToastPrimitive.Title.Props) {
  return (
    <ToastPrimitive.Title
      data-slot="toast-title"
      className={cn("text-[15px] leading-[22px] font-semibold", className)}
      {...props}
    />
  )
}

function ToastDescription({
  className,
  ...props
}: ToastPrimitive.Description.Props) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      className={cn("text-[15px] leading-[22px]", className)}
      {...props}
    />
  )
}

function ToastAction({
  className,
  ...props
}: ToastPrimitive.Action.Props) {
  return (
    <ToastPrimitive.Action
      data-slot="toast-action"
      // While its answer is on the way, the action fades and drops its underline, at the same width.
      className={cn("dm-press -my-2 -me-2 min-h-12 shrink-0 rounded-(--radius-s) px-3 font-semibold underline underline-offset-3 aria-busy:cursor-progress aria-busy:no-underline aria-busy:opacity-60", className)}
      {...props}
    />
  )
}

// The caller names the button in the worker's language.
function ToastClose({
  className,
  children,
  ...props
}: ToastPrimitive.Close.Props) {
  return (
    <ToastPrimitive.Close
      data-slot="toast-close"
      className={cn(
        "dm-press relative grid size-12 shrink-0 place-items-center",
        className
      )}
      {...props}
    >
      {children ?? (
        <XIcon className="dm-i" aria-hidden="true" />
      )}
    </ToastPrimitive.Close>
  )
}

// One 24 px icon for each kind of toast this app shows.
function ToastIcon({ type }: { type: string | undefined }) {
  let icon: React.ReactNode = null

  if (type === "saved") {
    icon = (
      <CheckIcon className="dm-i" weight="bold" aria-hidden="true" />
    )
  }

  if (type === "undone") {
    icon = (
      <ArrowCounterClockwiseIcon className="dm-i" weight="bold" aria-hidden="true" />
    )
  }

  if (type === "error") {
    icon = (
      <WarningIcon className="dm-i" weight="fill" aria-hidden="true" />
    )
  }

  if (!icon) {
    return null
  }

  return (
    <span
      data-slot="toast-icon"
      className="shrink-0 [&_svg]:pointer-events-none"
    >
      {icon}
    </span>
  )
}

// The failed Undo, an error toast that never times out, also gets a 48 px close button. A saved toast stops timing out
// while its Undo is on the way, but gets none, so nothing on it moves.
function ToastList({ lang }: { lang: Lang }) {
  const { toasts } = ToastPrimitive.useToastManager()

  return toasts.map((toastItem) => (
    <Toast key={toastItem.id} toast={toastItem}>
      <ToastContent>
        <ToastIcon type={toastItem.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <ToastTitle />
          <ToastDescription />
        </div>
        <ToastAction />
        {toastItem.type === "error" && toastItem.timeout === 0 && <ToastClose aria-label={t(lang, "close")} />}
      </ToastContent>
    </Toast>
  ))
}

// One toast at a time, for 4 seconds unless it says otherwise.
function Toaster({
  children,
  lang,
  toastManager = toast,
  ...props
}: ToastPrimitive.Provider.Props & { lang: Lang }) {
  return (
    <ToastProvider toastManager={toastManager} limit={1} timeout={4000} {...props}>
      {children}
      <ToastPortal>
        <ToastViewport aria-label={t(lang, "notifications")}>
          <ToastList lang={lang} />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}

const createToastManager = ToastPrimitive.createToastManager
const useToastManager = ToastPrimitive.useToastManager

export {
  Toaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  createToastManager,
  toast,
  useToastManager,
}
