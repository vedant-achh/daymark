"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import { type ReactElement, type ReactNode, useState } from "react";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

// An employer's "how this was worked out". Opening it is a layout animation: the card grows, its lines fade in and
// what comes after it on the screen slides down to make room. Closing is quicker. Reduced motion drops the movement
// and keeps the fade (MotionConfig's "user").
export function Breakdown({ summary, children, after }: { summary: string; children: ReactNode; after: ReactNode }): ReactElement {
  const [open, setOpen] = useState(false);
  const move = { layout: { duration: open ? 0.24 : 0.18, ease: EASE_OUT } };
  return (
    <LayoutGroup>
      <m.details layout open={open} className="dm-card" style={{ borderRadius: 20 }} transition={move}>
        <m.summary layout="position" transition={move} className="dm-summary body dm-strong"
          onClick={(event) => {
            event.preventDefault();
            setOpen((was) => !was);
          }}>
          {summary}
          <CaretRightIcon className="dm-i dm-i-flip dm-caret" weight="bold" aria-hidden />
        </m.summary>
        {open && (
          <m.div layout="position" className="dm-stack" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ ...move, opacity: { duration: 0.2, ease: EASE_OUT } }}>
            {children}
          </m.div>
        )}
      </m.details>
      <m.div layout="position" transition={move}>{after}</m.div>
    </LayoutGroup>
  );
}
