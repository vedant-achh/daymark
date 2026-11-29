import { packText } from "../i18n/board-pack.ts";
import { printText } from "../i18n/print.ts";
import { signText } from "../i18n/signers.ts";
import { type Answers, packFrame, type PackView, workDays } from "./board-pack.ts";
import { todayIST } from "./dates.ts";
import { type DocBlock, type DocDraft, type DocPage, receiptOf } from "./document.ts";
import { LOCALE } from "./languages.ts";
import { boardDays } from "./projections.ts";
import type { Lang, RecordView } from "./types.ts";

// What someone fills in by hand where the worker hasn't said.
export const BLANK = "________";

// "28 नवंबर 2026". The abbreviation sign is missing from the Anek subset, as in the record document.
export const dayLabel = (date: string, lang: Lang): string =>
  new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(Date.parse(`${date}T00:00:00Z`)).replaceAll("॰", "");

// The pages the chosen signer signs, written in `lang`: one for each employer named, or one for the union, the officer or
// the local body. No signer, or "no one", has none. The page names no union and promises nothing (§9).
export function signPages(pv: PackView, view: RecordView, answers: Answers, today: string, lang: Lang): DocPage[] {
  const { signer, pack } = pv;
  if (!signer || signer.kind === "none") return [];
  const s = (key: Parameters<typeof signText>[1], vars?: Record<string, string | number>) => signText(lang, key, vars);
  const said = (id: string): string => answers[id] ?? BLANK;
  const { from, to } = boardDays(view, today);
  const days = workDays(view, from, to);
  const headingKey = pack.signHeadings[signer.kind];
  const heading = packText(lang, headingKey ?? pack.title);

  const worker: DocBlock = { kind: "fields", rows: [
    { label: packText(lang, "packField_name"), value: view.worker.name, tag: "record" },
    { label: packText(lang, "packField_fatherName"), value: said("fatherName"), ...(answers.fatherName ? { tag: "said" as const } : {}) },
    { label: packText(lang, "packField_presentAddress"), value: said("presentAddress"), ...(answers.presentAddress ? { tag: "said" as const } : {}) },
    { label: packText(lang, "packField_post"), value: said("post"), ...(answers.post ? { tag: "said" as const } : {}) },
  ] };
  const table = (): DocBlock => ({
    kind: "table", columns: [s("signColEmployer"), s("signColPhone"), s("signColSite"), s("signColDays")],
    rows: pv.employers.map((e) => [e.name, e.phone ?? "", e.site ?? "", String(e.days)]),
  });

  switch (signer.kind) {
    case "employer":
      return signer.ids.flatMap((id): DocPage[] => {
        const employer = pv.employers.find((e) => e.id === id);
        const dates = [...(days.get(id) ?? [])].sort(([a], [b]) => a.localeCompare(b));
        const first = dates.at(0);
        const last = dates.at(-1);
        if (!employer || !first || !last) return [];
        return [{ lang, heading: `${heading}: ${employer.name}`, blocks: [
          { kind: "text", text: s("signEmployerSentence", {
            name: view.worker.name, father: said("fatherName"), address: said("presentAddress"), post: said("post"),
            from: dayLabel(first[0], lang), to: dayLabel(last[0], lang) }) },
          { kind: "table", columns: [s("signColDate"), s("signColPart")],
            rows: dates.map(([date, part]) => [dayLabel(date, lang), s(part === "full" ? "signPartFull" : "signPartHalf")]) },
          { kind: "sign", lines: [s("signLineEmployer"), s("signLineReg"), s("signLineAddress"), s("signLineStamp")] },
        ] }];
      });
    case "union":
      return [{ lang, heading, blocks: [
        worker, { kind: "text", text: s("signUnionIntro") }, table(),
        { kind: "sign", lines: [s("signLineMember"), s("signLineStatement"), s("signLineUnion"), s("signLineUnionSigner"),
          s("signLineDate"), s("signLineSeal")] },
      ] }];
    case "officer":
    case "local_body":
      return [{ lang, heading, blocks: [
        worker, { kind: "text", text: s("signOfficerIntro") }, table(),
        { kind: "sign", lines: [s("signLineSignerName"), s("signLinePost"), s("signLineStamp")] },
      ] }];
  }
}

// The document for the chosen signer, or null when there's no page to make. The pages are in the office's language and the
// title and share line in the worker's.
export function signDocument(pv: PackView, view: RecordView, answers: Answers, now: Date, lang: Lang): DocDraft | null {
  const { signer, pack } = pv;
  const pages = signPages(pv, view, answers, todayIST(now), pack.officeLang);
  if (!signer || signer.kind === "none" || pages.length === 0) return null;
  const labelKey = signer.kind === "employer" ? null : pack.signerLabels[signer.kind];
  const names = signer.kind === "employer"
    ? signer.ids.flatMap((id) => pv.employers.find((e) => e.id === id)?.name ?? []).join(", ")
    : packText(lang, labelKey ?? pack.title);
  const frame = packFrame(pack, pack.officeLang);
  return {
    kind: "board_sign", lang, title: signText(lang, "signDocTitle", { names }), coversFrom: pv.window.from, coversTo: pv.window.to,
    lastReceipt: receiptOf(view),
    model: { asOf: frame.asOf, note: frame.note, pages, footer: printText(pack.officeLang, "printFooter"),
      share: signText(lang, "signShare", { names }) },
  };
}
