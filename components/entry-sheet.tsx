"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/ssr/PencilSimple";
import { TrashIcon } from "@phosphor-icons/react/dist/ssr/Trash";
import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode, use, useEffect, useId, useRef, useState } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import type { Employer, Entry, Worker } from "@/lib/engine/types";
import { problemLine, t } from "@/lib/i18n";
import type { Card } from "@/lib/record/record";
import { useRefresh, useSheet } from "@/lib/use-sheet";
import { CardFlow, type Closed, cards } from "./card-flow";
import { EntryPhotos, type PhotoTarget } from "./entry-photos";
import { HandEntrySheet } from "./hand-entry-sheet";

// The open entry as its sheet shows it, worked out on the server for that one entry: the words, when it was saved, its
// receipt code, where it came from, how late it was saved, each version oldest first, and for an entry in effect its
// seq and body for a fix.
export type EntryView = {
  seq: number; sentence: string; savedAt: string; receipt: string; source: Entry["source"];
  transcript: string | null; conversationId: string | null; lateByDays: number;
  label: string | null; // हटाया and its reason, once removed
  history: { receipt: string; text: string; savedAt: string }[];
  fixOf: Pick<Entry, "seq" | "body"> | null;
  photo: PhotoTarget; // where its photos are kept on this phone
};

// A tap on a Log row: which entry it opens, and the row, for focus to come back to.
const Tapped = createContext<((seq: number, row: HTMLElement) => void) | null>(null);

// The row stays shaded, as a pressed row in a list does, while the server answers its tap.
function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden className="absolute inset-0 -z-10 bg-sunken" /> : null;
}

// A Log row: a link to its entry's address, `/log?entry=<seq>` beside the filters, where the server sends the entry's
// sheet. Opened in a new tab, it lands on the same sheet.
export function EntryLink({ seq, href, className, children }: {
  seq: number; href: string; className: string; children: ReactNode;
}) {
  const tapped = use(Tapped);
  return (
    // Each row would otherwise fetch the whole Log again as it scrolls into view.
    <Link href={href} prefetch={false} scroll={false} className={`${className} relative isolate`} onClick={(event) => {
      if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        tapped?.(seq, event.currentTarget);
      }
    }}>
      {children}
      <Pending />
    </Link>
  );
}

const REASONS = ["reasonMistake", "reasonTwice"] as const;

// The Navigation API, which TypeScript's DOM types don't declare yet.
type HistoryList = { currentEntry: { index: number } | null; entries: () => { url: string | null }[] };
const sameUrl = (a: string, b: string) => {
  const [x, y] = [new URL(a), new URL(b)];
  x.search = x.searchParams.toString();
  y.search = y.searchParams.toString();
  return x.href === y.href;
};

// The Log's entry sheet, over the rows it wraps. The address holds the open entry, so Back closes the sheet first and a
// reload opens it again, and the server sends that one entry's view as `open`. सुधारें swaps the sheet for hand entry
// filled with the entry, and हटाएँ offers the reasons a removal card is made from. The fix's form and the removal's card
// stay mounted after a save, so Undo still works, until the next one starts.
export function EntrySheet({ worker, mark, employers, open, children }: {
  worker: Pick<Worker, "lang" | "pack">; mark: string; employers: Pick<Employer, "id" | "name">[]; open: EntryView | null;
  children: ReactNode;
}) {
  const { lang } = worker;
  const router = useRouter();
  const fixSheet = useSheet("fix");
  const refresh = useRefresh();
  const id = useId();
  // The entry on the sheet stays after the address drops it, so the sheet closes still showing it.
  const [view, setView] = useState(open);
  if (open !== null && open !== view) setView(open);
  // An entry whose sheet the worker closed: hidden at once, while its address goes.
  const [closing, setClosing] = useState<number | null>(null);
  if (open === null && closing !== null) setClosing(null);
  const shown = open !== null && open.seq !== closing;
  const tapped = useRef<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  // What waits for the Log to render without the entry, such as hand entry taking the sheet's place.
  const afterLeave = useRef<(() => void) | null>(null);
  const [removing, setRemoving] = useState(false);
  const [other, setOther] = useState<string | null>(null); // the worker's own reason, once और कुछ is picked
  const [fixing, setFixing] = useState<{ fixOf: Pick<Entry, "seq" | "body">; n: number } | null>(null);
  const [removal, setRemoval] = useState<{ card: Card; of: number; n: number } | null>(null);
  // The card the next one replaces, once the worker went back to the reasons from it. The server crosses it.
  const [replacing, setReplacing] = useState<Card | null>(null);
  const [making, setMaking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const onTap = (seq: number, row: HTMLElement) => {
    tapped.current = seq;
    opener.current = row;
    afterLeave.current = null;
    setClosing(null);
    setRemoving(false);
    setOther(null);
    setProblem(null);
    setReplacing(null);
  };

  useEffect(() => {
    if (open !== null || afterLeave.current === null) return;
    const then = afterLeave.current;
    afterLeave.current = null;
    then();
  }, [open]);

  // Whether the history entry below this one is the Log without the entry, as after a tap on a row. The Navigation API
  // knows even after a reload; without it, a tap on this page is the only sign.
  const overLog = (plain: string) => {
    const navigation = (window as Window & { navigation?: HistoryList }).navigation;
    if (!navigation?.currentEntry) return open !== null && tapped.current === open.seq;
    const below = navigation.entries()[navigation.currentEntry.index - 1]?.url;
    return typeof below === "string" && sameUrl(below, plain);
  };

  // Drops the entry from the address: a step back to the Log it opened over, so history doesn't grow, or, on a page
  // loaded on the entry, a replace. `then` runs once the Log has rendered without it.
  const leave = (then?: () => void) => {
    afterLeave.current = then ?? null;
    const plain = new URL(window.location.href);
    plain.searchParams.delete("entry");
    if (overLog(plain.href)) window.history.back();
    else router.replace(`${plain.pathname}${plain.search}`, { scroll: false });
  };

  const startFix = () => {
    if (open === null || !view?.fixOf) return;
    const { fixOf } = view;
    setFixing((was) => ({ fixOf, n: (was?.n ?? 0) + 1 }));
    setClosing(open.seq);
    // Hand entry takes the sheet's place in history, so Back from it lands on the Log.
    leave(() => fixSheet.show(opener.current));
  };

  const makeRemoval = async (of: number, reason: string) => {
    if (making) return;
    setMaking(true);
    setProblem(null);
    const items = [{ kind: "removal", of, reason }];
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
      setProblem(t(lang, response?.status === 503 ? "offDemoFull" : "notMade"));
    }
  };

  // A card closing steps back in history itself, so anything this sheet does to the address waits for that to land.
  const afterCard = (then: () => void) => window.addEventListener("popstate", then, { once: true });

  const removalClosed = (how: Closed, closed: Card) => {
    if (how === "saved") {
      // The entry changed under the sheet, so the sheet goes too, and the Log renders again from the server.
      if (open === null) return;
      setClosing(open.seq);
      afterCard(() => {
        if (new URL(window.location.href).searchParams.has("entry")) leave(refresh);
      });
      return;
    }
    // Back from the card leads to the reasons under it, and closing them leaves the card waiting.
    if (how === "dismissed") {
      if (shown) setReplacing(closed);
      return;
    }
    // बदलें goes back to the reasons, and opens them again when the card came alone, from Undo. A crossed card is
    // closed already, so it leaves nothing to replace.
    setReplacing(how === "changed" ? closed : null);
    if (how === "changed" && !shown && removal) {
      const seq = removal.of;
      setRemoving(true);
      afterCard(() => {
        const url = new URL(window.location.href);
        url.searchParams.set("entry", String(seq));
        router.push(`${url.pathname}${url.search}`, { scroll: false });
      });
    }
  };

  return (
    <Tapped value={onTap}>
      {children}
      <Drawer open={shown} onOpenChange={(next) => {
        if (next || open === null) return;
        setClosing(open.seq);
        leave();
      }}>
        <DrawerContent finalFocus={() => (opener.current?.isConnected ? opener.current : true)}>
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
              {view.fixOf !== null && <EntryPhotos key={view.photo.root} lang={lang} mark={mark} target={view.photo} />}
              {view.fixOf !== null && (removing ? (
                <fieldset className="dm-field">
                  <legend className="label">{t(lang, "whyRemove")}</legend>
                  <div className="dm-chips">
                    {REASONS.map((key) => (
                      <button key={key} type="button" className="dm-chip dm-chip-plain dm-press" disabled={making}
                        onClick={() => void makeRemoval(view.seq, t(lang, key))}>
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
                      void makeRemoval(view.seq, other.trim());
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
        {removal && <CardFlow key={removal.n} card={removal.card} lang={lang} employers={employers} onClosed={removalClosed} />}
      </Drawer>
      {fixing && (
        <HandEntrySheet key={fixing.n} worker={worker} employers={employers} preset={{ fixOf: fixing.fixOf }} sheet={fixSheet} />
      )}
    </Tapped>
  );
}
