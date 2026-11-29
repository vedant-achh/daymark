"use client";

import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { MicrophoneSlashIcon } from "@phosphor-icons/react/dist/ssr/MicrophoneSlash";
import { DrawerClose, DrawerTitle } from "@/components/ui/drawer";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// Before the mic is asked for: why, and a button that makes the phone ask. The phone's prompt appears over this sheet.
// When the phone refuses (or has no mic) it shows the steps to allow it and "Talk by typing", which opens chat. There is
// no Try again, since only the phone's settings can fix a refusal.
export function MicSheet({ lang, refused, onAllow, onType }: { lang: Lang; refused: boolean; onAllow: () => void; onType: () => void }) {
  return (
    <div className="dm-sheet-body">
      <span className="dm-grab" aria-hidden="true" />
      <DrawerTitle className="readback">{t(lang, refused ? "agentSheetMicRefusedTitle" : "agentSheetMicTitle")}</DrawerTitle>
      {refused ? (
        <ol className="dm-agent-steps">
          <li>{t(lang, "agentSheetMicStep1")}</li>
          <li>{t(lang, "agentSheetMicStep2")}</li>
          <li>{t(lang, "agentSheetMicStep3")}</li>
        </ol>
      ) : (
        <p className="dm-note">
          <MicrophoneIcon className="dm-i" weight="fill" aria-hidden />
          <span>{t(lang, "agentSheetMicBody")}</span>
        </p>
      )}
      {refused ? (
        <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={onType}>
          <MicrophoneSlashIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "agentSheetTypeInstead")}
        </button>
      ) : (
        <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={onAllow}>
          {t(lang, "agentSheetMicAllow")}
        </button>
      )}
      <DrawerClose className="dm-btn dm-btn-quiet dm-btn-block dm-press">{t(lang, "close")}</DrawerClose>
    </div>
  );
}
