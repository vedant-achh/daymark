"use client";

import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { CoinsIcon } from "@phosphor-icons/react/dist/ssr/Coins";
import { HammerIcon } from "@phosphor-icons/react/dist/ssr/Hammer";
import { HandCoinsIcon } from "@phosphor-icons/react/dist/ssr/HandCoins";
import { MinusCircleIcon } from "@phosphor-icons/react/dist/ssr/MinusCircle";
import { MopedIcon } from "@phosphor-icons/react/dist/ssr/Moped";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { type CSSProperties, useEffect, useId, useState, useSyncExternalStore } from "react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import { addDays, todayIST, whenPhrase } from "@/lib/engine/dates";
import { parseRupees } from "@/lib/engine/money";
import { carried } from "@/lib/engine/projections";
import { asciiDigits } from "@/lib/engine/text";
import type { BaseBody, Employer, Entry, Lang, Worker } from "@/lib/engine/types";
import { type BaseItem, type CardInput, type Draft, type ItemInput, NEW_EMPLOYER, type Problem, type ProblemCode } from "@/lib/engine/validate";
import { problemLine, screenLang, t } from "@/lib/i18n";
import { drop, keep } from "@/lib/outbox";
import { packs } from "@/lib/packs";
import type { Card } from "@/lib/record/record";
import { announceKept, outboxStore, useMark, useOnline } from "@/lib/use-outbox";
import { type Sheet, useRefresh } from "@/lib/use-sheet";
import { CardFlow, type Closed, cards } from "./card-flow";
import { Monogram } from "./employer-chip";

// What opens hand entry: a fix of an entry, a kind and employer to start from, a range of days, or a card's own input.
// With `card`, that card shows first, over the closed form, as if आगे had made it. With `keptKey`, the form is an entry
// kept on the phone, and it goes up again under that key.
export type HandEntryPreset = {
  fixOf?: Pick<Entry, "seq" | "body">; kind?: BaseBody["kind"]; employerId?: string; range?: boolean; item?: ItemInput; card?: Card;
  keptKey?: string;
};

type Form = {
  of: number | null; // the seq of the entry a fix replaces
  kind: BaseBody["kind"];
  // The employers picked, an employer's id or NEW_EMPLOYER each, in the order picked. A day of platform work may pick
  // several; every other entry picks one.
  employers: string[];
  newName: string;
  date: string | null; // null is today
  range: boolean;
  to: string;
  part: "full" | "half" | "hours";
  hours: string;
  rate: string | null; // null until the worker types one
  amount: string; // the amount of a payment, an advance or a deduction
  earned: Record<string, string>; // a platform day's earnings, by employer id or NEW_EMPLOYER; "" before one is picked
};

// A preview that failed, on the network or on a server fault, has no problems to show and says so. A network failure
// also lets the entry be kept on the phone.
type Preview = { body: string; ok: true; text: string; draft: Draft }
  | { body: string; ok: false; problems: Problem[]; failed?: true; network?: true };
// The rate the card would use for an employer when the form sends none.
type Usual = { employer: string | null; paise: number | null };

// Today in India, read again on every render, so a sheet left open past midnight moves on when it next renders.
const noSubscribe = () => () => {};
const useToday = () => useSyncExternalStore(noSubscribe, () => todayIST(new Date()), () => "");

const rupeesText = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2));
const textOf = (value: string | number | undefined) => (value === undefined ? "" : String(value));
// Each kind's icon on the kind row, the same ones the Log uses for it.
const KIND_ICONS = { work: HammerIcon, platform_day: MopedIcon, payment: HandCoinsIcon, advance: CoinsIcon, deduction: MinusCircleIcon };
const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
// The place of a part of the form in its entrance, one after another.
const order = (i: number) => ({ "--i": i }) as CSSProperties;

// Several platforms can be picked for one day of platform work. A fix or a range keeps to one.
const severalAllowed = (form: Pick<Form, "kind" | "of" | "range">) => form.kind === "platform_day" && form.of === null && !form.range;

function fromBody(body: BaseBody): Partial<Form> {
  const common = { kind: body.kind, employers: [body.employerId], date: body.date };
  if (body.kind === "work") return { ...common, ...(body.hours === undefined ? { part: body.part } : { part: "hours", hours: String(body.hours) }) };
  if (body.kind === "platform_day") return { ...common, earned: body.earnedPaise === undefined ? {} : { [body.employerId]: rupeesText(body.earnedPaise) } };
  return { ...common, amount: rupeesText(body.amountPaise) };
}

function fromItem(item: BaseItem): Partial<Form> {
  const key = "id" in item.employer ? item.employer.id : NEW_EMPLOYER;
  const employer = "id" in item.employer ? { employers: [key] } : { employers: [key], newName: item.employer.newName };
  const common = { kind: item.kind, ...employer, date: item.date };
  if (item.kind === "work") {
    return { ...common, range: item.to !== undefined, to: textOf(item.to), rate: item.rate === undefined ? null : String(item.rate),
      ...(item.hours === undefined ? { part: item.part ?? "full" } : { part: "hours", hours: String(item.hours) }) };
  }
  if (item.kind === "platform_day") {
    return { ...common, range: item.to !== undefined, to: textOf(item.to), earned: item.earned === undefined ? {} : { [key]: textOf(item.earned) } };
  }
  return { ...common, amount: String(item.amount) };
}

// A card of one day at several platforms, back as a form: each platform in the order it was picked, with its earnings.
function fromPlatforms(items: ItemInput[]): Partial<Form> | null {
  const days = items.flatMap((item) => (item.kind === "platform_day" && item.to === undefined ? [item] : []));
  const [first] = days;
  if (!first || days.length !== items.length || days.some((day) => day.date !== first.date)) return null;
  const keys = days.map((day) => ("id" in day.employer ? day.employer.id : NEW_EMPLOYER));
  // The form has one chip and one name for a new platform, so a card with two can't be rebuilt without dropping a day.
  if (keys.filter((key) => key === NEW_EMPLOYER).length > 1) return null;
  const fresh = days.flatMap((day) => ("newName" in day.employer ? [day.employer.newName] : []));
  return { kind: "platform_day", date: first.date, employers: keys, newName: fresh[0] ?? "",
    earned: Object.fromEntries(days.flatMap((day, i) => (day.earned === undefined ? [] : [[keys[i] ?? "", textOf(day.earned)] as const]))) };
}

// The form a preset fills. A removal isn't a form, so its card's input opens a blank one.
function formOf(preset: HandEntryPreset, first: BaseBody["kind"]): Form {
  const blank: Form = { of: null, kind: preset.kind ?? first, employers: preset.employerId === undefined ? [] : [preset.employerId],
    newName: "", date: null, range: preset.range ?? false, to: "", part: "full", hours: "", rate: null, amount: "", earned: {} };
  const fixed = preset.fixOf && carried(preset.fixOf.body);
  if (preset.fixOf && fixed) return { ...blank, ...fromBody(fixed), of: preset.fixOf.seq };
  // A card of several items that the form can't rebuild opens a blank form, not its first item alone, so no day is lost.
  if (preset.card && preset.card.draft.input.items.length > 1) {
    const several = fromPlatforms(preset.card.draft.input.items);
    return several ? { ...blank, ...several } : blank;
  }
  const { item } = preset;
  if (!item || item.kind === "removal") return blank;
  return { ...blank, ...fromItem(item.kind === "fix" ? item.item : item), of: item.kind === "fix" ? item.of : null };
}

// The worker's rate, when it differs from the one the card would use anyway, so the card can say "same as last time".
function rateToSend(form: Form, usualRate: number | null): string | null {
  const typed = form.kind === "work" ? form.rate?.trim() ?? "" : "";
  if (typed === "") return null;
  const paise = parseRupees(typed);
  return paise === null || paise !== usualRate ? typed : null;
}

// The items the form sends, as the worker filled them: one for each platform picked on a day of platform work, and one
// for anything else. Null while घंटे is picked and blank: validate reads blank hours as none, which would make a full day.
function itemsOf(form: Form, today: string, rate: string | null): object[] | null {
  const picked: (string | null)[] = form.employers.length === 0 ? [null] : form.employers;
  const to = form.range && form.of === null && form.to !== "" ? { to: form.to } : {};
  const items = picked.map((key): object | null => {
    const employer = key === null ? undefined : key === NEW_EMPLOYER ? { newName: form.newName } : { id: key };
    const common = { kind: form.kind, employer, date: form.date ?? today };
    let base: object;
    if (form.kind === "work") {
      if (form.part === "hours" && form.hours.trim() === "") return null;
      const hours = Number(asciiDigits(form.hours.trim()));
      base = { ...common, ...to, ...(form.part === "hours" ? { hours: Number.isFinite(hours) ? hours : form.hours } : { part: form.part }),
        ...(rate === null ? {} : { rate }) };
    } else if (form.kind === "platform_day") {
      const earned = form.earned[key ?? ""] ?? "";
      base = { ...common, ...to, ...(earned.trim() === "" ? {} : { earned }) };
    } else {
      base = { ...common, amount: form.amount };
    }
    return form.of === null ? base : { kind: "fix", of: form.of, item: base };
  });
  return items.every((item): item is object => item !== null) ? items : null;
}

// The rate a draft's work carries: the one the card would remember, or the one a fix keeps.
function rateOf(draft: Draft): number | null {
  const [body] = draft.bodies;
  const work = body?.kind === "fix" ? body.body : body;
  return work?.kind === "work" ? work.ratePaise : null;
}

// What's wrong with one field, in words, right under it. The field points at it with aria-describedby.
// A pressed chip leads with a tick, so its state doesn't rest on colour alone.
const Tick = ({ on }: { on: boolean }) => (on ? <CheckIcon className="dm-chip-tick" weight="bold" aria-hidden /> : null);

function FieldProblem({ id, code, lang }: { id: string; code: ProblemCode | undefined; lang: Lang }) {
  if (code === undefined) return null;
  return (
    <p id={id} className="dm-problem">
      <WarningCircleIcon className="dm-i" weight="fill" aria-hidden />
      {problemLine(lang, code)}
    </p>
  );
}

const FORM_FIELDS: ReadonlySet<string> = new Set(["employer", "date", "to", "hours", "rate", "amount", "earned"]);

// Hand entry: a short form that makes a card, with the card's text below it as the worker types, and आगे opens the
// card over it. The caller owns the sheet. The form keeps its values while the component stays mounted, a save
// included, so a caller keys it to start a new one.
export function HandEntrySheet({ worker, employers, preset = {}, sheet }: {
  worker: Pick<Worker, "lang" | "pack">; employers: Pick<Employer, "id" | "name">[]; preset?: HandEntryPreset; sheet: Sheet;
}) {
  const { lang, pack } = worker;
  const kinds = packs[pack].kinds.filter((k): k is BaseBody["kind"] => k !== "fix" && k !== "removal");
  const id = useId();
  const today = useToday();
  const refresh = useRefresh();
  const online = useOnline();
  const mark = useMark();
  const [form, setForm] = useState(() => formOf(preset, kinds[0] ?? "work"));
  const set = (patch: Partial<Form>) => setForm((was) => ({ ...was, ...patch }));
  // A tap on an employer's chip: on a day of platform work it picks or drops that platform, and elsewhere it picks the
  // one employer. Earnings typed before any platform was picked go to the first one.
  const pick = (key: string) => setForm((was) => {
    const employers = !severalAllowed(was) ? [key] : was.employers.includes(key) ? was.employers.filter((e) => e !== key) : [...was.employers, key];
    const early = was.employers.length === 0 && was.earned[""] !== undefined && was.earned[key] === undefined;
    return { ...was, employers, rate: null, ...(early ? { earned: { ...was.earned, [key]: was.earned[""] ?? "" } } : {}) };
  });
  // The latest preview, and the rate the card would use, from the last preview that sent no rate.
  const [{ preview, usual }, setPreviewed] = useState<{ preview: Preview | null; usual: Usual | null }>({ preview: null, usual: null });
  const employer = form.employers[0] ?? null;
  const usualRate = usual?.employer === employer ? usual.paise : null;
  const rate = rateToSend(form, usualRate);
  const items = itemsOf(form, today, rate);
  // A form with no employer picked can only be refused, so it asks nothing of the server until one is.
  const body = items === null || today === "" || form.employers.length === 0 ? null : JSON.stringify({ items });
  // A preview that failed asks again 3 seconds later.
  const [tries, setTries] = useState(0);
  // The card the form would make, asked for 300 ms after the last change.
  useEffect(() => {
    if (!sheet.open || body === null || !online) return;
    const controller = new AbortController();
    let retry: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      void cards.preview(body, controller.signal).then((response) => {
        if (controller.signal.aborted) return;
        if (response === null || (response.status !== 200 && response.status !== 422)) {
          setPreviewed((was) => ({ ...was,
            preview: { body, ok: false, problems: [], failed: true, ...(response === null ? { network: true as const } : {}) } }));
          retry = setTimeout(() => setTries((n) => n + 1), 3000);
          return;
        }
        const { text, draft, problems = [] } = response.data;
        const next: Preview = text !== undefined && draft !== undefined ? { body, ok: true, text, draft } : { body, ok: false, problems };
        const learnt = rate !== null ? null : next.ok ? { employer, paise: rateOf(next.draft) }
          : next.problems.some((p) => p.code === "rate_required") ? { employer, paise: null } : null;
        setPreviewed((was) => ({ preview: next, usual: learnt ?? was.usual }));
      });
    }, 300);
    return () => {
      clearTimeout(timer);
      clearTimeout(retry);
      controller.abort();
    };
  }, [body, sheet.open, rate, employer, tries, online]);
  const current = body === null ? null : preview;
  // With no network, the entry can be kept on the phone instead. The server checks its fields when the card is made.
  const offline = !online || (current?.ok === false && current.network === true);

  const problems = current?.ok === false ? current.problems : [];
  const filled: Record<string, boolean> = {
    employer: form.employers.length > 0 && (!form.employers.includes(NEW_EMPLOYER) || form.newName.trim() !== ""),
    date: true, to: form.range, rate: true,
    hours: form.hours.trim() !== "", amount: form.amount.trim() !== "",
  };
  // A field's problem shows once the worker has filled it. Problems with no field on the form show by the preview.
  const problemAt = (field: string) => (filled[field] ? problems.find((p) => p.field === field)?.code : undefined);
  // A platform's earnings problem: the card's items follow the order the platforms were picked, so item i is platform i.
  const earnedProblemAt = (i: number, key: string) =>
    ((form.earned[key] ?? "").trim() === "" ? undefined : problems.find((p) => p.field === "earned" && (p.item ?? 0) === i)?.code);
  const elsewhere = [...new Set(problems.filter((p) => p.field === undefined || !FORM_FIELDS.has(p.field)).map((p) => p.code))];
  const described = (field: string) => {
    const code = problemAt(field);
    return { "aria-invalid": code !== undefined, "aria-describedby": code === undefined ? undefined : `${id}${field}-problem` };
  };
  const noun = packs[pack].employerNoun[screenLang(lang)];
  const nameOf = (key: string) => (key === NEW_EMPLOYER ? form.newName.trim() || t(lang, "newEmployer") : employers.find((e) => e.id === key)?.name ?? "");
  const several = severalAllowed(form);
  const ready = current?.ok === true && current.body === body;

  // The card आगे made, kept after a save so its Undo can bring it back.
  const [card, setCard] = useState<Card | null>(preset.card ?? null);
  // The card the next one replaces, once the worker went back to the form from it. It is crossed when that one comes.
  const [replacing, setReplacing] = useState<Card | null>(null);
  const [crossed, setCrossed] = useState(false);
  const [making, setMaking] = useState(false);
  const [notMade, setNotMade] = useState<"notMade" | "offDemoFull" | null>(null);
  const [alreadySaved, setAlreadySaved] = useState(false);

  const make = async () => {
    if (!ready || making || body === null) return;
    setMaking(true);
    setNotMade(null);
    setAlreadySaved(false);
    // The server crosses the card this one replaces in the same step that makes it. An entry kept on the phone goes up
    // under its own key, so it makes one card however often it is sent.
    const extra = { ...(replacing ? { replaces: replacing.id } : {}), ...(preset.keptKey ? { clientKey: preset.keptKey } : {}) };
    const response = await cards.make(Object.keys(extra).length > 0 ? { ...(JSON.parse(body) as object), ...extra } : body);
    if (response?.status === 200 && response.data.card) {
      if (preset.keptKey) drop(outboxStore, preset.keptKey);
      setReplacing(null);
      setCrossed(false);
      setCard(response.data.card);
    } else if (response?.status === 409 && response.data.reason === "replaced_saved") {
      // The card this one replaced was saved meanwhile, so nothing new was made.
      setReplacing(null);
      setAlreadySaved(true);
      refresh();
    } else if (response?.status === 422) {
      // The record refused the card and says why: it changed since the preview, or 20 cards already wait.
      setPreviewed((was) => ({ ...was, preview: { body, ok: false, problems: response.data.problems ?? [] } }));
    } else if (response === null) {
      // The network went after the preview. Hand entry reads it as offline, so the entry can be kept on the phone, and
      // the preview asks again at once to find out whether the network is back.
      setPreviewed((was) => ({ ...was, preview: { body, ok: false, problems: [], failed: true, network: true } }));
      setTries((n) => n + 1);
    } else {
      setNotMade(response?.status === 503 ? "offDemoFull" : "notMade"); // 503 is a full demo (copies_full)
    }
    setMaking(false);
  };

  // With no network the entry stays on the phone and goes up when the network is back. Its fields are checked then.
  const [keepError, setKeepError] = useState<"full" | "no_storage" | null>(null);
  const canKeep = items !== null && body !== null && filled.employer === true;
  const keepOnPhone = () => {
    if (!canKeep || items === null) return;
    // The form's own input, as the worker filled it: one item for each platform picked. The server's validate reads it
    // when the card is made.
    const input = { items } as CardInput;
    const kept = mark === null ? ({ ok: false, reason: "no_storage" } as const) : keep(outboxStore, mark, input, new Date(), preset.keptKey);
    if (!kept.ok) {
      setKeepError(kept.reason);
      return;
    }
    setKeepError(null);
    setForm(formOf(preset, kinds[0] ?? "work"));
    setPreviewed({ preview: null, usual: null });
    sheet.onOpenChange(false);
    toast.add({ title: t(lang, "keptOnPhone"), type: "saved" });
    announceKept();
  };

  const cardClosed = (how: Closed, closed: Card) => {
    if (how === "saved") {
      sheet.onOpenChange(false);
      return;
    }
    // Back from the card leads to the form under it, and closing that leaves the card waiting.
    if (how === "dismissed") {
      if (sheet.open) setReplacing(closed);
      return;
    }
    // The cross and बदलें go back to the form, filled, and open it when the card came alone (from Undo or Home's banner).
    // A crossed card is already closed, so only बदलें leaves one for the next card to replace.
    setReplacing(how === "changed" ? closed : null);
    setCrossed(how === "crossed");
    if (!sheet.open) sheet.show(null);
  };

  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}
      onOpenChangeComplete={(open) => {
        // The card बदलें sent back stays the one the next card replaces, even after the form closes.
        if (open) return;
        setCrossed(false);
      }}>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <form className="dm-sheet-body" onSubmit={(event) => {
          event.preventDefault();
          if (offline) keepOnPhone();
          else void make();
        }}>
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title">{t(lang, crossed ? "whatsWrong" : "addByHand")}</DrawerTitle>
          <div className="dm-form dm-form-tight">
            {form.of === null && (
              <fieldset className="dm-field dm-rise" style={order(0)}>
                <legend className="label">{t(lang, "whatKind")}</legend>
                <div className="dm-seg dm-seg-stack">
                  {kinds.map((kind) => {
                    const Icon = KIND_ICONS[kind];
                    return (
                      <button key={kind} type="button" aria-pressed={form.kind === kind} className="dm-press"
                        onClick={() => set({ kind, employers: kind === "platform_day" ? form.employers : form.employers.slice(0, 1) })}>
                        <Icon className="dm-i size-[22px]" weight={form.kind === kind ? "fill" : "bold"} aria-hidden />
                        {t(lang, `kind_${kind}`)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}
            <fieldset className="dm-field dm-rise" style={order(1)}>
              <legend className="label">{t(lang, "whichEmployer", { noun })}</legend>
              {several && <p className="dm-tag">{t(lang, "gigPickSeveral")}</p>}
              <div className="dm-chips dm-chips-tight">
                {employers.map((employer, i) => (
                  <button key={employer.id} type="button" className="dm-chip dm-chip-sm dm-press" aria-pressed={form.employers.includes(employer.id)}
                    onClick={() => pick(employer.id)}>
                    <Tick on={form.employers.includes(employer.id)} />
                    <Monogram name={employer.name} tint={(i % 6) + 1} />
                    {employer.name}
                  </button>
                ))}
                <button type="button" className="dm-chip dm-chip-sm dm-chip-plain dm-press" aria-pressed={form.employers.includes(NEW_EMPLOYER)}
                  onClick={() => pick(NEW_EMPLOYER)}>
                  <Tick on={form.employers.includes(NEW_EMPLOYER)} />
                  <PlusIcon className="dm-i" weight="bold" aria-hidden />
                  {t(lang, "newEmployer")}
                </button>
              </div>
              {form.employers.includes(NEW_EMPLOYER) ? (
                <label className="dm-field">
                  <span className="label">{t(lang, "newName")}</span>
                  <input className="dm-input" autoComplete="off" value={form.newName} {...described("employer")}
                    onChange={(event) => set({ newName: event.target.value })} />
                </label>
              ) : null}
              <FieldProblem id={`${id}employer-problem`} code={problemAt("employer")} lang={lang} />
            </fieldset>
            <div className="dm-field dm-rise" style={order(2)}>
              <div className="dm-between">
                <label className="label" htmlFor={`${id}date`}>{t(lang, "date")}</label>
                {form.of === null && form.kind !== "payment" && form.kind !== "advance" && form.kind !== "deduction" && (
                  <button type="button" role="switch" aria-checked={form.range} className="dm-chip dm-chip-sm dm-chip-plain dm-press"
                    onClick={() => set({ range: !form.range, employers: form.range ? form.employers : form.employers.slice(0, 1) })}>
                    <Tick on={form.range} />
                    {t(lang, "severalDays")}
                  </button>
                )}
              </div>
              <div className="dm-quick">
                {today !== "" && [0, 1].map((back) => {
                  const day = addDays(today, -back);
                  const on = (form.date ?? today) === day;
                  return (
                    <button key={back} type="button" className="dm-chip dm-chip-sm dm-chip-plain dm-press" aria-pressed={on}
                      onClick={() => set({ date: back === 0 ? null : day })}>
                      <Tick on={on} />
                      {capital(whenPhrase(day, today, screenLang(lang), false))}
                    </button>
                  );
                })}
                <input id={`${id}date`} className="dm-input" type="date" max={today} value={form.date ?? today} {...described("date")}
                  onChange={(event) => set({ date: event.target.value || null })} />
              </div>
              <FieldProblem id={`${id}date-problem`} code={problemAt("date")} lang={lang} />
              {form.range && form.of === null && (
                <label className="dm-field">
                  <span className="label">{t(lang, "until")}</span>
                  <input className="dm-input" type="date" min={form.date ?? today} max={today} value={form.to} {...described("to")}
                    onChange={(event) => set({ to: event.target.value })} />
                  <FieldProblem id={`${id}to-problem`} code={problemAt("to")} lang={lang} />
                </label>
              )}
            </div>
            {form.kind === "work" ? (
              <>
                <fieldset className="dm-field dm-rise" style={order(3)}>
                  <legend className="label">{t(lang, "howMuch")}</legend>
                  <div className="dm-seg">
                    {(["full", "half", "hours"] as const).map((part) => (
                      <button key={part} type="button" className="dm-press" aria-pressed={form.part === part} onClick={() => set({ part })}>
                        <Tick on={form.part === part} />
                        {t(lang, part === "full" ? "fullDay" : part === "half" ? "halfDay" : "hours")}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className={`dm-rise ${form.part === "hours" ? "dm-row2" : ""}`} style={order(4)}>
                  {form.part === "hours" && (
                    <div className="dm-field">
                      <label className="dm-field">
                        <span className="label">{t(lang, "howManyHours")}</span>
                        <input className="dm-input" inputMode="decimal" autoComplete="off" value={form.hours} {...described("hours")}
                          onChange={(event) => set({ hours: event.target.value })} />
                      </label>
                      <FieldProblem id={`${id}hours-problem`} code={problemAt("hours")} lang={lang} />
                    </div>
                  )}
                  <div className="dm-field">
                    <label className="dm-field">
                      <span className="label">{t(lang, "rate")}</span>
                      <input className="dm-input" inputMode="decimal" autoComplete="off" {...described("rate")}
                        value={form.rate ?? (usualRate === null ? "" : rupeesText(usualRate))}
                        onChange={(event) => set({ rate: event.target.value })} />
                    </label>
                    <FieldProblem id={`${id}rate-problem`} code={problemAt("rate")} lang={lang} />
                  </div>
                </div>
              </>
            ) : form.kind === "platform_day" ? (
              <div className="dm-field dm-rise" style={order(3)}>
                {(form.employers.length === 0 ? [""] : form.employers).map((key, i, all) => {
                  const code = earnedProblemAt(i, key);
                  return (
                    <div key={key} className="dm-field">
                      <label className="dm-field">
                        <span className="label">{all.length > 1 ? t(lang, "gigEarnedFor", { name: nameOf(key) }) : t(lang, "earnings")}</span>
                        <input className="dm-input" inputMode="decimal" autoComplete="off" value={form.earned[key] ?? ""}
                          aria-invalid={code !== undefined} aria-describedby={code === undefined ? undefined : `${id}earned${i}-problem`}
                          onChange={(event) => set({ earned: { ...form.earned, [key]: event.target.value } })} />
                      </label>
                      <FieldProblem id={`${id}earned${i}-problem`} code={code} lang={lang} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="dm-field dm-rise" style={order(3)}>
                <label className="dm-field">
                  <span className="label">{t(lang, "amount")}</span>
                  <input className="dm-input" inputMode="decimal" autoComplete="off" value={form.amount} {...described("amount")}
                    onChange={(event) => set({ amount: event.target.value })} />
                </label>
                <FieldProblem id={`${id}amount-problem`} code={problemAt("amount")} lang={lang} />
              </div>
            )}
          </div>
          {/* The card's words and the button stay at the foot, so the button is always in reach however long the form is. */}
          <div className="dm-foot">
            {/* Until there is something to show, the box is visible to a screen reader only, so it doesn't take room from the form. */}
            <section className={offline || current !== null || elsewhere.length > 0 ? "dm-preview" : "sr-only"} aria-label={t(lang, "previewLabel")} aria-live="polite">
              {offline ? <p className="body dm-2">{t(lang, "offlinePreview")}</p>
                : current?.ok ? <p className="readback" lang={lang}>{current.text}</p>
                : current?.failed ? <p className="dm-problem" role="status">{t(lang, "previewFailed")}</p>
                : <p className="body dm-2">{t(lang, problems.length > 0 ? "previewFix" : "previewEmpty")}</p>}
              {elsewhere.map((code) => <FieldProblem key={code} id={`${id}${code}`} code={code} lang={lang} />)}
            </section>
            <button type="submit" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press"
              disabled={offline ? !canKeep : !ready || making}>
              {offline ? t(lang, "keepOnPhone") : t(lang, making ? "making" : "next")}
            </button>
            {keepError !== null && <p className="dm-problem" role="alert">{t(lang, keepError === "full" ? "keepFull" : "keepFailed")}</p>}
            {notMade !== null && <p className="dm-problem" role="alert">{t(lang, notMade)}</p>}
            {alreadySaved && <p className="dm-problem" role="alert">{t(lang, "dayAlreadySaved")}</p>}
          </div>
        </form>
      </DrawerContent>
      {card && <CardFlow key={card.id} card={card} lang={lang} employers={employers} onClosed={cardClosed} />}
    </Drawer>
  );
}
