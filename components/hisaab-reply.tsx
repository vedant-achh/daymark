"use client";

import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useId, useState } from "react";

export type ReplyWords = {
  ok: string; wrong: string; noteLabel: string; send: string; sendNote: string; done: string; already: string;
  failed: string; tooLong: string;
};

// The employer's two big buttons. A tap only picks; "जवाब भेजें" sends, because the first answer is the only one and can't
// be taken back. The note is for "कुछ गलत है" and holds at most `max` characters. The strings arrive in the hisaab's own
// language, so this reads no table of its own.
export function HisaabReply({ token, words, max }: { token: string; words: ReplyWords; max: number }): ReactElement {
  const router = useRouter();
  const noteId = useId();
  const [pick, setPick] = useState<"ok" | "wrong" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<{ text: string; good: boolean } | null>(null);
  const [closed, setClosed] = useState(false);

  const send = async (): Promise<void> => {
    if (pick === null || busy || closed) return;
    setBusy(true);
    setLine(null);
    const response = await fetch("/api/hisaab/reply", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, verdict: pick, note: pick === "wrong" ? note : undefined }),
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
      setLine({ text: data.reason === "note_too_long" ? words.tooLong : words.failed, good: false });
    }
  };

  return (
    <form className="dm-stack" noValidate onSubmit={(event) => {
      event.preventDefault();
      void send();
    }}>
      <div className="dm-stack" role="group" aria-label={`${words.ok}, ${words.wrong}`}>
        <button type="button" className={`dm-btn dm-btn-lg dm-btn-block dm-press ${pick === "ok" ? "dm-btn-primary" : "dm-btn-secondary"}`}
          aria-pressed={pick === "ok"} aria-disabled={closed} onClick={() => !closed && setPick("ok")}>
          {words.ok}
        </button>
        <button type="button" className={`dm-btn dm-btn-lg dm-btn-block dm-press ${pick === "wrong" ? "dm-btn-primary" : "dm-btn-secondary"}`}
          aria-pressed={pick === "wrong"} aria-disabled={closed} onClick={() => !closed && setPick("wrong")}>
          {words.wrong}
        </button>
      </div>
      {pick === "wrong" && (
        <div className="dm-field">
          <label className="label" htmlFor={noteId}>{words.noteLabel}</label>
          <textarea id={noteId} className="dm-input" rows={3} maxLength={max} autoComplete="off" value={note} readOnly={closed}
            onChange={(event) => setNote(event.target.value)} />
        </div>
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
