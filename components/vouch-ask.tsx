"use client";

import { ShareNetworkIcon } from "@phosphor-icons/react/dist/ssr/ShareNetwork";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, useId, useState } from "react";
import { waLink } from "@/lib/engine/hisaab";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { useOnline } from "@/lib/use-outbox";

type Range = { from: string; to: string; min: string; max: string };
const OTHER = "";

// "साथ काम करने वाले से गवाही माँगें": the worker picks one of the people already named for this employer, or types a name,
// and the dates; the link is made once on the server and its text goes to WhatsApp. A made link is shared again from the
// same text instead of making another.
// `start` opens the form with a co-worker already picked (the agent's ask_vouch): one of `names`, or a name typed in.
export function VouchAsk({ employerId, lang, names, range, start }:
  { employerId: string; lang: Lang; names: string[]; range: Range; start?: { who: string } }): ReactElement {
  const router = useRouter();
  const id = useId();
  const online = useOnline();
  const [open, setOpen] = useState(start !== undefined);
  const named = start?.who ?? "";
  const [who, setWho] = useState(names.includes(named) ? named : named !== "" ? OTHER : (names[0] ?? OTHER));
  const [typed, setTyped] = useState(names.includes(named) ? "" : named);
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const share = async (text: string): Promise<void> => {
    if (typeof navigator.share !== "function") {
      window.open(waLink(text), "_blank", "noopener");
      return;
    }
    try {
      await navigator.share({ text });
    } catch (error) {
      // Closing the share sheet isn't a failure.
      if (error instanceof DOMException && (error.name === "AbortError" || error.name === "NotAllowedError")) return;
      setProblem(t(lang, "vouchFailed"));
    }
  };

  const make = async (): Promise<void> => {
    if (busy || !online) return;
    setBusy(true);
    setProblem(null);
    const response = await fetch("/api/vouch", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ employerId, name: who === OTHER ? typed : who, from, to }),
    }).catch(() => null);
    const data: { share?: string; reason?: string; max?: number } = response ? await response.json().catch(() => ({})) : {};
    setBusy(false);
    if (response?.status === 200 && typeof data.share === "string") {
      setMade(data.share);
      router.refresh();
      await share(data.share);
      return;
    }
    const reasons: Record<string, string> = {
      bad_name: t(lang, "vouchBadName"), bad_dates: t(lang, "vouchBadDates"), no_days: t(lang, "vouchNoDays"),
      too_many_days: t(lang, "vouchTooMany", { max: data.max ?? 124 }),
    };
    setProblem((response?.status === 422 && data.reason ? reasons[data.reason] : undefined) ?? t(lang, "vouchFailed"));
  };

  if (!open) {
    return (
      <button type="button" className="dm-btn dm-btn-secondary dm-press dm-self-start" onClick={() => setOpen(true)}>
        <ShareNetworkIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, "vouchAsk")}
      </button>
    );
  }
  return (
    <form className="dm-stack" noValidate onSubmit={(event) => {
      event.preventDefault();
      if (made !== null) void share(made);
      else void make();
    }}>
      <p className="dm-tag">{t(lang, "vouchAskHint")}</p>
      <div className="dm-stack" role="group" aria-label={t(lang, "vouchWho")}>
        <span className="label dm-2">{t(lang, "vouchWho")}</span>
        <div className="dm-chips">
          {[...names, OTHER].map((name) => (
            <button key={name} type="button" aria-pressed={who === name} aria-disabled={made !== null}
              className={`dm-btn dm-press ${who === name ? "dm-btn-primary" : "dm-btn-secondary"}`}
              onClick={() => made === null && setWho(name)}>
              {name === OTHER ? t(lang, "vouchOther") : name}
            </button>
          ))}
        </div>
      </div>
      {who === OTHER && (
        <div className="dm-field">
          <label className="label" htmlFor={`${id}n`}>{t(lang, "vouchName")}</label>
          <input id={`${id}n`} className="dm-input" maxLength={60} autoComplete="off" value={typed} readOnly={made !== null}
            onChange={(event) => setTyped(event.target.value)} />
        </div>
      )}
      <div className="dm-field">
        <label className="label" htmlFor={`${id}f`}>{t(lang, "vouchFrom")}</label>
        <input id={`${id}f`} className="dm-input" type="date" min={range.min} max={range.max} value={from} readOnly={made !== null}
          onChange={(event) => setFrom(event.target.value)} />
      </div>
      <div className="dm-field">
        <label className="label" htmlFor={`${id}t`}>{t(lang, "vouchTo")}</label>
        <input id={`${id}t`} className="dm-input" type="date" min={range.min} max={range.max} value={to} readOnly={made !== null}
          onChange={(event) => setTo(event.target.value)} />
      </div>
      <div role="alert">
        {problem !== null && <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{problem}</p>}
      </div>
      <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-press dm-self-start" aria-disabled={busy || !online} aria-busy={busy}>
        <ShareNetworkIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, made === null ? "vouchMake" : "vouchSendAgain")}
      </button>
      {made !== null && <p className="dm-tag" role="status">{t(lang, "vouchMade")}</p>}
    </form>
  );
}
