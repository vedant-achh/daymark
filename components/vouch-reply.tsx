"use client";

import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useId, useState } from "react";

export type VouchWords = {
  yes: string; no: string; yourName: string; phoneLabel: string; noId: string; send: string; sendNote: string; done: string;
  already: string; failed: string; needName: string; badPhone: string;
};

// The co-worker's two big buttons. A tap only picks; "जवाब भेजें" sends, because the first answer is the only one and can't
// be taken back. A name is needed, and the last four digits of a phone are optional. The strings arrive in the worker's
// language, so this reads no table of its own.
export function VouchReply({ token, words }: { token: string; words: VouchWords }): ReactElement {
  const router = useRouter();
  const nameId = useId();
  const phoneId = useId();
  const [pick, setPick] = useState<"yes" | "no" | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<{ text: string; good: boolean } | null>(null);
  const [closed, setClosed] = useState(false);

  const send = async (): Promise<void> => {
    if (pick === null || busy || closed) return;
    if (name.trim() === "") {
      setLine({ text: words.needName, good: false });
      return;
    }
    setBusy(true);
    setLine(null);
    const response = await fetch("/api/vouch/reply", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, verdict: pick, name, phone: phone.trim() === "" ? undefined : phone }),
    }).catch(() => null);
    const data: { reason?: string } = response ? await response.json().catch(() => ({})) : {};
    setBusy(false);
    if (response?.status === 200) {
      setClosed(true);
      setLine({ text: words.done, good: true });
      router.refresh();
    } else if (response?.status === 409) {
      setClosed(true);
      setLine({ text: words.already, good: false });
      router.refresh();
    } else {
      setLine({ text: data.reason === "bad_name" ? words.needName : data.reason === "bad_phone" ? words.badPhone : words.failed, good: false });
    }
  };

  return (
    <form className="dm-stack" noValidate onSubmit={(event) => {
      event.preventDefault();
      void send();
    }}>
      <div className="dm-stack" role="group" aria-label={`${words.yes}, ${words.no}`}>
        <button type="button" className={`dm-btn dm-btn-lg dm-btn-block dm-press ${pick === "yes" ? "dm-btn-primary" : "dm-btn-secondary"}`}
          aria-pressed={pick === "yes"} aria-disabled={closed} onClick={() => !closed && setPick("yes")}>
          {words.yes}
        </button>
        <button type="button" className={`dm-btn dm-btn-lg dm-btn-block dm-press ${pick === "no" ? "dm-btn-primary" : "dm-btn-secondary"}`}
          aria-pressed={pick === "no"} aria-disabled={closed} onClick={() => !closed && setPick("no")}>
          {words.no}
        </button>
      </div>
      {pick !== null && (
        <>
          <div className="dm-field">
            <label className="label" htmlFor={nameId}>{words.yourName}</label>
            <input id={nameId} className="dm-input" maxLength={60} autoComplete="off" value={name} readOnly={closed}
              onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="dm-field">
            <label className="label" htmlFor={phoneId}>{words.phoneLabel}</label>
            <input id={phoneId} className="dm-input" type="tel" inputMode="numeric" maxLength={4} autoComplete="off" value={phone} readOnly={closed}
              onChange={(event) => setPhone(event.target.value)} />
          </div>
          <p className="dm-tag">{words.noId}</p>
        </>
      )}
      {pick !== null && !closed && (
        <>
          <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={busy} aria-busy={busy}>
            {words.send}
          </button>
          <p className="dm-tag">{words.sendNote}</p>
        </>
      )}
      <div role="status">
        {line !== null && (line.good ? (
          <p className="body dm-paid dm-strong"><CheckCircleIcon className="dm-i" weight="fill" aria-hidden /> {line.text}</p>
        ) : (
          <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{line.text}</p>
        ))}
      </div>
    </form>
  );
}
