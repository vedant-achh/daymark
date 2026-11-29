"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";
import { TakeRecord } from "@/components/take-record";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useSheet } from "@/lib/use-sheet";

export type DeleteWords = {
  open: string; title: string; what: string; takeFirst: string; making: string; wait: string; next: string; cancel: string;
  confirm: string; shared: string; failed: string;
};

// Clears what the service worker kept, when there is one, so a deleted account leaves nothing readable on the phone (S18).
// A restore uses it too, since the phone's worker changes.
export async function clearCaches(): Promise<void> {
  const registration = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  if (!registration || !("caches" in window)) return;
  await Promise.all((await caches.keys()).map((key) => caches.delete(key)));
}

// Delete the account in two steps (§6.10 rules out a hold gesture): what goes and the way to take the record first,
// then a plain cancel next to a red confirm. The shared demo has no button, only the reason.
export function DeleteSheet({ shared, words }: { shared: boolean; words: DeleteWords }): ReactElement {
  const sheet = useSheet("delete");
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);

  if (shared) return <p className="body dm-2">{words.shared}</p>;

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setProblem(false);
    const response = await fetch("/api/account/delete", { method: "POST" }).catch(() => null);
    if (response?.status !== 200) {
      setProblem(true);
      setBusy(false);
      return;
    }
    await clearCaches().catch(() => undefined);
    sheet.onOpenChange(false);
    setBusy(false);
    router.refresh();
  };

  return (
    <>
      <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press"
        onClick={(event) => {
          setStep(1);
          setProblem(false);
          sheet.show(event.currentTarget);
        }}>
        {words.open}
      </button>
      <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
        <DrawerContent finalFocus={sheet.finalFocus}>
          <div className="dm-sheet-body">
            <span className="dm-grab" aria-hidden="true" />
            {step === 1 ? (
              <>
                <DrawerTitle className="title">{words.title}</DrawerTitle>
                <DrawerDescription>{words.what}</DrawerDescription>
                <TakeRecord label={words.takeFirst} making={words.making} failed={words.failed} primary={false} />
                <p className="body">{words.wait}</p>
                <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={() => setStep(2)}>
                  {words.next}
                </button>
              </>
            ) : (
              <>
                <DrawerTitle className="title">{words.title}</DrawerTitle>
                <p className="body">{words.wait}</p>
                <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press"
                  onClick={() => sheet.onOpenChange(false)}>
                  {words.cancel}
                </button>
                <button type="button" aria-disabled={busy} onClick={() => void remove()}
                  className="dm-btn dm-btn-lg dm-btn-block dm-press bg-(--gap) text-(--canvas)">
                  {words.confirm}
                </button>
                <div role="alert">
                  {problem && (
                    <p className="dm-problem">
                      <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
                      {words.failed}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
