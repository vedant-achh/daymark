"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import type { Lang } from "@/lib/engine/types";
import type { Problem } from "@/lib/engine/validate";
import { LOCALE, problemLine, screenLang, t } from "@/lib/i18n";
import type { Card } from "@/lib/record/record";
import { useRefresh, useSheet } from "@/lib/use-sheet";
import { ReadbackCard } from "./readback-card";

// A POST to a card route, `/api/cards` and the paths under it. Null when the network failed or the call was aborted.
export async function postCard<T>(path: string, body: string | object, signal?: AbortSignal): Promise<{ status: number; data: T } | null> {
  try {
    const response = await fetch(`/api/cards${path}`, { method: "POST", headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body), signal });
    return { status: response.status, data: await response.json() };
  } catch {
    return null;
  }
}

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
  return "speechSynthesis" in window && speechSynthesis.getVoices().some((voice) => voice.lang.toLowerCase().startsWith(language));
};
function speak(text: string, bcp47: string) {
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = bcp47;
  speechSynthesis.speak(utterance);
}

// A card on its own sheet: its words, read aloud where the browser has a voice for them, the tick that saves it, the
// cross, and बदलें. A save offers Undo for 8 seconds, and Undo brings the card back waiting for its tick. The flow stays
// mounted with its sheet closed after a save, so its caller keys it by card and keeps it until the next card.
export function CardFlow({ card, lang, onClosed }: { card: Card; lang: Lang; onClosed: (how: Closed, card: Card) => void }) {
  const sheet = useSheet(`card-${useId().replace(/\W/g, "")}`);
  const refresh = useRefresh();
  // The card on screen. A stale card comes back rewritten, and Undo brings back a new one.
  const [shown, setShown] = useState(card);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  // Set at once on a tap, so a second tap in the same frame is ignored.
  const busy = useRef(false);
  const closedBy = useRef<Closed | null>(null);
  const toastId = useRef<string | null>(null);
  // Phase 1 reads every card in Hindi or English, Tamil included, so it is spoken in the language it's written in.
  const voiceLang = LOCALE[screenLang(lang)];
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

  // The card is read out as it opens, and again when its words change.
  useEffect(() => {
    if (!sheet.open || !voice) return;
    speak(shown.say, voiceLang);
    return () => speechSynthesis.cancel();
  }, [sheet.open, voice, shown.say, voiceLang]);

  const close = (how: Exclude<Closed, "dismissed">) => {
    closedBy.current = how;
    sheet.onOpenChange(false);
    onClosed(how, shown);
  };

  // A toast with one button, which closes the toast as it runs.
  const toastWith = (title: string, type: string, timeout: number, action: { label: string; run: () => void }) => {
    const id = toast.add({ title, type, timeout, priority: type === "error" ? "high" : "low",
      actionProps: { children: action.label, onClick: () => { toast.close(id); action.run(); } } });
    toastId.current = id;
  };

  const undo = async (saved: Card) => {
    const response = await postCard<{ card?: Card }>("/undo", { cardId: saved.id });
    // A 409 is the server's answer, such as Undo's time having run out, and asking again can't change it. With no
    // button to wait for, the toast goes after the usual time.
    if (response?.status === 409) {
      toastId.current = toast.add({ title: t(lang, "undoClosed"), type: "error", priority: "high" });
      return;
    }
    if (response?.status !== 200) {
      toastWith(t(lang, "notUndone"), "error", 0, { label: t(lang, "undo"), run: () => void undo(saved) });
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

  const save = async () => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setFailed(null);
    const response = await postCard<{ reason?: string }>("/confirm", { cardId: shown.id, hash: shown.hash });
    if (response?.status === 200) {
      setSaving(false);
      close("saved");
      refresh();
      const saved = shown;
      toastWith(t(lang, "saved"), "saved", 8000, { label: t(lang, "undo"), run: () => void undo(saved) });
      return;
    }
    // The record moved on since the card was made, so the card is made again from the same input, to be checked again.
    if (response?.status === 409 && response.data.reason === "stale") {
      const again = await postCard<{ card?: Card; problems?: Problem[] }>("/reopen", { cardId: shown.id });
      const [problem] = again?.status === 422 ? again.data.problems ?? [] : [];
      if (again?.status === 200 && again.data.card) setShown(again.data.card);
      else setFailed(problem ? problemLine(lang, problem.code) : t(lang, "notSaved"));
    } else {
      setFailed(t(lang, "notSaved"));
    }
    busy.current = false;
    setSaving(false);
  };

  const cross = () => {
    if (busy.current) return;
    // Home renders again once the card is crossed, so a banner that listed it lets it go.
    void postCard("/cross", { cardId: shown.id }).then(refresh);
    close("crossed");
  };

  const change = () => {
    if (busy.current) return;
    close("changed");
  };

  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}
      onOpenChangeComplete={(open) => {
        // A card closed with no answer, or sent back by बदलें, still waits, so Home renders again to list it.
        if (open || closedBy.current === "saved" || closedBy.current === "crossed") return;
        refresh();
        if (closedBy.current === null) onClosed("dismissed", shown);
      }}>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <div className="dm-sheet-body">
          <span className="dm-grab" aria-hidden="true" />
          <ReadbackCard card={shown} lang={lang} Title={DrawerTitle}>
            {voice && (
              <button type="button" className="dm-btn dm-btn-quiet dm-press dm-self-start" onClick={() => speak(shown.say, voiceLang)}>
                <SpeakerHighIcon className="dm-i" weight="bold" aria-hidden />
                {t(lang, "hearAgain")}
              </button>
            )}
            <hr className="dm-hr" />
            <div className="dm-confirm">
              <button type="button" className="dm-disc dm-disc-no dm-press" aria-label={t(lang, "no")}
                aria-disabled={saving} onClick={cross}>
                <XIcon className="dm-i" weight="bold" aria-hidden />
              </button>
              <button type="button" className="dm-disc dm-disc-yes dm-press" aria-label={t(lang, "yes")}
                aria-disabled={saving} onClick={() => void save()}>
                <CheckIcon className="dm-i" weight="bold" aria-hidden />
              </button>
            </div>
            {failed === null ? (
              <p className="dm-note dm-center" role="status">{t(lang, saving ? "saving" : "tapToSave")}</p>
            ) : (
              <p className="dm-problem dm-center" role="alert">{failed}</p>
            )}
          </ReadbackCard>
          <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press" aria-disabled={saving} onClick={change}>
            {t(lang, "change")}
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
