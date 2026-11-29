import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { type ReactElement, type RefObject, useState } from "react";
import type { LangCode } from "@/lib/engine/languages";
import { t } from "@/lib/i18n";

// Chrome's install event, which TypeScript's DOM types leave out (MDN: Window beforeinstallprompt event).
export type InstallPrompt = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };

// What can be offered: Chrome's own prompt, Safari's steps (it has no event), or nothing when the app is already installed
// or the browser has neither.
export type InstallWay = "prompt" | "safari" | "none";

export function installWay(held: InstallPrompt | null): InstallWay {
  if (window.matchMedia("(display-mode: standalone)").matches) return "none";
  if (held) return "prompt";
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ? "safari" : "none";
}

// The install offer, only ever after the first entry. "बाद में" goes Home, and so does a finished prompt.
export function Install({ lang, way, held, onDone }: { lang: LangCode; way: InstallWay; held: RefObject<InstallPrompt | null>; onDone: () => void }): ReactElement {
  const [asking, setAsking] = useState(false);

  const install = async () => {
    const prompt = held.current;
    if (!prompt || asking) return;
    setAsking(true);
    try {
      await prompt.prompt(); // the event is single use, so it is gone once the prompt has been shown
    } finally {
      onDone();
    }
  };

  return (
    <div className="dm-stack">
      <p className="dm-note dm-fold" role="status">
        <CheckIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, "saved")}
      </p>
      <h1 className="title text-pretty">{t(lang, "startInstallTitle")}</h1>
      <p className="body text-pretty">{t(lang, "startInstallBody")}</p>
      {way === "safari" && (
        <ol className="dm-agent-steps">
          <li>{t(lang, "startInstallIos1")}</li>
          <li>{t(lang, "startInstallIos2")}</li>
        </ol>
      )}
      {way === "prompt" && (
        <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={asking}
          onClick={() => void install()}>
          {t(lang, "startInstallGo")}
        </button>
      )}
      <button type="button" className={`dm-btn dm-btn-block dm-press ${way === "prompt" ? "dm-btn-quiet" : "dm-btn-primary dm-btn-lg"}`} onClick={onDone}>
        {t(lang, "startInstallLater")}
      </button>
    </div>
  );
}
