import type { AgentCard } from "@/lib/agent/turns";
import { speak } from "@/lib/speak";

// What the player needs from the conversation: the mic, and what to do when the card has been read.
type Deps = { bcp47: string; isMuted(): boolean; setMuted(muted: boolean): void; onEnd(): void };

let cancel: (() => void) | null = null;

// A newer read-back or the conversation ending stops the one playing. It doesn't call its onEnd, so the card stays shut.
export function stopReadback(): void {
  cancel?.();
}

// Reads a card's `say` aloud while the agent's mic is muted: first in the agent's voice from /api/agent/readback, then
// in the phone's own voice if the route or the audio fails. When it ends, or both voices fail, the mic is back as the
// worker had it and onEnd runs, so the card opens at once with its caption showing whole.
// ponytail: the whole clip downloads before it plays. A card's say is a sentence or two; stream it if clips get long.
export function playReadback(card: AgentCard, d: Deps): void {
  stopReadback();
  const wasMuted = d.isMuted();
  const mute = (on: boolean) => {
    try {
      d.setMuted(on);
    } catch {
      // The mic isn't ready, and it stays as it was.
    }
  };
  mute(true);
  const request = new AbortController();
  let audio: HTMLAudioElement | null = null;
  let url: string | null = null;
  let over = false;
  const close = () => {
    over = true;
    cancel = null;
    audio?.pause();
    if (url) URL.revokeObjectURL(url);
    if (!wasMuted) mute(false);
  };
  const finish = () => {
    if (over) return;
    close();
    d.onEnd();
  };
  cancel = () => {
    if (over) return;
    request.abort();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    close();
  };
  const phone = () => {
    if (over) return;
    audio?.pause();
    if ("speechSynthesis" in window) speak(card.say, d.bcp47, finish, finish);
    else finish();
  };

  void (async () => {
    try {
      const response = await fetch("/api/agent/readback", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ cardId: card.id }), signal: request.signal });
      if (!response.ok) return phone();
      const blob = await response.blob();
      if (over) return;
      url = URL.createObjectURL(blob);
      audio = new Audio(url);
      audio.onended = finish;
      audio.onerror = phone;
      await audio.play();
    } catch {
      phone();
    }
  })();
}
