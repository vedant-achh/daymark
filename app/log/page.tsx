import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { Monogram } from "@/components/employer-chip";
import { FieldSelect } from "@/components/field-select";
import { EntrySheet, type EntryView } from "@/components/entry-sheet";
import { LedgerRow, removedLine } from "@/components/ledger-row";
import { getDb } from "@/lib/db/client";
import { dateLabel, todayIST } from "@/lib/engine/dates";
import { sha256Hex } from "@/lib/engine/hash";
import { carried, filterLog, type LogFilter, type LogRow } from "@/lib/engine/projections";
import { sentence } from "@/lib/engine/readback";
import type { BaseBody, Entry, RecordView } from "@/lib/engine/types";
import { isStorable } from "@/lib/engine/validate";
import { LOCALE, screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";
import { currentWorker, recordOf } from "@/lib/session";

type Params = Record<string, string | string[] | undefined>;

const Q_MAX = 80;
const CONTROL = /[\p{Cc}\p{Bidi_Control}]/u;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

// The address is the visitor's to change, so each filter counts only when it is one of this worker's own values.
function filterOf(params: Params, record: RecordView, kinds: BaseBody["kind"][], months: string[]): LogFilter {
  const employer = one(params.employer);
  const kind = one(params.kind);
  const month = one(params.month);
  const q = one(params.q)?.trim();
  return {
    employerId: record.employers.find((e) => e.id === employer)?.id,
    kind: kinds.find((k) => k === kind),
    month: month !== undefined && months.includes(month) ? month : undefined,
    q: q && q.length <= Q_MAX && isStorable(q) && !CONTROL.test(q) ? q : undefined,
  };
}

function hrefOf(f: LogFilter, entry?: number): string {
  const params = new URLSearchParams();
  if (f.employerId) params.set("employer", f.employerId);
  if (f.kind) params.set("kind", f.kind);
  if (f.month) params.set("month", f.month);
  if (f.q) params.set("q", f.q);
  if (entry !== undefined) params.set("entry", String(entry));
  const query = params.toString();
  return query === "" ? "/log" : `/log?${query}`;
}

// Rows of one date, in the order filterLog gives them, newest first.
function byDate(rows: LogRow[]): { date: string; rows: LogRow[] }[] {
  const groups: { date: string; rows: LogRow[] }[] = [];
  for (const row of rows) {
    const last = groups.at(-1);
    if (last?.date === row.body.date) last.rows.push(row);
    else groups.push({ date: row.body.date, rows: [row] });
  }
  return groups;
}

// A filter in force: a chip or a kind with a tick, styled as a pressed chip. The address says which.
const CHIP = "dm-chip dm-press aria-[current=true]:border-2 aria-[current=true]:border-signal aria-[current=true]:bg-signal-soft";

export default async function Log({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const [record, params] = await Promise.all([recordOf(db, worker), searchParams]);
  const { lang } = worker;
  const screen = screenLang(lang);
  const now = new Date();
  const today = todayIST(now);
  const hasKey = Boolean(process.env.ELEVENLABS_API_KEY);
  const kinds = packs[worker.pack].kinds.filter((k): k is BaseBody["kind"] => k !== "fix" && k !== "removal");
  const all = filterLog(record, {});
  const months = [...new Set(all.map((row) => row.body.date.slice(0, 7)))].sort().reverse();
  const filter = filterOf(params, record, kinds, months);
  const rows = filterLog(record, filter);
  const noun = packs[worker.pack].employerNoun[screen];

  // Tints follow the order employers were added, so each keeps its colour.
  const employers = new Map(record.employers.map((employer, i) => [employer.id, { employer, tint: (i % 6) + 1 }]));
  const employerOf = (id: string) => {
    const found = employers.get(id);
    if (!found) throw new Error(`Log: the record names employer ${id}, which the worker doesn't have`);
    return found;
  };

  // When an entry was saved, in India's time, as "27 नवंबर, शाम 7:04".
  const day = new Intl.DateTimeFormat(LOCALE[screen], { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const time = new Intl.DateTimeFormat(LOCALE[screen],
    { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata", ...(screen === "hi" ? { dayPeriod: "long" } : {}) });
  const savedAt = (entry: Entry) => `${day.format(Date.parse(entry.confirmedAt))}, ${time.format(Date.parse(entry.confirmedAt))}`;
  const monthName = new Intl.DateTimeFormat(LOCALE[screen], { month: "long", year: "numeric", timeZone: "UTC" });

  // An entry's versions, oldest first: the entry each fix replaced, back to the first.
  const bySeq = new Map(record.entries.map((entry) => [entry.seq, entry]));
  const chainOf = (entry: Entry): Entry[] => {
    const before = entry.body.kind === "fix" ? bySeq.get(entry.body.of) : undefined;
    return before ? [...chainOf(before), entry] : [entry];
  };
  // Photos belong to the entry's first version, so a fix keeps them (lib/photos.ts). The browser reads them, not the server.
  const rootOf = (entry: Entry): number => chainOf(entry)[0]?.seq ?? entry.seq;
  const mark = sha256Hex(worker.id).slice(0, 12);
  const versionOf = (entry: Entry) => {
    const body = carried(entry.body);
    const text = body ? sentence(body, record, now, lang)
      : entry.body.kind === "removal" ? removedLine(entry.body.reason, lang) : "";
    return { receipt: entry.hash.slice(0, 8), text, savedAt: savedAt(entry) };
  };
  // A fixed row opens the entry that stands for it now, at the end of its fixes.
  const rowOf = new Map(all.map((row) => [row.entry.seq, row]));
  const latest = (row: LogRow): LogRow => {
    const next = row.fixedBy === undefined ? undefined : rowOf.get(row.fixedBy);
    return next ? latest(next) : row;
  };
  // Only the open entry's sheet is worked out, and only it goes to the browser.
  const viewOf = (row: LogRow): EntryView => {
    const { entry } = row;
    const removal = row.state === "removed"
      ? record.entries.findLast((e) => e.body.kind === "removal" && e.body.of === entry.seq) : undefined;
    const agent = entry.source === "agent";
    return {
      seq: entry.seq, sentence: sentence(row.body, record, now, lang), savedAt: savedAt(entry), receipt: entry.hash.slice(0, 8),
      source: entry.source, transcript: agent ? entry.transcript : null, conversationId: agent ? entry.conversationId : null,
      lateByDays: entry.lateByDays, label: row.state === "removed" ? removedLine(row.removedReason ?? "", lang) : null,
      history: [...chainOf(entry), ...(removal ? [removal] : [])].map(versionOf),
      fixOf: row.state === "in_effect" ? { seq: entry.seq, body: entry.body } : null,
      photo: { root: rootOf(entry), date: row.body.date, employerId: row.body.employerId },
    };
  };
  const asked = one(params.entry);
  const target = asked !== undefined && /^\d{1,9}$/.test(asked) ? rowOf.get(Number(asked)) : undefined;

  return (
    <main className="flex flex-col gap-6">
      <header className="dm-row-h">
        <Link href="/" className="dm-btn dm-btn-quiet dm-press px-3" aria-label={t(lang, "back")}>
          <ArrowLeftIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
        </Link>
        <h1 className="title">{t(lang, "log")}</h1>
      </header>
      <EntrySheet worker={{ lang, pack: worker.pack }} mark={mark} employers={record.employers.map(({ id, name }) => ({ id, name }))}
        open={target ? viewOf(latest(target)) : null}>
        {all.length === 0 ? (
          <p className="body dm-2">{t(lang, hasKey ? "noEntries" : "noEntriesNoKey")}</p>
        ) : (
          <>
            <div className="dm-stack">
              {record.employers.length > 0 && (
                <div role="group" aria-label={t(lang, "whichEmployer", { noun })} className="dm-chips">
                  {record.employers.map((employer) => {
                    const on = filter.employerId === employer.id;
                    return (
                      <Link key={employer.id} href={hrefOf({ ...filter, employerId: on ? undefined : employer.id })} prefetch={false}
                        aria-current={on ? "true" : undefined} className={CHIP}>
                        {on && <CheckIcon className="dm-chip-tick" weight="bold" aria-hidden />}
                        <Monogram name={employer.name} tint={employerOf(employer.id).tint} />
                        {employer.name}
                      </Link>
                    );
                  })}
                </div>
              )}
              <div role="group" aria-label={t(lang, "logKinds")} className="dm-chips">
                {[undefined, ...kinds].map((kind) => {
                  const on = filter.kind === kind;
                  return (
                    <Link key={kind ?? "all"} href={hrefOf({ ...filter, kind })} prefetch={false}
                      aria-current={on ? "true" : undefined} className={`${CHIP} dm-chip-plain`}>
                      {on && <CheckIcon className="dm-chip-tick" weight="bold" aria-hidden />}
                      {kind === undefined ? t(lang, "all") : t(lang, `kind_${kind}`)}
                    </Link>
                  );
                })}
              </div>
              {/* Keyed by the filters, so a change from anywhere else shows in the fields. */}
              <Form key={`${filter.month}|${filter.q}`} action="/log" prefetch={false} className="dm-stack">
                {filter.employerId && <input type="hidden" name="employer" value={filter.employerId} />}
                {filter.kind && <input type="hidden" name="kind" value={filter.kind} />}
                <label className="dm-field">
                  <span className="label">{t(lang, "month")}</span>
                  <FieldSelect name="month" defaultValue={filter.month ?? ""} options={[
                    { value: "", label: t(lang, "allMonths") },
                    ...months.map((month) => ({ value: month, label: monthName.format(Date.parse(`${month}-01T00:00:00Z`)) })),
                  ]} />
                </label>
                <label className="dm-field">
                  <span className="label">{t(lang, "search")}</span>
                  <input type="search" name="q" defaultValue={filter.q ?? ""} maxLength={Q_MAX} autoComplete="off" className="dm-input" />
                </label>
                <button type="submit" className="dm-btn dm-btn-secondary dm-press dm-self-start">
                  <MagnifyingGlassIcon className="dm-i" weight="bold" aria-hidden />
                  {t(lang, "show")}
                </button>
              </Form>
            </div>
            {rows.length === 0 ? (
              <p className="body dm-2">{t(lang, "noMatch")}</p>
            ) : (
              byDate(rows).map((group) => (
                <div key={group.date} className="dm-stack gap-2">
                  {/* Outside the list, whose overflow would hold it. */}
                  <h2 id={`day-${group.date}`} className="label dm-2 sticky top-[env(safe-area-inset-top)] z-[1] bg-canvas py-2">
                    {dateLabel(group.date, screen)}
                  </h2>
                  <ul className="dm-list" aria-labelledby={`day-${group.date}`}>
                    {group.rows.map((row) => {
                      const { employer, tint } = employerOf(row.body.employerId);
                      const opens = latest(row).entry.seq;
                      return (
                        <LedgerRow key={row.entry.seq} row={row} employer={employer} tint={tint} today={today} lang={lang}
                          entry={{ seq: opens, href: hrefOf(filter, opens) }}
                          photos={row.state === "in_effect" ? { mark, root: rootOf(row.entry) } : undefined} />
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
          </>
        )}
      </EntrySheet>
    </main>
  );
}
