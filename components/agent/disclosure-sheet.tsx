"use client";

import { RobotIcon } from "@phosphor-icons/react/dist/ssr/Robot";
import { DrawerClose, DrawerTitle } from "@/components/ui/drawer";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// Shown once per phone before the first conversation: the agent is an AI, and where the words go. Plan 03's consent
// step stays the real gate; this only makes sure nothing reaches the agent before the worker has seen it.
export function DisclosureSheet({ lang, onOk }: { lang: Lang; onOk: () => void }) {
  return (
    <div className="dm-sheet-body">
      <span className="dm-grab" aria-hidden="true" />
      <DrawerTitle className="readback">{t(lang, "agentSheetDisclosureTitle")}</DrawerTitle>
      <p className="dm-note">
        <RobotIcon className="dm-i" weight="fill" aria-hidden />
        <span>{t(lang, "agentSheetDisclosureBody")}</span>
      </p>
      <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={onOk}>
        {t(lang, "agentSheetDisclosureOk")}
      </button>
      <DrawerClose className="dm-btn dm-btn-quiet dm-btn-block dm-press">{t(lang, "close")}</DrawerClose>
    </div>
  );
}
