"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";

// What Talk and Type say when this copy has no ElevenLabs key: what's missing, by its exact name, and that the rest works.
export function NoKeySheet({ lang, open, onOpenChange }: { lang: Lang; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="dm-sheet-body">
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="readback">{t(lang, "noKey")}</DrawerTitle>
          <p className="dm-note">
            <WarningCircleIcon className="dm-i" weight="bold" aria-hidden />
            <span lang="en">{t(lang, "keyNotSet")}</span>
            <code className="dm-code">ELEVENLABS_API_KEY</code>
          </p>
          {/* Hand entry isn't built yet, so for now this closes the sheet as well. */}
          <DrawerClose className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press">{t(lang, "addByHand")}</DrawerClose>
          <DrawerClose className="dm-btn dm-btn-quiet dm-btn-block dm-press">{t(lang, "close")}</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
