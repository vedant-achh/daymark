import { TTS_LANGS } from "./agent/config.ts";

// How long the voice from /api/speak has to start and arrive before the phone's voice takes over.
const REMOTE_WAIT_MS = 4_000;

// Bumped whenever speech stops or a new one starts, so a late answer from an older call can tell it has been replaced.
let run = 0;
let request: AbortController | null = null;
let playing: { audio: HTMLAudioElement; url: string; tick?: ReturnType<typeof setInterval> } | null = null;
// No voice from the server until then: no key (503), a spent daily cap (429), or a failure a moment ago.
let offUntil = 0;
let nativeCancel: (() => void) | undefined;

const baseOf = (bcp47: string) => (bcp47.split("-", 1)[0] ?? "").toLowerCase();

// Whether the server's voice is worth trying for this language. Pages use it next to the phone's own voice list.
export const hasRemoteVoice = (bcp47: string): boolean => TTS_LANGS.has(baseOf(bcp47)) && Date.now() >= offUntil;

function release() {
  if (!playing) return;
  clearInterval(playing.tick);
  playing.audio.onended = playing.audio.onerror = null;
  playing.audio.pause();
  URL.revokeObjectURL(playing.url);
  playing = null;
}

function stopAudio() {
  run += 1;
  request?.abort();
  request = null;
  release();
}

// Pages stop speech with speechSynthesis.cancel(), so that call stops the server's voice too. A stop isn't a failure or an
// end, so neither callback runs, as with the phone's voice.
function install() {
  if (nativeCancel || typeof speechSynthesis === "undefined") return;
  nativeCancel = speechSynthesis.cancel.bind(speechSynthesis);
  speechSynthesis.cancel = () => {
    stopAudio();
    nativeCancel?.();
  };
}

function phoneVoice(text: string, bcp47: string, onFail: () => void, onEnd?: () => void, onBoundary?: (charIndex: number) => void) {
  if (typeof speechSynthesis === "undefined") return onFail();
  nativeCancel?.();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = bcp47;
  // A cancel, from new words or the sheet closing, isn't a failure.
  utterance.onerror = (event) => {
    if (event.error !== "canceled" && event.error !== "interrupted") onFail();
  };
  if (onEnd) utterance.onend = onEnd;
  if (onBoundary) utterance.onboundary = (event) => { if (event.name !== "sentence") onBoundary(event.charIndex); };
  speechSynthesis.speak(utterance);
}

// Reads text aloud, cancelling anything it was saying: in the agent's voice from /api/speak where the language has one,
// and in the phone's own voice otherwise, or when the server has no key, is offline, answers an error or takes over 4 seconds.
// It never goes quiet by choice. onFail runs when no voice could say it, and onEnd when the words have been said.
// onBoundary gets the character index of each word as it starts; the phone's voice fires it itself, and the server's voice
// is paced by how far through the clip it is. `local` keeps the words on the phone (a restore code is never sent anywhere).
// ponytail: the whole clip downloads before it plays. A card's words are a sentence or two; stream it if clips get long.
export function speak(text: string, bcp47: string, onFail: () => void, onEnd?: () => void, onBoundary?: (charIndex: number) => void,
  local = false): void {
  install();
  stopAudio();
  nativeCancel?.();
  const phone = () => phoneVoice(text, bcp47, onFail, onEnd, onBoundary);
  if (local || !hasRemoteVoice(bcp47) || !navigator.onLine) return phone();

  const id = run;
  const ctl = new AbortController();
  request = ctl;
  const timer = setTimeout(() => ctl.abort(), REMOTE_WAIT_MS);
  void (async () => {
    try {
      const response = await fetch("/api/speak", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, lang: baseOf(bcp47) }), signal: ctl.signal });
      if (!response.ok) {
        offUntil = Date.now() + (response.status === 503 || response.status === 429 ? 600_000 : 30_000);
        throw new Error("speak");
      }
      const blob = await response.blob();
      clearTimeout(timer);
      if (id !== run) return;
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      playing = { audio, url };
      audio.onended = () => {
        release();
        onEnd?.();
      };
      audio.onerror = () => {
        release();
        phone();
      };
      if (onBoundary) {
        let last = -1;
        playing.tick = setInterval(() => {
          if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
          let at = Math.min(text.length - 1, Math.floor((audio.currentTime / audio.duration) * text.length));
          while (at > 0 && !/\s/.test(text.charAt(at - 1))) at -= 1;
          if (at !== last) {
            last = at;
            onBoundary(at);
          }
        }, 100);
      }
      await audio.play();
    } catch {
      clearTimeout(timer);
      // Stopped or replaced meanwhile: nothing to say any more.
      if (id !== run) return;
      if (ctl.signal.aborted) offUntil = Math.max(offUntil, Date.now() + 30_000);
      release();
      phone();
    }
  })();
}
