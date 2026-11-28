"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import type { Sheet } from "@/lib/use-sheet";

// What Talk and Type say when this copy has no ElevenLabs key: what's missing, by its exact name, and that the rest
// works. Add by hand swaps this sheet for hand entry.
export function NoKeySheet({ lang, sheet, onAddByHand }: { lang: Lang; sheet: Sheet; onAddByHand: () => void }) {
  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <div className="dm-sheet-body">
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="readback">{t(lang, "noKey")}</DrawerTitle>
          <p className="dm-note">
            <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
            <span lang="en">{t(lang, "keyNotSet")}</span>
            <code className="dm-code">ELEVENLABS_API_KEY</code>
          </p>
          <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={onAddByHand}>
            {t(lang, "addByHand")}
          </button>
          <DrawerClose className="dm-btn dm-btn-quiet dm-btn-block dm-press">{t(lang, "close")}</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
