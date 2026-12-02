"use client";

import { KeyboardIcon } from "@phosphor-icons/react/dist/ssr/Keyboard";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { PlusCircleIcon } from "@phosphor-icons/react/dist/ssr/PlusCircle";
import { usePathname } from "next/navigation";
import { type MouseEvent, useEffect, useRef } from "react";
import type { Employer, Worker } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { useRendered, useSheet } from "@/lib/use-sheet";
import { openAgent, warmAgent } from "@/lib/open-agent";
import { HandEntrySheet } from "./hand-entry-sheet";
import { NoKeySheet } from "./no-key-sheet";

// The dock at the foot of every screen: Type on the start side, the 96 px mic (Talk) in the middle and Add by hand on
// the end side. It's a named landmark, so a screen reader's list of landmarks reaches it. With no key, Type and Talk
// explain what's missing. With a key they open the AgentSheet: Type in chat, Talk in voice.
export function Dock({ worker, employers, hasKey }: { worker: Pick<Worker, "lang" | "pack">; employers: Employer[]; hasKey: boolean }) {
  const { lang } = worker;
  // The start page and About are read by people who have no record yet, so the dock stays off them.
  const path = usePathname();
  const hidden = path === "/start" || path === "/about";
  const noKey = useSheet("nokey");
  const hand = useSheet("hand");
  // The button that opened the no-key sheet. Hand entry takes its place when the sheet swaps for hand entry.
  const keyOpener = useRef<HTMLElement | null>(null);
  // The layout makes the list anew on each server render, so this marks a refresh landing.
  useRendered(employers);
  // With an agent to open, fetch its code once the page is idle, so the first Talk tap is quick.
  useEffect(() => {
    if (hasKey) warmAgent();
  }, [hasKey]);
  const needsKey = (event: MouseEvent<HTMLButtonElement>, mode: "voice" | "chat") => {
    if (hasKey) return openAgent(mode);
    keyOpener.current = event.currentTarget;
    noKey.show(event.currentTarget);
  };
  if (hidden) return null;
  return (
    <section className="dm-dockbar" aria-label={t(lang, "newEntry")}>
      <button type="button" className="dm-dock-btn dm-press" onClick={(event) => needsKey(event, "chat")}>
        <KeyboardIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
        <span className="label">{t(lang, "type")}</span>
      </button>
      <button type="button" className="dm-dock-btn dm-press" onClick={(event) => needsKey(event, "voice")}>
        <span className="dm-mic">
          <MicrophoneIcon className="dm-i" weight="fill" aria-hidden />
        </span>
        <span className="label">{t(lang, "talk")}</span>
      </button>
      <button type="button" className="dm-dock-btn dm-press" onClick={(event) => hand.show(event.currentTarget)}>
        <PlusCircleIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
        <span className="label">{t(lang, "addByHand")}</span>
      </button>
      <NoKeySheet lang={lang} sheet={noKey} onAddByHand={() => {
        noKey.onOpenChange(false);
        hand.show(keyOpener.current);
      }} />
      <HandEntrySheet worker={worker} employers={employers} sheet={hand} />
    </section>
  );
}


