"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { useRouter } from "next/navigation";
import { type ReactElement, type ReactNode, useId, useState } from "react";
import { SlowWait, useAbort } from "@/components/slow-wait";
import { Switch } from "@/components/ui/switch";
import type { LangCode } from "@/lib/engine/languages";
import type { Prefs } from "@/lib/prefs";
import type { Setting, SettingProblem } from "@/lib/engine/setting";
import { useOnline } from "@/lib/use-outbox";

export type SettingsWords = {
  lang: string; unchecked: string; size: string; preview: string; aloud: string; aloudNote: string; on: string; off: string;
  work: string; construction: string; gig: string; recordStays: string; place: string; state: string; city: string;
  profile: string; profileNote: string; profileNoPack: string; name: string; dob: string; save: string; saving: string;
  saved: string; failed: string; tryAgain: string; offSaveWaits: string; problems: Record<SettingProblem, string>;
  fields: { fatherName: string; post: string; presentAddress: string; nomineeName: string; nomineeRelation: string };
};

type Props = {
  words: SettingsWords;
  prefs: Prefs;
  lang: LangCode;
  pack: "construction" | "gig";
  state: string;
  city: string;
  name: string;
  dob: string;
  // The board pack's answers, and whether this worker's pack takes them at all.
  answers: Record<"fatherName" | "post" | "presentAddress" | "nomineeName" | "nomineeRelation", string>;
  hasPackFields: boolean;
  languages: { code: string; name: string; dir: "ltr" | "rtl"; checked: boolean }[];
  states: { code: string; name: string }[];
};

const SIZES = [100, 125, 150, 200] as const;
const ANSWER_KEYS = ["fatherName", "post", "presentAddress", "nomineeName", "nomineeRelation"] as const;

// A POST of JSON. Null when the network failed; otherwise the status and the body when it is a plain object.
async function post(path: string, body: object, signal: AbortSignal): Promise<{ status: number; data: Record<string, unknown> } | null> {
  const response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal })
    .catch(() => null);
  if (!response) return null;
  const data: unknown = await response.json().catch(() => null);
  return { status: response.status, data: typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {} };
}

const PROBLEM_KEYS: readonly SettingProblem[] = ["setProblemBad", "setProblemNumber", "setProblemAge", "setProblemNoPack"];

// Each section's own save button, which is the yes. `run` returns the problem line to show, or null once it all saved;
// the page is read again after a save, so a new language or size shows at once.
// The save button waits while the phone is offline, shows the slow-network lines while a save runs, and a failed save keeps
// its line with a Try again.
function SaveRow({ words, lang, run }: { words: SettingsWords; lang: LangCode; run: (signal: AbortSignal) => Promise<string | null> }): ReactElement {
  const router = useRouter();
  const online = useOnline();
  const abort = useAbort();
  const [state, setState] = useState<{ kind: "idle" | "saving" | "saved" } | { kind: "failed"; line: string }>({ kind: "idle" });
  const save = async () => {
    if (state.kind === "saving" || !online) return;
    setState({ kind: "saving" });
    const line = await run(abort.start());
    if (line !== null) return setState({ kind: "failed", line });
    setState({ kind: "saved" });
    router.refresh();
  };
  return (
    <div className="dm-stack">
      <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-press dm-self-start" aria-disabled={state.kind === "saving" || !online}
        onClick={() => void save()}>
        {state.kind === "saving" ? words.saving : words.save}
      </button>
      <SlowWait active={state.kind === "saving"} lang={lang} onCancel={abort.cancel} />
      <div role="status" aria-live="polite">
        {state.kind === "saved" && <p className="dm-note"><CheckIcon className="dm-i" weight="bold" aria-hidden />{words.saved}</p>}
        {state.kind === "failed" && (
          <>
            <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{state.line}</p>
            <button type="button" className="dm-btn dm-btn-secondary dm-press dm-self-start" onClick={() => void save()}>{words.tryAgain}</button>
          </>
        )}
        {!online && <p className="dm-tag">{words.offSaveWaits}</p>}
      </div>
    </div>
  );
}

// Posts each setting in turn and stops at the first the server refuses.
async function saveSettings(words: SettingsWords, changes: [Setting, string][], signal: AbortSignal): Promise<string | null> {
  for (const [setting, value] of changes) {
    const reply = await post("/api/settings", { setting, value }, signal);
    if (reply?.status === 200) continue;
    const problem = PROBLEM_KEYS.find((key) => key === reply?.data.problem);
    return problem ? words.problems[problem] : words.failed;
  }
  return null;
}

async function savePrefs(words: SettingsWords, prefs: Prefs, signal: AbortSignal): Promise<string | null> {
  return (await post("/api/prefs", prefs, signal))?.status === 204 ? null : words.failed;
}

function Choice({ on, onPick, className, children }: { on: boolean; onPick: () => void; className: string; children: ReactNode }): ReactElement {
  return (
    <button type="button" className={`${className} dm-press`} aria-pressed={on} onClick={onPick}>
      {on && <CheckIcon className="dm-chip-tick" weight="bold" aria-hidden />}
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }): ReactElement {
  return <label className="dm-field"><span className="label">{label}</span>{children}</label>;
}

export function SettingsForm(props: Props): ReactElement {
  const { words, prefs, languages, states } = props;
  const ids = useId();
  const [lang, setLang] = useState<string>(props.lang);
  const [size, setSize] = useState<Prefs["size"]>(prefs.size);
  const [aloud, setAloud] = useState(prefs.aloud);
  const [pack, setPack] = useState(props.pack);
  const [state, setState] = useState(props.state);
  const [city, setCity] = useState(props.city);
  const [name, setName] = useState(props.name);
  const [dob, setDob] = useState(props.dob);
  const [answers, setAnswers] = useState(props.answers);

  const place = (): [Setting, string][] => [
    ...(state !== props.state ? [["state", state] as [Setting, string]] : []),
    ...(city.trim() !== "" && city !== props.city ? [["city", city] as [Setting, string]] : []),
  ];
  const profile = (): [Setting, string][] => {
    const base: [Setting, string][] = [["name", name], ["dob", dob]];
    const packed = ANSWER_KEYS.map((key): [Setting, string] => [key, answers[key]]);
    const was: Record<string, string> = { name: props.name, dob: props.dob, ...props.answers };
    return [...base, ...(props.hasPackFields ? packed : [])].filter(([key, value]) => value.trim() !== "" && value !== was[key]);
  };

  return (
    <>
      <section className="dm-stack" aria-labelledby={`${ids}-lang`}>
        <h2 className="title" id={`${ids}-lang`}>{words.lang}</h2>
        <ul className="set-langs">
          {languages.map((l) => (
            <li key={l.code}>
              <Choice on={lang === l.code} onPick={() => setLang(l.code)} className="set-row">
                <span className="set-row-text">
                  <span className="body dm-strong" lang={l.code} dir={l.dir}>{l.name}</span>
                  {!l.checked && <span className="dm-tag">{words.unchecked}</span>}
                </span>
              </Choice>
            </li>
          ))}
        </ul>
        <SaveRow words={words} lang={props.lang} run={(s) => saveSettings(words, lang === props.lang ? [] : [["lang", lang]], s)} />
      </section>

      <section className="dm-stack" aria-labelledby={`${ids}-size`}>
        <h2 className="title" id={`${ids}-size`}>{words.size}</h2>
        <div className="dm-chips" role="group" aria-labelledby={`${ids}-size`}>
          {SIZES.map((s) => (
            <Choice key={s} on={size === s} onPick={() => setSize(s)} className="dm-chip dm-chip-plain">{s}%</Choice>
          ))}
        </div>
        {/* The sentence is sized against the page's own size, so it shows what the chosen size will look like. */}
        <p className="set-preview" style={{ fontSize: `${(size / prefs.size) * 1.125}rem` }}>{words.preview}</p>
        <SaveRow words={words} lang={props.lang} run={(s) => savePrefs(words, { size, aloud: prefs.aloud }, s)} />
      </section>

      <section className="dm-stack" aria-labelledby={`${ids}-aloud`}>
        <h2 className="title" id={`${ids}-aloud`}>{words.aloud}</h2>
        <label className="dm-switchrow w-full">
          <span className="body dm-strong">{words.aloud}</span>
          <span className="dm-row-h">
            <span className="label dm-2" aria-hidden>{aloud ? words.on : words.off}</span>
            <Switch checked={aloud} onCheckedChange={setAloud} />
          </span>
        </label>
        <p className="dm-tag">{words.aloudNote}</p>
        <SaveRow words={words} lang={props.lang} run={(s) => savePrefs(words, { size: prefs.size, aloud }, s)} />
      </section>

      <section className="dm-stack" aria-labelledby={`${ids}-work`}>
        <h2 className="title" id={`${ids}-work`}>{words.work}</h2>
        <div className="dm-chips" role="group" aria-labelledby={`${ids}-work`}>
          <Choice on={pack === "construction"} onPick={() => setPack("construction")} className="dm-chip dm-chip-plain">{words.construction}</Choice>
          <Choice on={pack === "gig"} onPick={() => setPack("gig")} className="dm-chip dm-chip-plain">{words.gig}</Choice>
        </div>
        <p className="dm-tag">{words.recordStays}</p>
        <SaveRow words={words} lang={props.lang} run={(s) => saveSettings(words, pack === props.pack ? [] : [["pack", pack]], s)} />
      </section>

      <section className="dm-stack" aria-labelledby={`${ids}-place`}>
        <h2 className="title" id={`${ids}-place`}>{words.place}</h2>
        <Field label={words.state}>
          <select className="dm-input" name="state" value={state} onChange={(e) => setState(e.target.value)}>
            {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </Field>
        <Field label={words.city}>
          <input className="dm-input" name="city" value={city} maxLength={60} autoComplete="address-level2"
            onChange={(e) => setCity(e.target.value)} />
        </Field>
        <SaveRow words={words} lang={props.lang} run={(s) => saveSettings(words, place(), s)} />
      </section>

      <section className="dm-stack" aria-labelledby={`${ids}-profile`}>
        <h2 className="title" id={`${ids}-profile`}>{words.profile}</h2>
        <p className="dm-tag">{words.profileNote}</p>
        <Field label={words.name}>
          <input className="dm-input" name="name" value={name} maxLength={80} autoComplete="name" onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={words.dob}>
          <input className="dm-input" type="date" name="dob" value={dob} autoComplete="bday" onChange={(e) => setDob(e.target.value)} />
        </Field>
        {props.hasPackFields ? (
          ANSWER_KEYS.map((key) => (
            <Field key={key} label={words.fields[key]}>
              <input className="dm-input" name={key} value={answers[key]} maxLength={200} autoComplete="off"
                onChange={(e) => setAnswers((a) => ({ ...a, [key]: e.target.value }))} />
            </Field>
          ))
        ) : <p className="dm-tag">{words.profileNoPack}</p>}
        <SaveRow words={words} lang={props.lang} run={(s) => saveSettings(words, profile(), s)} />
      </section>
    </>
  );
}
