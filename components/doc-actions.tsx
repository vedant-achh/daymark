"use client";

import { FilePdfIcon } from "@phosphor-icons/react/dist/ssr/FilePdf";
import { ShareNetworkIcon } from "@phosphor-icons/react/dist/ssr/ShareNetwork";
import { useEffect, useRef } from "react";
import { toast } from "@/components/ui/toast";
import { printReady } from "@/lib/photos";

// The strings arrive already in the worker's language, so this takes no row and no lang.
export type DocActionsProps = {
  title: string; text: string; autoPrint: boolean;
  labels: { save: string; send: string; hint: string; copied: string; failed: string };
};

// Hands the phone's share sheet the document as text. If it can't, the text goes to the clipboard.
export async function sendText(title: string, text: string, labels: { copied: string; failed: string }): Promise<void> {
  try {
    if (typeof navigator.share === "function") {
      await navigator.share({ title, text });
      return;
    }
  } catch (error) {
    // The worker closing the share sheet isn't a failure.
    if (error instanceof DOMException && error.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast.add({ title: labels.copied, type: "saved" });
  } catch {
    toast.add({ title: labels.failed, type: "error" });
  }
}

// Save as PDF opens the print dialog once the fonts are in, so the PDF has the page's script and not a fallback.
export function DocActions({ title, text, autoPrint, labels }: DocActionsProps) {
  const printed = useRef(false);
  const print = async () => {
    await document.fonts.ready;
    // A case summary's photos come from this phone's storage, so the dialog waits for them, but not for long.
    await Promise.race([printReady(), new Promise((resolve) => setTimeout(resolve, 3000))]);
    window.print();
  };
  useEffect(() => {
    // The ref keeps Strict Mode's second effect run from opening the dialog twice.
    if (!autoPrint || printed.current) return;
    printed.current = true;
    void print();
  }, [autoPrint]);

  return (
    <div className="dm-doc-actions">
      <div className="dm-doc-action">
        <button type="button" className="dm-btn dm-btn-primary dm-press" onClick={() => void print()}>
          <FilePdfIcon className="dm-i" weight="bold" aria-hidden />
          {labels.save}
        </button>
        <p className="dm-tag">{labels.hint}</p>
      </div>
      <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={() => void sendText(title, text, labels)}>
        <ShareNetworkIcon className="dm-i" weight="bold" aria-hidden />
        {labels.send}
      </button>
    </div>
  );
}
