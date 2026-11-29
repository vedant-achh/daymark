import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type FormEvent, type ReactElement, useId, useState } from "react";
import { FieldSelect } from "@/components/field-select";
import type { LangCode } from "@/lib/engine/languages";
import type { FirstRunField } from "@/lib/first-run";
import { type MessageKey, t } from "@/lib/i18n";

export type ProfileStep = "name" | "work" | "place" | "employer";
export type Saved = { pack?: "construction" | "gig"; employer?: { id: string; name: string } };

const PROBLEMS: readonly MessageKey[] = ["setProblemBad", "setProblemNumber"];

// One answer to the field route, by tap. The reply is the route's own: its problem, or the employer it made.
async function ask(field: FirstRunField, value: string): Promise<{ saved: Saved } | { problem: MessageKey | null }> {
  const response = await fetch("/api/start/field", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ field, value, via: "tap" }) }).catch(() => null);
  const data: unknown = await response?.json().catch(() => null);
  const body = typeof data === "object" && data !== null ? data as { problem?: unknown; employer?: Saved["employer"] } : {};
  if (response?.status === 200) return { saved: body.employer ? { employer: body.employer } : {} };
  return { problem: PROBLEMS.find((key) => key === body.problem) ?? null };
}

// The four questions after the mic, one to a screen: a name, the kind of work, the place (state, then city) and the
// first employer. Each answer is saved the moment it is given, so going on is the only button.
export function Profile({ lang, step, states, onSaved }: {
  lang: LangCode;
  step: ProfileStep;
  states: readonly { code: string; name: string }[];
  onSaved: (saved: Saved) => void;
}): ReactElement {
  const id = useId();
  const [text, setText] = useState("");
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Saves each answer in turn and goes on once all of them are in.
  const submit = async (answers: [FirstRunField, string][], pack?: Saved["pack"]) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    let saved: Saved = pack ? { pack } : {};
    // The answers of one screen are independent fields, so they go up together: the place's state and city take one
    // round trip, not two. The first problem in the order asked is the one shown.
    const replies = await Promise.all(answers.map(([field, value]) => ask(field, value)));
    for (const reply of replies) {
      if ("problem" in reply) {
        setProblem(t(lang, reply.problem ?? "notSent"));
        setBusy(false);
        return;
      }
      saved = { ...saved, ...reply.saved };
    }
    setBusy(false);
    setText("");
    onSaved(saved);
  };

  const ready = step === "place" ? state !== "" && text.trim() !== "" : text.trim() !== "";
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    if (step === "name") void submit([["name", text]]);
    else if (step === "place") void submit([["state", state], ["city", text]]);
    else void submit([["employer", text]]);
  };

  if (step === "work") {
    return (
      <div className="dm-stack">
        <h1 className="title text-pretty">{t(lang, "startAskWork")}</h1>
        <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press" aria-disabled={busy}
          onClick={() => void submit([["work", "construction"]], "construction")}>
          {t(lang, "startWorkConstruction")}
        </button>
        <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press" aria-disabled={busy}
          onClick={() => void submit([["work", "gig"]], "gig")}>
          {t(lang, "startWorkGig")}
        </button>
        <div role="alert">{problem && <p className="dm-problem"><WarningCircleIcon className="dm-i" weight="fill" aria-hidden />{problem}</p>}</div>
      </div>
    );
  }

  return (
    <form className="dm-stack" onSubmit={onSubmit}>
      <h1 className="title text-pretty">{t(lang, step === "name" ? "startAskName" : step === "place" ? "startAskState" : "startAskEmployer")}</h1>
      {step === "place" && (
        <label className="dm-field" htmlFor={`${id}-state`}>
          <span className="label">{t(lang, "setState")}</span>
          <FieldSelect id={`${id}-state`} name="state" value={state} onValueChange={setState}
            options={states.map((s) => ({ value: s.code, label: s.name }))} />
        </label>
      )}
      <label className="dm-field" htmlFor={`${id}-text`}>
        <span className="label">
          {t(lang, step === "name" ? "setName" : step === "place" ? "setCity" : "startEmployerLabel")}
        </span>
        <input id={`${id}-text`} className="dm-input" name={step} value={text} maxLength={step === "employer" ? 60 : 80} autoComplete={step === "name" ? "name" : step === "place" ? "address-level2" : "off"}
          onChange={(event) => setText(event.target.value)} />
      </label>
      <div role="alert">{problem && <p className="dm-problem"><WarningCircleIcon className="dm-i" weight="fill" aria-hidden />{problem}</p>}</div>
      <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press" aria-disabled={busy || !ready}>
        {busy ? t(lang, "moment") : t(lang, "next")}
      </button>
    </form>
  );
}
