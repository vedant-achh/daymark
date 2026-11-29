import type { AgentCard } from "@/lib/agent/turns";
import { speak } from "@/lib/speak";

// What the player needs from the conversation: the mic, and what to do when the card has been read.
// `duck` silences the agent's own voice while the card is read: it often says the card in its words as well (live check: its
// speech began about a second into the read-back), and the two voices over each other can't be followed.
type Deps = { bcp47: string; isMuted(): boolean; setMuted(muted: boolean): void; duck(on: boolean): void; onEnd(): void };

// The read-back playing now: whether the worker had the mic muted before the first read-back of a run began, and how to
// stop it. A read-back that replaces another inherits wasMuted, since the mic value the page sees is our own mute.
let active: { wasMuted: boolean; cancel: (unmute: boolean) => void } | null = null;

// The conversation ending stops the read-back playing. It doesn't call its onEnd, so the card stays shut.
export function stopReadback(): void {
  active?.cancel(true);
}

const AUDIO_WAIT_MS = 20_000;
// The phone's voice sometimes fires neither end nor error, so it gets the time its words need, and no more.
const speechWait = (text: string) => 8_000 + 80 * text.length;
const hasVoice = (bcp47: string) => "speechSynthesis" in window
  && speechSynthesis.getVoices().some((voice) => voice.lang.toLowerCase().startsWith(bcp47.slice(0, 2).toLowerCase()));

// Reads a card's `say` aloud while the agent's mic is muted: first in the agent's voice from /api/agent/readback, then
// in the phone's own voice if the route or the audio fails. When it ends, or both voices fail or go quiet, the mic is
// back as the worker had it and onEnd runs, so the card opens at once with its caption showing whole.
// ponytail: the whole clip downloads before it plays. A card's say is a sentence or two; stream it if clips get long.
export function playReadback(card: AgentCard, d: Deps): void {
  const wasMuted = active?.wasMuted ?? d.isMuted();
  active?.cancel(false);
  const mute = (on: boolean) => {
    try {
      d.setMuted(on);
    } catch {
      // The mic isn't ready, and it stays as it was.
    }
  };
  mute(true);
  const duck = (on: boolean) => {
    try {
      d.duck(on);
    } catch {
      // No conversation to turn down.
    }
  };
  duck(true);
  const request = new AbortController();
  let audio: HTMLAudioElement | null = null;
  let url: string | null = null;
  let over = false;
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  const close = (unmute: boolean) => {
    over = true;
    clearTimeout(watchdog);
    if (active === me) active = null;
    audio?.pause();
    if (url) URL.revokeObjectURL(url);
    duck(false);
    if (unmute && !wasMuted) mute(false);
  };
  const finish = () => {
    if (over) return;
    close(true);
    d.onEnd();
  };
  const arm = (ms: number) => {
    clearTimeout(watchdog);
    watchdog = setTimeout(finish, ms);
  };
  const me = { wasMuted, cancel: (unmute: boolean) => {
    if (over) return;
    request.abort();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    close(unmute);
  } };
  active = me;
  arm(AUDIO_WAIT_MS);

  // A clip that fails to load and then fails to play reaches here twice; the phone's voice reads the card once.
  let fellBack = false;
  const phone = () => {
    if (over || fellBack) return;
    fellBack = true;
    audio?.pause();
    if (!hasVoice(d.bcp47)) return finish();
    arm(speechWait(card.say));
    speak(card.say, d.bcp47, finish, finish);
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
