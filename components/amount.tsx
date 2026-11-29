"use client";

import { createContext, type ReactNode, useContext, useState } from "react";
import { MASK, maskMoney } from "@/lib/mask";

// The "hide amounts" switch, read from the dm_p cookie by the layout. `label` names the tap target for a screen reader.
const Hide = createContext<{ hide: boolean; label: string }>({ hide: false, label: "" });

export function HideProvider({ hide, label, children }: { hide: boolean; label: string; children: ReactNode }) {
  return <Hide value={{ hide, label }}>{children}</Hide>;
}

// A rupee figure, or a line with one in it. While amounts are hidden it reads ₹ ••• (or the line with each figure masked)
// until tapped, and a tap shows it until the page is left. It is a span, not a button, so it can sit inside a link: the
// tap that reveals it doesn't open the link.
export function Amt({ children, masked }: { children: ReactNode; masked?: string }) {
  const { hide, label } = useContext(Hide);
  const [shown, setShown] = useState(false);
  if (!hide || shown) return children;
  const text = masked ?? (typeof children === "string" ? maskMoney(children) : MASK);
  const reveal = () => setShown(true);
  return (
    <span role="button" tabIndex={0} aria-label={label} className="dm-press cursor-pointer"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        reveal();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        reveal();
      }}>
      {text}
    </span>
  );
}
