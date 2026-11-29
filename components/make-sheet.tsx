"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { ClipboardTextIcon } from "@phosphor-icons/react/dist/ssr/ClipboardText";
import { FileTextIcon } from "@phosphor-icons/react/dist/ssr/FileText";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";
import { Pending } from "@/components/navigation";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import { useSheet } from "@/lib/use-sheet";

export type MakeLabels = { make: string; boardPart: string; fullRecord: string; caseSummary: string; full: string; failed: string };

// "बनाएँ": the documents a worker can make from here. The board pack's part is offered only where there is a pack, and
// opens the pack. The full record is made at once and opened. A row replaces the sheet's history entry, as Home's
// Everything sheet does, so Back from the new page comes to this screen with the sheet closed.
export function MakeSheet({ boardPack, labels }: { boardPack: boolean; labels: MakeLabels }): ReactElement {
  const sheet = useSheet("documents-make");
  const router = useRouter();
  const [making, setMaking] = useState(false);

  const makeRecord = async () => {
    if (making) return;
    setMaking(true);
    const response = await fetch("/api/documents", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "record" }),
    }).catch(() => null);
    const data: { id?: string; reason?: string } = response ? await response.json().catch(() => ({})) : {};
    if (response?.status === 200 && typeof data.id === "string") {
      router.replace(`/documents/${data.id}`);
      return;
    }
    setMaking(false);
    toast.add({ title: data.reason === "too_many_documents" ? labels.full : labels.failed, type: "error" });
  };

  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
      <DrawerTrigger className="dm-btn dm-btn-primary dm-press">
        <PlusIcon className="dm-i" weight="bold" aria-hidden />
        {labels.make}
      </DrawerTrigger>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <div className="dm-sheet-body">
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title">{labels.make}</DrawerTitle>
          <ul className="dm-list">
            {boardPack && (
              <li>
                <Link href="/board/pack" replace className="dm-lrow dm-press">
                  <Pending />
                  <ClipboardTextIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
                  <span className="body">{labels.boardPart}</span>
                  <CaretRightIcon className="dm-i dm-i-3 dm-i-flip" weight="bold" aria-hidden />
                </Link>
              </li>
            )}
            <li>
              <button type="button" className="dm-lrow dm-press w-full text-start" aria-disabled={making} aria-busy={making}
                onClick={() => void makeRecord()}>
                <FileTextIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
                <span className="body">{labels.fullRecord}</span>
                <CaretRightIcon className="dm-i dm-i-3 dm-i-flip" weight="bold" aria-hidden />
              </button>
            </li>
            <li>
              <Link href="/help/case" replace className="dm-lrow dm-press">
                <Pending />
                <FileTextIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
                <span className="body">{labels.caseSummary}</span>
                <CaretRightIcon className="dm-i dm-i-3 dm-i-flip" weight="bold" aria-hidden />
              </Link>
            </li>
          </ul>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
