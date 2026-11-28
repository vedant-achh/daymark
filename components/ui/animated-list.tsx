"use client"

import React, {
  useEffect,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
} from "react"
import { AnimatePresence, useReducedMotionConfig, type MotionProps } from "motion/react"
import * as m from "motion/react-m"

import { cn } from "@/lib/utils"

// Edited from Magic UI: every child given on the first render is in the server HTML and shows at once
// (`AnimatePresence initial={false}`, and `index` starts at the last child). Only children added later step in, from
// 0.96 scale rather than 0, 40 ms apart rather than a second, and all together under reduced motion.
const animations: MotionProps = {
  initial: { scale: 0.96, opacity: 0 },
  animate: { scale: 1, opacity: 1, originY: 0 },
  exit: { scale: 0.96, opacity: 0 },
  transition: { type: "spring", stiffness: 350, damping: 40 },
}

export function AnimatedListItem({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <m.div {...animations} layout className="mx-auto w-full">
      {children}
    </m.div>
  )
}

export interface AnimatedListProps extends ComponentPropsWithoutRef<"div"> {
  children: React.ReactNode
  delay?: number
}

// Pass the children oldest first: the list shows them reversed, the last child on top. A newest-first list, such as
// listDocuments' rows, goes in reversed so the newest stays on top.
export const AnimatedList = React.memo(
  ({ children, className, delay = 40, ...props }: AnimatedListProps) => {
    const childrenArray = useMemo(
      () => React.Children.toArray(children),
      [children]
    )
    const [index, setIndex] = useState(childrenArray.length - 1)
    const reduce = useReducedMotionConfig()
    const shown = reduce ? childrenArray.length - 1 : index

    useEffect(() => {
      let timeout: ReturnType<typeof setTimeout> | null = null

      if (!reduce && index < childrenArray.length - 1) {
        timeout = setTimeout(() => {
          setIndex((prevIndex) => (prevIndex + 1) % childrenArray.length)
        }, delay)
      }

      return () => {
        if (timeout !== null) {
          clearTimeout(timeout)
        }
      }
    }, [index, delay, childrenArray.length, reduce])

    const itemsToShow = useMemo(() => {
      const result = childrenArray.slice(0, shown + 1).reverse()
      return result
    }, [shown, childrenArray])

    return (
      <div
        className={cn(`flex flex-col items-center gap-4`, className)}
        {...props}
      >
        <AnimatePresence initial={false}>
          {itemsToShow.map((item, i) => (
            <AnimatedListItem key={React.isValidElement(item) ? item.key : i}>
              {item}
            </AnimatedListItem>
          ))}
        </AnimatePresence>
      </div>
    )
  }
)

AnimatedList.displayName = "AnimatedList"
