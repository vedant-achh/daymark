"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { DeviceMobileIcon } from "@phosphor-icons/react/dist/ssr/DeviceMobile";
import { useState } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { dateLabel } from "@/lib/engine/dates";
import type { Employer, Worker } from "@/lib/engine/types";
import type { BaseItem } from "@/lib/engine/validate";
import { screenLang, t } from "@/lib/i18n";
import { toast } from "@/components/ui/toast";
import { drop, type Kept, keptLate, restore } from "@/lib/outbox";
import { outboxStore, useKept, useMark } from "@/lib/use-outbox";
import { useSheet } from "@/lib/use-sheet";
import { Monogram } from "./employer-chip";
import { HandEntrySheet } from "./hand-entry-sheet";

// The entry a kept item is about. A removal is never kept, since only hand entry's own form is.
const baseOf = (item: Kept): BaseItem | null => {
  const first = item.input.items[0];
  if (first === undefined || first.kind === "removal") return null;
  return first.kind === "fix" ? first.item : first;
};

// Home's banner for entries kept on the phone, above the waiting-card banner, and the sheet it opens. Each item is a
// row with a button to remove it. An item the server refused reads "सुधार चाहिए", and a tap opens hand entry filled with
// it. That form sends it again under the same key, so it makes one card however often it was sent. The hand entry stays
// mounted after the item goes, so the card it made keeps its flow.
export function OutboxBanner({ worker, employers }: { worker: Pick<Worker, "lang" | "pack">; employers: Employer[] }) {
  const { lang } = worker;
  const items = useKept(useMark());
  const sheet = useSheet("outbox");
  const fixSheet = useSheet("outbox-fix");
  const [fixing, setFixing] = useState<{ item: Kept; n: number } | null>(null);
  const screen = screenLang(lang);
  const now = new Date();

  return (
    <>
      {items.length > 0 && (
        <button type="button" className="dm-banner dm-press" onClick={(event) => sheet.show(event.currentTarget)}>
          <DeviceMobileIcon className="dm-i dm-i-signal" weight="bold" aria-hidden />
          <span className="dm-stack">
            <span className="body">{t(lang, "keptCount", { count: items.length })}</span>
            <span className="dm-note">{t(lang, "keptSoon")}</span>
          </span>
          <CaretRightIcon className="dm-i dm-i-3 dm-i-flip" weight="bold" aria-hidden />
        </button>
      )}
      <Drawer open={sheet.open && items.length > 0} onOpenChange={sheet.onOpenChange}>
        <DrawerContent finalFocus={sheet.finalFocus}>
          <div className="dm-sheet-body">
            <span className="dm-grab" aria-hidden="true" />
            <DrawerTitle className="title">{t(lang, "keptTitle")}</DrawerTitle>
            <ul className="dm-list">
              {items.map((item) => {
                const base = baseOf(item);
                const ref = base?.employer;
                const id = ref !== undefined && "id" in ref ? ref.id : undefined;
                const index = id === undefined ? -1 : employers.findIndex((e) => e.id === id);
                const name = ref === undefined ? "" : "id" in ref ? employers[index]?.name ?? "" : ref.newName;
                const day = base === null ? "" : "to" in base && base.to !== undefined
                  ? t(lang, "dateRange", { from: dateLabel(base.date, screen), to: dateLabel(base.to, screen) })
                  : dateLabel(base.date, screen);
                const labels = [
                  item.problems !== undefined ? t(lang, "keptNeedsFix") : t(lang, "keptOnPhone"),
                  keptLate(item, now) ? t(lang, "lateLabel") : null,
                ].filter((label) => label !== null);
                const words = (
                  <>
                    <p className="body">{name}</p>
                    <p className="dm-tag">{[day, base === null ? "" : t(lang, `kind_${base.kind}`)].join(", ")}</p>
                    <p className="dm-tag">{labels.join(", ")}</p>
                  </>
                );
                return (
                  <li key={item.clientKey} className="dm-lrow">
                    <Monogram name={name || "?"} tint={(Math.max(index, 0) % 6) + 1} />
                    {item.problems === undefined ? <div>{words}</div> : (
                      <button type="button" className="dm-press text-start" onClick={(event) => {
                        setFixing((was) => ({ item, n: (was?.n ?? 0) + 1 }));
                        fixSheet.show(event.currentTarget);
                      }}>
                        {words}
                      </button>
                    )}
                    <button type="button" className="dm-btn dm-btn-quiet dm-press" onClick={() => {
                      if (items.length === 1) sheet.onOpenChange(false);
                      drop(outboxStore, item.clientKey);
                      // The entry is only on this phone, so the toast offers it back under the same key.
                      toast.add({ title: t(lang, "keptRemoved"), type: "undone", timeout: 8000,
                        actionProps: { children: t(lang, "undo"), onClick: () => restore(outboxStore, item) } });
                    }}>
                      {t(lang, "remove")}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </DrawerContent>
      </Drawer>
      {fixing && (
        <HandEntrySheet key={fixing.n} worker={worker} employers={employers} sheet={fixSheet}
          preset={{ item: fixing.item.input.items[0], keptKey: fixing.item.clientKey }} />
      )}
    </>
  );
}
