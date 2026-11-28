"use client";

import { KeyboardIcon } from "@phosphor-icons/react/dist/ssr/Keyboard";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { PlusCircleIcon } from "@phosphor-icons/react/dist/ssr/PlusCircle";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { useSheet } from "@/lib/use-sheet";
import { NoKeySheet } from "./no-key-sheet";

// The dock at the foot of every screen: Type on the start side, the 96 px mic (Talk) in the middle and Add by hand on
// the end side. It's a named landmark, so a screen reader's list of landmarks reaches it. With no key, Type and Talk
// explain what's missing. The agent and hand entry aren't wired yet, so with a key Type and Talk do nothing, and Add
// by hand does nothing either way.
export function Dock({ lang, hasKey }: { lang: Lang; hasKey: boolean }) {
  const noKey = useSheet("nokey");
  const needsKey = () => {
    if (!hasKey) noKey.onOpenChange(true);
  };
  return (
    <section className="dm-dockbar" aria-label={t(lang, "newEntry")}>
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
      <NoKeySheet lang={lang} open={noKey.open} onOpenChange={noKey.onOpenChange} />
    </section>
  );
}
