"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/ssr/PencilSimple";
import { TrashIcon } from "@phosphor-icons/react/dist/ssr/Trash";
import Link from "next/link";
import { createContext, type ReactNode, use, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import type { Employer, Entry, Worker } from "@/lib/engine/types";
import { problemLine, t } from "@/lib/i18n";
import type { Card } from "@/lib/record/record";
import { useRefresh, useSheet } from "@/lib/use-sheet";
import { CardFlow, type Closed, cards } from "./card-flow";
import { HandEntrySheet } from "./hand-entry-sheet";

// One entry as its sheet shows it, worked out on the server: the words, when it was saved, its receipt code, where it
// came from, how late it was saved, each version oldest first, and for an entry in effect its seq and body for a fix.
export type EntryView = {
  seq: number; sentence: string; savedAt: string; receipt: string; source: Entry["source"];
  transcript: string | null; conversationId: string | null; lateByDays: number;
  label: string | null; // हटाया and its reason, once removed
  history: { receipt: string; text: string; savedAt: string }[];
  fixOf: Pick<Entry, "seq" | "body"> | null;
};

const OpenEntry = createContext<((view: EntryView, opener: HTMLElement | null) => void) | null>(null);

// A Log row: a link to `/log?entry=<seq>`, which a tap turns into the sheet over the Log, so Back closes it first.
// Opened in a new tab, the link lands on the same sheet.
export function EntryLink({ view, href, className, children }: {
  view: EntryView; href: string; className: string; children: ReactNode;
}) {
  const open = use(OpenEntry);
  return (
    // Each row would otherwise fetch the whole Log again as it scrolls into view, for a tap that never navigates.
    <Link href={href} prefetch={false} className={className} onClick={(event) => {
      if (!open || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(view, event.currentTarget);
    }}>
      {children}
    </Link>
  );
}

const REASONS = ["reasonMistake", "reasonTwice"] as const;

// The Log's entry sheet, over the rows it wraps. सुधारें swaps it for hand entry filled with the entry, and हटाएँ
// offers the reasons a removal card is made from. The fix's form and the removal's card stay mounted after a save, so
// Undo still works, until the next one starts.
export function EntrySheet({ worker, employers, initial, children }: {
  worker: Pick<Worker, "lang" | "pack">; employers: Pick<Employer, "id" | "name">[]; initial: EntryView | null;
  children: ReactNode;
}) {
  const { lang } = worker;
  const sheet = useSheet("entry");
  const fixSheet = useSheet("fix");
  const refresh = useRefresh();
  const id = useId();
  // The entry on the sheet stays after the sheet closes, so a card Undo brings back can open its reasons again.
  const [view, setView] = useState<EntryView | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [removing, setRemoving] = useState(false);
  const [other, setOther] = useState<string | null>(null); // the worker's own reason, once और कुछ is picked
  const [fixing, setFixing] = useState<{ fixOf: Pick<Entry, "seq" | "body">; n: number } | null>(null);
  const [removal, setRemoval] = useState<{ card: Card; of: EntryView; n: number } | null>(null);
  // The card the next one replaces, once the worker went back to the reasons from it. The server crosses it.
  const [replacing, setReplacing] = useState<Card | null>(null);
  const [making, setMaking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const open = (next: EntryView, from: HTMLElement | null) => {
    setView(next);
    setRemoving(false);
    setOther(null);
    setProblem(null);
    setReplacing(null);
    opener.current = from;
    sheet.show(from);
  };

  // A Log loaded on `?entry=` opens that entry once and drops the param, so Back from the sheet lands on the plain Log
  // and a refresh doesn't open it again.
  const opened = useRef<number | null>(null);
  const openLoaded = useEffectEvent((loaded: EntryView) => {
    opened.current = loaded.seq;
    const url = new URL(window.location.href);
    url.searchParams.delete("entry");
    window.history.replaceState(null, "", url);
    open(loaded, null);
  });
  useEffect(() => {
    if (initial === null) {
      opened.current = null;
      return;
    }
    if (opened.current === initial.seq) return;
    // Next's router patches replaceState in its own effect, which runs after this one.
    const timer = setTimeout(() => openLoaded(initial), 0);
    return () => clearTimeout(timer);
  }, [initial]);

  const startFix = () => {
    if (!view?.fixOf) return;
    const { fixOf } = view;
    setFixing((was) => ({ fixOf, n: (was?.n ?? 0) + 1 }));
    sheet.onOpenChange(false);
    fixSheet.show(opener.current);
  };

  const makeRemoval = async (of: EntryView, reason: string) => {
    if (making) return;
    setMaking(true);
    setProblem(null);
    const items = [{ kind: "removal", of: of.seq, reason }];
    const response = await cards.make(replacing ? { items, replaces: replacing.id } : { items });
    setMaking(false);
    const card = response?.status === 200 ? response.data.card : undefined;
    if (card) {
      setReplacing(null);
      setRemoval((was) => ({ card, of, n: (was?.n ?? 0) + 1 }));
    } else if (response?.status === 409 && response.data.reason === "replaced_saved") {
      // The card this one replaced was saved meanwhile, so the entry is removed already.
      setReplacing(null);
      setProblem(t(lang, "cardAnswered"));
      refresh();
    } else if (response?.status === 422) {
      const [first] = response.data.problems ?? [];
      setProblem(first ? problemLine(lang, first.code) : t(lang, "notMade"));
    } else {
      setProblem(t(lang, "notMade"));
    }
  };

  const removalClosed = (how: Closed, closed: Card) => {
    if (how === "saved") {
      sheet.onOpenChange(false);
      return;
    }
    // Back from the card leads to the reasons under it, and closing them leaves the card waiting.
    if (how === "dismissed") {
      if (sheet.open) setReplacing(closed);
      return;
    }
    // बदलें goes back to the reasons, and opens them again when the card came alone, from Undo. A crossed card is
    // closed already, so it leaves nothing to replace.
    setReplacing(how === "changed" ? closed : null);
    if (how === "changed" && !sheet.open && removal) {
      setView(removal.of);
      setRemoving(true);
      sheet.show(null);
    }
  };

  return (
    <OpenEntry value={open}>
      {children}
      <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
        <DrawerContent finalFocus={sheet.finalFocus}>
          {view && (
            <div className="dm-sheet-body">
              <span className="dm-grab" aria-hidden="true" />
              <DrawerTitle className="readback">{view.sentence}</DrawerTitle>
              {view.label !== null && <p className="label dm-2">{view.label}</p>}
              <dl className="dm-fields">
                <div>
                  <dt className="label dm-2">{t(lang, "savedAt")}</dt>
                  <dd className="body">{view.savedAt}</dd>
                </div>
                <div>
                  <dt className="label dm-2">{t(lang, "receipt")}</dt>
                  <dd><code className="dm-code" translate="no">{view.receipt}</code></dd>
                </div>
                <div>
                  <dt className="label dm-2">{t(lang, "from")}</dt>
                  <dd className="body">{t(lang, `source_${view.source}`)}</dd>
                </div>
                <div>
                  <dt className="label dm-2">{t(lang, "delay")}</dt>
                  <dd className="body">{view.lateByDays === 0 ? t(lang, "noDelay") : t(lang, "delayDays", { count: view.lateByDays })}</dd>
                </div>
                {view.transcript !== null && (
                  <div>
                    <dt className="label dm-2">{t(lang, "heard")}</dt>
                    <dd className="body">“{view.transcript}”</dd>
                  </div>
                )}
                {view.conversationId !== null && (
                  <div>
                    <dt className="label dm-2">{t(lang, "conversation")}</dt>
                    <dd><code className="dm-code" translate="no">{view.conversationId}</code></dd>
                  </div>
                )}
              </dl>
              {view.history.length > 1 && (
                <section className="dm-stack" aria-labelledby={`${id}history`}>
                  <h3 id={`${id}history`} className="label dm-2">{t(lang, "history")}</h3>
                  <ol className="dm-stack">
                    {view.history.map((version) => (
                      <li key={version.receipt}>
                        <p className="body">{version.text}</p>
                        <p className="dm-tag dm-row-h flex-wrap">
                          <span>{version.savedAt}</span>
                          <code className="dm-code" translate="no">{version.receipt}</code>
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              {view.fixOf !== null && (removing ? (
                <fieldset className="dm-field">
                  <legend className="label">{t(lang, "whyRemove")}</legend>
                  <div className="dm-chips">
                    {REASONS.map((key) => (
                      <button key={key} type="button" className="dm-chip dm-chip-plain dm-press" disabled={making}
                        onClick={() => void makeRemoval(view, t(lang, key))}>
                        {t(lang, key)}
                      </button>
                    ))}
                    <button type="button" className="dm-chip dm-chip-plain dm-press" aria-pressed={other !== null}
                      onClick={() => setOther((was) => was ?? "")}>
                      {other !== null && <CheckIcon className="dm-chip-tick" weight="bold" aria-hidden />}
                      {t(lang, "reasonOther")}
                    </button>
                  </div>
                  {other !== null && (
                    <form className="dm-stack" onSubmit={(event) => {
                      event.preventDefault();
                      void makeRemoval(view, other.trim());
                    }}>
                      <label className="dm-field">
                        <span className="label">{t(lang, "reason")}</span>
                        <input className="dm-input" autoComplete="off" maxLength={200} value={other}
                          onChange={(event) => setOther(event.target.value)} />
                      </label>
                      <button type="submit" className="dm-btn dm-btn-primary dm-btn-block dm-press"
                        disabled={making || other.trim() === ""}>
                        {t(lang, making ? "making" : "next")}
                      </button>
                    </form>
                  )}
                  {problem !== null && <p className="dm-problem" role="alert">{problem}</p>}
                </fieldset>
              ) : (
                <div className="dm-row-h flex-wrap">
                  <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={startFix}>
                    <PencilSimpleIcon className="dm-i" weight="bold" aria-hidden />
                    {t(lang, "fix")}
                  </button>
                  <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={() => setRemoving(true)}>
                    <TrashIcon className="dm-i" weight="bold" aria-hidden />
                    {t(lang, "remove")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </DrawerContent>
        {removal && <CardFlow key={removal.n} card={removal.card} lang={lang} onClosed={removalClosed} />}
      </Drawer>
      {fixing && (
        <HandEntrySheet key={fixing.n} worker={worker} employers={employers} preset={{ fixOf: fixing.fixOf }} sheet={fixSheet} />
      )}
    </OpenEntry>
  );
}
