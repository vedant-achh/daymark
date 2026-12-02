"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import type { Answer } from "@/lib/engine/answer";
import { languageOf } from "@/lib/engine/languages";
import type { Employer, Lang } from "@/lib/engine/types";
import type { Problem } from "@/lib/engine/validate";
import { problemLine, t } from "@/lib/i18n";
import type * as record from "@/lib/record/record";
import type { Card } from "@/lib/record/record";
import { hasRemoteVoice, speak } from "@/lib/speak";
import { useRefresh, useSheet } from "@/lib/use-sheet";
import { ReadbackCard } from "./readback-card";

// What a card route answers: the record function's reply without `ok`, which the status carries, so each field is
// optional. A route also answers a malformed request with `bad_request`.
type Fields<R> = { [K in R extends unknown ? Exclude<keyof R, "ok"> : never]?: R extends unknown ? K extends keyof R ? R[K] : never : never };
type Reply<F extends (...args: never[]) => Promise<unknown>> =
  { status: number; data: Fields<Awaited<ReturnType<F>> | { ok: false; reason: "bad_request" }> } | null;

// A POST to a card route, `/api/cards` and the paths under it. Null when the network failed, the call was aborted or it
// got no answer in 20 seconds, so a request that hangs never holds up the ones after it.
// A body that isn't JSON, such as a server's error page, comes back empty with its status.
async function post<F extends (...args: never[]) => Promise<unknown>>(path: string, body: string | object,
  signal?: AbortSignal): Promise<Reply<F>> {
  const timeout = AbortSignal.timeout(20_000);
  try {
    const response = await fetch(`/api/cards${path}`, { method: "POST", headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body), signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    const data: unknown = await response.json().catch(() => ({}));
    return { status: response.status, data: typeof data === "object" && data !== null ? data : {} };
  } catch {
    return null;
  }
}

// The status line while the tick's or the cross's answer is on the way.
const PENDING_LINE = { save: "saving", cross: "crossing" } as const;

// A save, a cross or an Undo the server answered as done goes to the window as a `daymark:card` event, so the tick
// and an open conversation see the same card states.
async function told<R extends { status: number } | null>(id: string, status: "saved" | "crossed" | "undone",
  reply: Promise<R>): Promise<R> {
  const answer = await reply;
  if (answer?.status === 200) window.dispatchEvent(new CustomEvent("daymark:card", { detail: { id, status } }));
  return answer;
}

// One function for each card route, with the answer the route gives. Nothing else knows the transport.
export const cards = {
  preview: (body: string, signal: AbortSignal) => post<typeof record.preview>("?preview=1", body, signal),
  make: (body: string | object) => post<typeof record.make>("", body),
  confirm: (cardId: string, hash: string, answer?: Answer) =>
    told(cardId, "saved", post<typeof record.confirm>("/confirm", { cardId, hash, answer })),
  reopen: (cardId: string) => post<typeof record.reopen>("/reopen", { cardId }),
  cross: (cardId: string) => told(cardId, "crossed", post<typeof record.cross>("/cross", { cardId })),
  undo: (cardId: string) => told(cardId, "undone", post<typeof record.undo>("/undo", { cardId })),
};

// How a card's sheet closed: saved by the tick, crossed, sent back to its form by बदलें, or closed without an answer.
export type Closed = "saved" | "crossed" | "changed" | "dismissed";

// Voices load after the page does, so the list is read again whenever it changes.
const subscribeVoices = (onChange: () => void) => {
  if (!("speechSynthesis" in window)) return () => {};
  speechSynthesis.addEventListener("voiceschanged", onChange);
  return () => speechSynthesis.removeEventListener("voiceschanged", onChange);
};
const hasVoice = (bcp47: string) => {
  const language = bcp47.slice(0, 2);
  return hasRemoteVoice(bcp47) || ("speechSynthesis" in window && speechSynthesis.getVoices().some((voice) => voice.lang.toLowerCase().startsWith(language)));
};

// A card on its own sheet: its words, read aloud where the browser has a voice for them, the tick that saves it, the
// cross, and बदलें. A save offers Undo for 8 seconds, and Undo brings the card back waiting for its tick. The flow stays
// mounted with its sheet closed after a save, so its caller keys it by card and keeps it until the next card.
export function CardFlow({ card, lang, employers, onClosed }: {
  card: Card; lang: Lang; employers: Pick<Employer, "id" | "name">[]; onClosed: (how: Closed, card: Card) => void;
}) {
  const sheet = useSheet(`card-${useId().replace(/\W/g, "")}`);
  const refresh = useRefresh();
  // The card on screen. A stale card comes back rewritten, and Undo brings back a new one.
  const [shown, setShown] = useState(card);
  // The button whose answer the card waits for. Nothing shows as done before the server says so.
  const [pending, setPending] = useState<"save" | "cross" | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [speechFailed, setSpeechFailed] = useState(false);
  // Set at once on a tap, so a second tap in the same frame is ignored.
  const busy = useRef(false);
  const undoing = useRef(false);
  const closedBy = useRef<Closed | null>(null);
  const toastId = useRef<string | null>(null);
  // The card is spoken in the language it is written in, whatever language the screens are in.
  const voiceLang = languageOf(shown.lang)?.speech ?? "en-IN";
  const voice = useSyncExternalStore(subscribeVoices, () => hasVoice(voiceLang), () => false);

  // The card opens as it arrives, and closes with its toast when the flow goes.
  const arrive = useEffectEvent(() => {
    const opener = document.activeElement;
    sheet.show(opener instanceof HTMLElement && opener !== document.body ? opener : null);
  });
  const leave = useEffectEvent(() => {
    sheet.onOpenChange(false);
    if (toastId.current !== null) toast.close(toastId.current);
  });
  useEffect(() => {
    arrive();
    return () => leave();
  }, []);

  // The card is read out as it opens, and again when its words change, unless the reader turned read-backs off in
  // Settings (the layout puts that on <html>). Hear again below is a tap, so it always speaks.
  useEffect(() => {
    if (!sheet.open || !voice || document.documentElement.dataset.aloud === "0") return;
    speak(shown.say, voiceLang, () => setSpeechFailed(true));
    return () => speechSynthesis.cancel();
  }, [sheet.open, voice, shown.say, voiceLang]);

  const close = (how: Exclude<Closed, "dismissed">) => {
    closedBy.current = how;
    sheet.onOpenChange(false);
    onClosed(how, shown);
  };

  // A toast with one button. The button shows it's working until its answer comes, and then the toast goes. It is
  // announced politely, since Base UI hides a high-priority toast from screen readers until focus moves into the toasts,
  // which would leave the button out of reach.
  const toastWith = (title: string, type: string, timeout: number, action: { label: string; run: () => Promise<void> }) => {
    const id = toast.add({ title, type, timeout,
      actionProps: { children: action.label, onClick: () => {
        toast.update(id, { timeout: 0, actionProps: { children: action.label, "aria-disabled": true, "aria-busy": true } });
        void action.run().finally(() => toast.close(id));
      } } });
    toastId.current = id;
  };

  const undo = async (saved: Card) => {
    if (undoing.current) return;
    undoing.current = true;
    const response = await cards.undo(saved.id);
    undoing.current = false;
    // The toast whose Undo was tapped goes as its answer comes, before any card opens.
    if (toastId.current !== null) toast.close(toastId.current);
    // A 409 is the server's answer, such as Undo's time having run out or the day having been saved again, and asking
    // again can't change it. With no button to wait for, the toast goes after the usual time, and Home renders the
    // record as the server holds it.
    if (response?.status === 409) {
      const title = t(lang, response.data.reason === "day_taken" ? "undoDayTaken" : "undoClosed");
      toastId.current = toast.add({ title, type: "error", priority: "high" });
      refresh();
      return;
    }
    if (response?.status !== 200) {
      toastWith(t(lang, "notUndone"), "error", 0, { label: t(lang, "undo"), run: () => undo(saved) });
      return;
    }
    toastId.current = toast.add({ title: t(lang, "undone"), type: "undone" });
    refresh();
    // The same input makes the card again against the record as it now stands. Input the record now refuses makes
    // none, and the sheet stays closed.
    const again = response.data.card;
    if (!again) return;
    setShown(again);
    busy.current = false;
    closedBy.current = null;
    sheet.show(null);
  };

  // The first problem the record named, in the worker's words, or the line a card no longer waiting gets.
  const answered = (problems: Problem[] | undefined) => {
    refresh();
    return problems?.[0] ? problemLine(lang, problems[0].code) : t(lang, "cardAnswered");
  };

  const save = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending("save");
    setFailed(null);
    const response = await cards.confirm(shown.id, shown.hash);
    if (response?.status === 200) {
      setPending(null);
      close("saved");
      refresh();
      const saved = shown;
      toastWith(t(lang, "saved"), "saved", 8000, { label: t(lang, "undo"), run: () => undo(saved) });
      return;
    }
    // The record moved on since the card was made, so the card is made again from the same input, to be checked again.
    // A card whose words changed says so. Input the record now refuses gets its problem, and the server has crossed it.
    if (response?.status === 409 && response.data.reason === "stale") {
      const again = await cards.reopen(shown.id);
      if (again?.status === 200 && again.data.card) {
        if (again.data.card.hash !== shown.hash) setFailed(t(lang, "cardRemade"));
        setShown(again.data.card);
      } else if (again?.status === 422 || again?.status === 409) setFailed(answered(again.data.problems));
      else setFailed(t(lang, "notSaved"));
    } else if (response?.status === 409) {
      // Asking again can't change these: input the record refuses, or a card already crossed, undone or gone.
      setFailed(answered(response.data.problems));
    } else {
      // A 503 is the demo being full (copies_full), which waiting fixes and asking again right away doesn't.
      setFailed(t(lang, response?.status === 503 ? "offDemoFull" : "notSaved"));
    }
    busy.current = false;
    setPending(null);
  };

  // The card leaves the screen only once the server has crossed it, so a card it saved never looks discarded.
  const cross = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending("cross");
    setFailed(null);
    const response = await cards.cross(shown.id);
    busy.current = false;
    setPending(null);
    if (response?.status === 200) close("crossed");
    else if (response?.status === 409) setFailed(answered(undefined));
    else setFailed(t(lang, response?.status === 503 ? "offDemoFull" : "notSent"));
  };

  const change = () => {
    if (busy.current) return;
    close("changed");
  };

  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}
      onOpenChangeComplete={(open) => {
        // A card closed with no answer, or sent back by बदलें, still waits, so Home renders again to list it. A crossed
        // card doesn't, so Home renders again to drop it from the banner.
        if (open || closedBy.current === "saved") return;
        refresh();
        if (closedBy.current === null) onClosed("dismissed", shown);
      }}>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <div className="dm-sheet-body">
          <span className="dm-grab" aria-hidden="true" />
          <ReadbackCard card={shown} lang={lang} employers={employers} Title={DrawerTitle}>
            {voice && (
              <button type="button" className="dm-btn dm-btn-quiet dm-press dm-self-start" onClick={() => {
                setSpeechFailed(false);
                speak(shown.say, voiceLang, () => setSpeechFailed(true));
              }}>
                <SpeakerHighIcon className="dm-i" weight="bold" aria-hidden />
                {t(lang, "hearAgain")}
              </button>
            )}
            {speechFailed && <p className="dm-note" role="status">{t(lang, "voiceFailed")}</p>}
            <hr className="dm-hr" />
            <div className="dm-confirm">
              <button type="button" className="dm-disc dm-disc-no dm-press" aria-label={t(lang, "no")}
                aria-disabled={pending !== null} aria-busy={pending === "cross"} onClick={() => void cross()}>
                <XIcon className="dm-i" weight="bold" aria-hidden />
              </button>
              <button type="button" className="dm-disc dm-disc-yes dm-press" aria-label={t(lang, "yes")}
                aria-disabled={pending !== null} aria-busy={pending === "save"} onClick={() => void save()}>
                <CheckIcon className="dm-i" weight="bold" aria-hidden />
              </button>
            </div>
            {failed === null ? (
              <p className="dm-note dm-center" role="status">{t(lang, pending === null ? "tapToSave" : PENDING_LINE[pending])}</p>
            ) : (
              <p className="dm-problem dm-center" role="alert">{failed}</p>
            )}
          </ReadbackCard>
          <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press" aria-disabled={pending !== null} onClick={change}>
            {t(lang, "change")}
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
