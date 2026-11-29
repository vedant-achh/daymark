"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactElement, type ReactNode, useId, useState, useSyncExternalStore } from "react";
import { FieldSelect } from "@/components/field-select";
import { SlowWait, useAbort } from "@/components/slow-wait";
import { Switch } from "@/components/ui/switch";
import { hasPin, removePin, setPin as setLockPin, subscribeLock } from "@/lib/app-lock";
import type { LangCode } from "@/lib/engine/languages";
import { SKILLS, type Skill } from "@/lib/engine/min-wage";
import type { Prefs } from "@/lib/prefs";
import type { Setting, SettingProblem } from "@/lib/engine/setting";
import { useOnline } from "@/lib/use-outbox";

export type SettingsWords = {
  lang: string; unchecked: string; size: string; preview: string; aloud: string; aloudNote: string; on: string; off: string;
  work: string; construction: string; gig: string; recordStays: string; place: string; state: string; city: string;
  profile: string; profileNote: string; profileNoPack: string; name: string; dob: string; save: string; saving: string;
  saved: string; failed: string; tryAgain: string; offSaveWaits: string; problems: Record<SettingProblem, string>;
  fields: { fatherName: string; post: string; presentAddress: string; nomineeName: string; nomineeRelation: string };
  lock: {
    title: string; note: string; on: string; pin: string; pinAgain: string; set: string; change: string; off: string;
    bad: string; mismatch: string; notKept: string; needsCode: string; privacy: string;
  };
  skill: { label: string; levels: Record<Skill, string> };
  hide: { title: string; note: string };
  script: { title: string; deva: string; roman: string; note: string };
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
  // The level of work said for the minimum wage check, or empty.
  skill: string;
  // Whether the worker has a restore code, which a PIN needs: it is the way back when the PIN is forgotten.
  canLock: boolean;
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

// Sends a section's settings in one request, which saves them in order and stops at the first the server refuses.
async function saveSettings(words: SettingsWords, changes: [Setting, string][], signal: AbortSignal): Promise<string | null> {
  if (changes.length === 0) return null;
  const reply = await post("/api/settings", { changes: changes.map(([setting, value]) => ({ setting, value })) }, signal);
  if (reply?.status === 200) return null;
  const problem = PROBLEM_KEYS.find((key) => key === reply?.data.problem);
  return problem ? words.problems[problem] : words.failed;
}

async function savePrefs(words: SettingsWords, prefs: Prefs, signal: AbortSignal): Promise<string | null> {
  return (await post("/api/prefs", prefs, signal))?.status === 204 ? null : words.failed;
}

const digitsOnly = (typed: string): string => typed.replace(/\D/g, "").slice(0, 4);

// The app lock (pain point 16). Nothing here goes to the server: the PIN's salted hash stays in this phone's storage.
function LockSection({ words, canLock, titleId }: { words: SettingsWords; canLock: boolean; titleId: string }): ReactElement {
  const on = useSyncExternalStore(subscribeLock, hasPin, () => false);
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [line, setLine] = useState<{ kind: "saved" } | { kind: "problem"; text: string } | null>(null);
  const w = words.lock;

  const keep = async () => {
    if (pin.length !== 4) return setLine({ kind: "problem", text: w.bad });
    if (pin !== again) return setLine({ kind: "problem", text: w.mismatch });
    if (!(await setLockPin(pin))) return setLine({ kind: "problem", text: w.notKept });
    setPin("");
    setAgain("");
    setLine({ kind: "saved" });
  };

  return (
    <section className="dm-stack" aria-labelledby={titleId}>
      <h2 className="title" id={titleId}>{w.title}</h2>
      <p className="dm-tag">{w.note}</p>
      {on && <p className="dm-note"><CheckIcon className="dm-i" weight="bold" aria-hidden />{w.on}</p>}
      {canLock ? (
        <>
          <Field label={w.pin}>
            <input className="dm-input tabular-nums" type="password" inputMode="numeric" name="new-pin" autoComplete="off" maxLength={4}
              value={pin} onChange={(e) => { setPin(digitsOnly(e.target.value)); setLine(null); }} />
          </Field>
          <Field label={w.pinAgain}>
            <input className="dm-input tabular-nums" type="password" inputMode="numeric" name="new-pin-again" autoComplete="off" maxLength={4}
              value={again} onChange={(e) => { setAgain(digitsOnly(e.target.value)); setLine(null); }} />
          </Field>
          <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-press dm-self-start" onClick={() => void keep()}>
            {on ? w.change : w.set}
          </button>
        </>
      ) : (
        !on && (
          <>
            <p className="dm-tag">{w.needsCode}</p>
            <Link href="/privacy" className="dm-btn dm-btn-secondary dm-press dm-self-start">{w.privacy}</Link>
          </>
        )
      )}
      {on && <button type="button" className="dm-btn dm-btn-secondary dm-press dm-self-start" onClick={removePin}>{w.off}</button>}
      <div role="status" aria-live="polite">
        {line?.kind === "saved" && <p className="dm-note"><CheckIcon className="dm-i" weight="bold" aria-hidden />{words.saved}</p>}
        {line?.kind === "problem" && <p className="dm-problem"><WarningCircleIcon className="dm-i shrink-0" weight="fill" aria-hidden />{line.text}</p>}
      </div>
    </section>
  );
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
  const [hide, setHide] = useState(prefs.hide);
  const [roman, setRoman] = useState(prefs.roman);
  const [pack, setPack] = useState(props.pack);
  const [state, setState] = useState(props.state);
  const [city, setCity] = useState(props.city);
  const [name, setName] = useState(props.name);
  const [dob, setDob] = useState(props.dob);
  const [answers, setAnswers] = useState(props.answers);
  const [skill, setSkill] = useState(props.skill);

  const place = (): [Setting, string][] => [
    ...(state !== props.state ? [["state", state] as [Setting, string]] : []),
    ...(city.trim() !== "" && city !== props.city ? [["city", city] as [Setting, string]] : []),
  ];
  const profile = (): [Setting, string][] => {
    const base: [Setting, string][] = [["name", name], ["dob", dob]];
    const packed = ANSWER_KEYS.map((key): [Setting, string] => [key, answers[key]]);
    const was: Record<string, string> = { name: props.name, dob: props.dob, skill: props.skill, ...props.answers };
    const level: [Setting, string][] = skill !== "" ? [["skill", skill]] : [];
    return [...base, ...(props.hasPackFields ? [...packed, ...level] : [])]
      .filter(([key, value]) => value.trim() !== "" && value !== was[key]);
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
        <SaveRow words={words} lang={props.lang} run={(s) => savePrefs(words, { ...prefs, size }, s)} />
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
        <SaveRow words={words} lang={props.lang} run={(s) => savePrefs(words, { ...prefs, aloud }, s)} />
      </section>

      {/* The script switch is for Hindi only: Roman letters read from the hi-Latn table, Devanagari where a key is missing. */}
      {lang === "hi" && (
        <section className="dm-stack" aria-labelledby={`${ids}-script`}>
          <h2 className="title" id={`${ids}-script`}>{words.script.title}</h2>
          <div className="dm-chips" role="group" aria-labelledby={`${ids}-script`}>
            <Choice on={!roman} onPick={() => setRoman(false)} className="dm-chip dm-chip-plain">{words.script.deva}</Choice>
            <Choice on={roman} onPick={() => setRoman(true)} className="dm-chip dm-chip-plain">{words.script.roman}</Choice>
          </div>
          <p className="dm-tag">{words.script.note}</p>
          <SaveRow words={words} lang={props.lang} run={(s) => savePrefs(words, { ...prefs, roman }, s)} />
        </section>
      )}

      <section className="dm-stack" aria-labelledby={`${ids}-hide`}>
        <h2 className="title" id={`${ids}-hide`}>{words.hide.title}</h2>
        <label className="dm-switchrow w-full">
          <span className="body dm-strong">{words.hide.title}</span>
          <span className="dm-row-h">
            <span className="label dm-2" aria-hidden>{hide ? words.on : words.off}</span>
            <Switch checked={hide} onCheckedChange={setHide} />
          </span>
        </label>
        <p className="dm-tag">{words.hide.note}</p>
        <SaveRow words={words} lang={props.lang} run={(s) => savePrefs(words, { ...prefs, hide }, s)} />
      </section>

      <LockSection words={words} canLock={props.canLock} titleId={`${ids}-lock`} />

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
          <FieldSelect name="state" value={state} onValueChange={setState}
            options={states.map((s) => ({ value: s.code, label: s.name }))} />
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
          <>
            {ANSWER_KEYS.map((key) => (
              <Field key={key} label={words.fields[key]}>
                <input className="dm-input" name={key} value={answers[key]} maxLength={200} autoComplete="off"
                  onChange={(e) => setAnswers((a) => ({ ...a, [key]: e.target.value }))} />
              </Field>
            ))}
            <div className="dm-stack" role="group" aria-labelledby={`${ids}-skill`}>
              <span className="label" id={`${ids}-skill`}>{words.skill.label}</span>
              <div className="dm-chips">
                {SKILLS.map((s) => (
                  <Choice key={s} on={skill === s} onPick={() => setSkill(s)} className="dm-chip dm-chip-plain">{words.skill.levels[s]}</Choice>
                ))}
              </div>
            </div>
          </>
        ) : <p className="dm-tag">{words.profileNoPack}</p>}
        <SaveRow words={words} lang={props.lang} run={(s) => saveSettings(words, profile(), s)} />
      </section>
    </>
  );
}
