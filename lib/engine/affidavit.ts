import { printText } from "../i18n/print.ts";
import { signText } from "../i18n/signers.ts";
import { type Answers, packFrame, type PackView, wholeYears } from "./board-pack.ts";
import { type DocDraft, receiptOf } from "./document.ts";
import { BLANK } from "./sign-pages.ts";
import type { Lang, RecordView } from "./types.ts";

// The age affidavit draft (§5.3 part 4): for a worker with no school or birth paper, to be sworn before a notary, a
// magistrate or the SDM. Each address part sits in its own slot, and what the worker hasn't said stays a blank to fill by
// hand. The age is counted in whole years from the date of birth on the record. The page is in the office's language; the
// title and share line are in `lang`.
export function affidavitDocument(pv: PackView, view: RecordView, answers: Answers, today: string, lang: Lang): DocDraft {
  const { pack } = pv;
  const dob = view.worker.dob;
  const said = (id: string): string => answers[id] ?? BLANK;
  const page = pack.officeLang;
  const s = (key: Parameters<typeof signText>[1], vars?: Record<string, string | number>) => signText(page, key, vars);
  const frame = packFrame(pack, page);
  return {
    kind: "board_affidavit", lang, title: signText(lang, "signAffTitle"), coversFrom: null, coversTo: null,
    lastReceipt: receiptOf(view),
    model: {
      asOf: frame.asOf, note: frame.note,
      pages: [{ lang: page, heading: s("signAffTitle"), blocks: [
        { kind: "text", text: s("signAffBody", {
          name: view.worker.name, father: said("fatherName"), village: said("permVillage"), postOffice: said("permPostOffice"),
          policeStation: said("permPoliceStation"), tehsil: said("permTehsil"), district: said("permDistrict"),
          state: said("permState"), age: dob === null ? BLANK : wholeYears(dob, today) }) },
        { kind: "text", text: s("signAffTrue") },
        { kind: "sign", lines: [s("signAffPlace"), s("signLineDate"), s("signAffSign")] },
        { kind: "text", text: s("signAffNote") },
      ] }],
      footer: printText(page, "printFooter"), share: signText(lang, "signAffShare"),
    },
  };
}
