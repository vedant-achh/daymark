import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { MicrophoneSlashIcon } from "@phosphor-icons/react/dist/ssr/MicrophoneSlash";
import { type ReactElement, useState } from "react";
import type { LangCode } from "@/lib/engine/languages";
import { t } from "@/lib/i18n";

// Why the mic, before the phone asks. Allowing asks at once and lets the mic go again, so nothing records here. A refusal
// (or a phone with no mic) says the taps will do, and the one button goes on without voice.
export function Mic({ lang, onNext }: { lang: LangCode; onNext: (granted: boolean) => void }): ReactElement {
  const [refused, setRefused] = useState(false);
  const [asking, setAsking] = useState(false);

  const allow = async () => {
    if (asking) return;
    setAsking(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      for (const track of stream.getTracks()) track.stop();
    } catch {
      setRefused(true);
      setAsking(false);
      return;
    }
    onNext(true);
  };

  return (
    <div className="dm-stack">
      <h1 className="title text-pretty">{t(lang, "startMicTitle")}</h1>
      {refused ? (
        <p className="dm-note" role="status">
          <MicrophoneSlashIcon className="dm-i" weight="fill" aria-hidden />
          <span>{t(lang, "startMicOff")}</span>
        </p>
      ) : (
        <p className="dm-note">
          <MicrophoneIcon className="dm-i" weight="fill" aria-hidden />
          <span>{t(lang, "startMicBody")}</span>
        </p>
      )}
      {refused ? (
        <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" onClick={() => onNext(false)}>
          {t(lang, "next")}
        </button>
      ) : (
        <>
          <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={asking}
            onClick={() => void allow()}>
            {t(lang, "startMicAllow")}
          </button>
          <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press" onClick={() => onNext(false)}>
            {t(lang, "startMicSkip")}
          </button>
        </>
      )}
    </div>
  );
}
