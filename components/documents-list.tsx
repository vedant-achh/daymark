"use client";

import { FilePdfIcon } from "@phosphor-icons/react/dist/ssr/FilePdf";
import { ShareNetworkIcon } from "@phosphor-icons/react/dist/ssr/ShareNetwork";
import { TrashIcon } from "@phosphor-icons/react/dist/ssr/Trash";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { sendText } from "@/components/doc-actions";
import { toast } from "@/components/ui/toast";
import { AnimatedList } from "@/components/ui/animated-list";

// What a row shows, already in the worker's language. Its share text is fetched when Send is tapped.
export type DocRow = { id: string; title: string; covers: string | null; made: string; receipt: string | null };
export type DocListLabels = {
  open: string; pdf: string; send: string; remove: string; removeAsk: string; cancel: string; confirm: string;
  copied: string; failed: string;
};

// One document. Removing asks first, in place of the buttons, and takes the document off the list only: it is a copy
// made from the record, so the record stays as it is.
function Row({ row, labels, onRemoved }: { row: DocRow; labels: DocListLabels; onRemoved: (id: string) => void }): ReactElement {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (asking) cancel.current?.focus();
  }, [asking]);

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    const response = await fetch(`/api/documents/${row.id}/remove`, { method: "POST" }).catch(() => null);
    // Gone already (404) is the same as removed.
    if (response?.status === 200 || response?.status === 404) {
      onRemoved(row.id);
      return;
    }
    setBusy(false);
    toast.add({ title: labels.failed, type: "error" });
  };

  const send = async () => {
    if (busy) return;
    const response = await fetch(`/api/documents/${row.id}/share`).catch(() => null);
    const data: { share?: string } = response?.status === 200 ? await response.json().catch(() => ({})) : {};
    if (typeof data.share !== "string") {
      toast.add({ title: labels.failed, type: "error" });
      return;
    }
    await sendText(row.title, data.share, labels);
  };

  return (
    <article className="dm-card" aria-label={row.title}>
      <div>
        <h2 className="body dm-strong">{row.title}</h2>
        {row.covers && <p className="dm-tag">{row.covers}</p>}
        <p className="dm-tag">{row.made}</p>
        {row.receipt && <p className="dm-tag dm-num">{row.receipt}</p>}
      </div>
      {asking ? (
        <div className="dm-stack" role="group" aria-label={labels.removeAsk}>
          <p className="body">{labels.removeAsk}</p>
          <div className="dm-docs-actions">
            <button ref={cancel} type="button" className="dm-btn dm-btn-secondary dm-press" onClick={() => setAsking(false)}>
              {labels.cancel}
            </button>
            <button type="button" className="dm-btn dm-btn-primary dm-press" aria-disabled={busy} onClick={() => void remove()}>
              {labels.confirm}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="dm-docs-actions">
            <Link href={`/documents/${row.id}`} className="dm-btn dm-btn-primary dm-press">{labels.open}</Link>
            <Link href={`/documents/${row.id}?print=1`} className="dm-btn dm-btn-secondary dm-press">
              <FilePdfIcon className="dm-i" weight="bold" aria-hidden />
              {labels.pdf}
            </Link>
            <button type="button" className="dm-btn dm-btn-secondary dm-press"
              onClick={() => void send()}>
              <ShareNetworkIcon className="dm-i" weight="bold" aria-hidden />
              {labels.send}
            </button>
          </div>
          <button type="button" className="dm-btn dm-btn-quiet dm-press dm-self-start" onClick={() => setAsking(true)}>
            <TrashIcon className="dm-i" weight="bold" aria-hidden />
            {labels.remove}
          </button>
        </>
      )}
    </article>
  );
}

// The worker's documents, newest first. The list animates a new row in and closes the gap a removal leaves; under
// reduced motion neither moves (AnimatedList and the layout's MotionConfig see to that).
export function DocumentsList({ rows, labels }: { rows: DocRow[]; labels: DocListLabels }): ReactElement {
  const router = useRouter();
  // A removed row leaves at once, and the server's list catches up with the refresh.
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const shown = rows.filter((row) => !gone.has(row.id));
  const removed = (id: string) => {
    setGone((was) => new Set(was).add(id));
    router.refresh();
  };
  // AnimatedList takes its children oldest first and puts the last on top.
  return (
    <AnimatedList className="items-stretch gap-3">
      {shown.toReversed().map((row) => <Row key={row.id} row={row} labels={labels} onRemoved={removed} />)}
    </AnimatedList>
  );
}
