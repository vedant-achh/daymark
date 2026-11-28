"use client";

import { KeyboardIcon } from "@phosphor-icons/react/dist/ssr/Keyboard";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { PlusCircleIcon } from "@phosphor-icons/react/dist/ssr/PlusCircle";
import { useState } from "react";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { NoKeySheet } from "./no-key-sheet";

// The dock at the foot of every screen: Type on the start side, the 96 px mic (Talk) in the middle and Add by hand on
// the end side. With no key, Type and Talk explain what's missing. The agent and hand entry aren't wired yet, so with a
// key Type and Talk do nothing, and Add by hand does nothing either way.
export function Dock({ lang, hasKey }: { lang: Lang; hasKey: boolean }) {
  const [noKeyOpen, setNoKeyOpen] = useState(false);
  const needsKey = () => {
    if (!hasKey) setNoKeyOpen(true);
  };
  return (
    <div className="dm-dockbar">
      <button type="button" className="dm-dock-btn dm-press" onClick={needsKey}>
        <KeyboardIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
        <span className="label">{t(lang, "type")}</span>
      </button>
      <button type="button" className="dm-dock-btn dm-press" onClick={needsKey}>
        <span className="dm-mic">
          <MicrophoneIcon className="dm-i" weight="fill" aria-hidden />
        </span>
        <span className="label">{t(lang, "talk")}</span>
      </button>
      <button type="button" className="dm-dock-btn dm-press">
        <PlusCircleIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
        <span className="label">{t(lang, "addByHand")}</span>
      </button>
      <NoKeySheet lang={lang} open={noKeyOpen} onOpenChange={setNoKeyOpen} />
    </div>
  );
}
