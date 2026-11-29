"use client";

import { CopyIcon } from "@phosphor-icons/react/dist/ssr/Copy";
import { HandshakeIcon } from "@phosphor-icons/react/dist/ssr/Handshake";
import { PrinterIcon } from "@phosphor-icons/react/dist/ssr/Printer";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr/WhatsappLogo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, useEffect, useState } from "react";
import { SlowWait, useAbort } from "@/components/slow-wait";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import { waLink } from "@/lib/engine/hisaab";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { useSheet } from "@/lib/use-sheet";
import { useOnline } from "@/lib/use-outbox";

// "पैसे अटके हैं": the help sheet on an employer who owes money. `message` is the reminder, written on the server from the
// record (amount, days, dates), and `help` is the one line of free help. Nothing here is sent anywhere by itself: the
// worker taps WhatsApp or Copy, or makes the one-page summary, which is the case summary document opened for printing.
// `wage` is the minimum wage line for a Delhi worker who has said their level of work, or empty.
// `autoOpen` is for the agent's open_pay_stuck, which opens the employer's screen on ?check=stuck.
export function StuckSheet({ lang, employerId, message, help, wage = "", autoOpen = false }: { lang: Lang; employerId: string; message: string; help: string; wage?: string; autoOpen?: boolean }): ReactElement {
  const sheet = useSheet(`stuck-${employerId}`);
  const { show } = sheet;
  useEffect(() => {
    if (autoOpen) show(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- show only calls the module's own show(name, opener), and the name is fixed by employerId
  }, [autoOpen, employerId]);
  const router = useRouter();
  const online = useOnline();
  const abort = useAbort();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(message);
      toast.add({ title: t(lang, "hisaabStuckCopied"), type: "saved" });
    } catch {
      toast.add({ title: t(lang, "notSent"), type: "error" });
    }
  };

  const print = async (): Promise<void> => {
    if (busy || !online) return;
    setBusy(true);
    setProblem(null);
    const response = await fetch("/api/case", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ employerId }), signal: abort.start(),
    }).catch(() => null);
    const data: { id?: string; reason?: string } = response ? await response.json().catch(() => ({})) : {};
    if (response?.status === 200 && typeof data.id === "string") {
      router.push(`/documents/${data.id}?print=1`);
      return;
    }
    setProblem(t(lang, data.reason === "too_many_documents" ? "docsFull" : "caseFailed"));
    setBusy(false);
  };

  return (
    <>
      <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={(event) => sheet.show(event.currentTarget)}>
        <HandshakeIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, "hisaabStuckOpen")}
      </button>
      <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
        <DrawerContent finalFocus={sheet.finalFocus}>
          <div className="dm-sheet-body">
            <span className="dm-grab" aria-hidden="true" />
            <DrawerTitle className="title">{t(lang, "hisaabStuckOpen")}</DrawerTitle>
            <DrawerDescription>{t(lang, "hisaabStuckIntro")}</DrawerDescription>

            <section className="dm-stack" aria-labelledby="stuck-reminder">
              <h3 className="label dm-2" id="stuck-reminder">{t(lang, "hisaabStuckReminderHead")}</h3>
              <p className="dm-card body whitespace-pre-line" dir="auto">{message}</p>
              <div className="dm-chips">
                <a href={waLink(message)} target="_blank" rel="noopener noreferrer" className="dm-btn dm-btn-primary dm-press">
                  <WhatsappLogoIcon className="dm-i" weight="bold" aria-hidden />
                  {t(lang, "hisaabStuckWhatsapp")}
                </a>
                <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={() => void copy()}>
                  <CopyIcon className="dm-i" weight="bold" aria-hidden />
                  {t(lang, "hisaabStuckCopy")}
                </button>
              </div>
            </section>

            {wage !== "" && (
              <section className="dm-stack" aria-labelledby="stuck-wage">
                <h3 className="label dm-2" id="stuck-wage">{t(lang, "mwTitle")}</h3>
                <p className="body">{wage}</p>
              </section>
            )}

            <section className="dm-stack" aria-labelledby="stuck-print">
              <h3 className="label dm-2" id="stuck-print">{t(lang, "hisaabStuckPrintHead")}</h3>
              <p className="body dm-2">{t(lang, "hisaabStuckPrintHint")}</p>
              <button type="button" className="dm-btn dm-btn-secondary dm-press dm-self-start" aria-disabled={busy || !online} aria-busy={busy}
                onClick={() => void print()}>
                <PrinterIcon className="dm-i" weight="bold" aria-hidden />
                {busy ? t(lang, "caseMaking") : t(lang, "hisaabStuckPrint")}
              </button>
              <SlowWait active={busy} lang={lang} onCancel={abort.cancel} />
              <div role="alert">
                {problem !== null && <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{problem}</p>}
              </div>
              {!online && <p className="dm-tag" role="status">{t(lang, "offSaveWaits")}</p>}
            </section>

            {help !== "" && (
              <section className="dm-stack">
                <p className="body dm-strong">{t(lang, "hisaabStuckHelp", { help })}</p>
                <Link href="/help" className="dm-btn dm-btn-quiet dm-press dm-self-start">{t(lang, "hisaabStuckHelpMore")}</Link>
              </section>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
