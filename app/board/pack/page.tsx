import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { BoardPack, type PackRowDto, type PackScreen } from "@/components/board-pack";
import { BackButton } from "@/components/navigation";
import { TrustLine } from "@/components/trust-line";
import { getDb } from "@/lib/db/client";
import { fieldText, PERM_FIELDS } from "@/lib/engine/board-pack";
import { BOARD_NEED } from "@/lib/engine/projections";
import { type MessageKey, screenLang, t } from "@/lib/i18n";
import { ANSWERABLE, YES_NO } from "@/lib/packs/board";
import { readPack } from "@/lib/record/pack-answers";
import { currentWorker } from "@/lib/session";
import "./pack.css";

const SECTIONS = [
  { id: "work", title: "packSecWork" }, { id: "personal", title: "packSecPersonal" }, { id: "other", title: "packSecOther" },
] as const;
const STATES = { ready: "packStateReady", needs: "packStateNeeds", not_needed: "packStateNotNeeded", locked: "packStateLocked" } as const;
const TAGS = { record: "printTagRecord", said: "printTagSaid", portal: "printTagPortal" } as const;
const PERM_LABELS = {
  permVillage: "signVillage", permPostOffice: "signPostOffice", permPoliceStation: "signPoliceStation",
  permTehsil: "signTehsil", permDistrict: "signDistrict", permState: "signState",
} as const satisfies Record<(typeof PERM_FIELDS)[number], MessageKey>;

// The Board pack (§6.5): the Delhi copy sheet for the e-District form, its four parts and what to bring. It reads the
// record and the worker's answers and writes nothing. A worker with no pack for their state or work has none to open.
export default async function BoardPackPage(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const seen = await readPack(db, worker.id, new Date());
  if (!seen) notFound();
  const { pack: pv, answers } = seen;
  const { lang } = worker;
  const { pack } = pv;
  const shown = screenLang(lang);

  const rows: PackRowDto[] = pack.fields.map((spec, i): PackRowDto => {
    const field = pv.fields[i];
    if (!field) throw new Error(`BoardPackPage: no value for field ${spec.id}`);
    const needsEmployer = spec.id === "employerAddress" || spec.id === "employerPhone";
    return {
      id: spec.id, label: t(lang, spec.label), text: field.missing ? t(lang, "packMissing") : fieldText(field, shown),
      tag: field.missing ? null : t(lang, TAGS[field.source]), source: field.source, missing: field.missing,
      editable: ANSWERABLE.includes(spec.id) && (field.missing || field.source === "said") && (!needsEmployer || pv.lastEmployer !== null),
      kind: (YES_NO as readonly string[]).includes(spec.id) ? "yesno" : spec.id === "dob" ? "date" : spec.id === "employerPhone" ? "phone" : "text",
      value: field.source === "said" ? field.value : null,
    };
  });

  const screen: PackScreen = {
    lang, hasKey: Boolean(process.env.ELEVENLABS_API_KEY),
    count: t(lang, "boardCount", { count: pv.days, need: BOARD_NEED }),
    left: pv.days < BOARD_NEED ? t(lang, "packLeft", { n: BOARD_NEED - pv.days }) : null,
    progress: t(lang, "packProgress", { filled: pv.filled, total: pv.fillable }),
    asOf: pack.asOf ? t(lang, pack.asOf) : pack.note ? t(lang, pack.note) : "",
    trust: t(lang, "packTrust"),
    parts: pv.parts.map(({ id, state }, i) => ({
      id, n: i + 1, label: t(lang, pack.partLabels[id] ?? pack.title), locked: state === "locked",
      state: id === "sheet" ? `${pv.filled} / ${pv.fillable}` : t(lang, STATES[state]),
    })),
    sections: SECTIONS.map(({ id, title }) => ({ id, title: t(lang, title), rows: rows.filter((_, i) => pack.fields[i]?.section === id) })),
    next: pv.next, bring: t(lang, pack.bring), go: t(lang, pack.go),
    // A tel: link takes digits and + only (S10).
    help: pack.help.map(({ label, number }) => ({ label: t(lang, label), number, href: `tel:${number.replace(/[^\d+]/g, "")}` })),
    words: { yes: t(lang, "packYes"), no: t(lang, "packNo"), save: t(lang, "save"), saved: t(lang, "saved"),
      notSaved: t(lang, "notSaved"), numberRefused: t(lang, "packNumberRefused"), talk: t(lang, "packTalk"),
      make: t(lang, "packMake"), failed: t(lang, "notSaved") },
    // The parts besides the sheet that PDF makes: a signer who signs, and an affidavit that is ready.
    extras: pv.parts.flatMap(({ id, state }) => (state === "ready" && (id === "sign" || id === "affidavit") ? [id] : [])),
    sign: {
      employers: pack.signers.includes("employer") ? pv.employers.map((e) => ({ id: e.id, label: t(lang, "signEmployerDays", { name: e.name, count: e.days }) })) : [],
      others: pack.signers.flatMap((kind) => (kind === "employer" ? [] : [{ kind, label: t(lang, pack.signerLabels[kind] ?? pack.title) }])),
      current: pv.signer, reason: pv.noSignReason ?? "",
      words: { title: t(lang, "signTitle"), none: t(lang, "signNone"), why: t(lang, "signWhy"),
        reasons: [t(lang, "signReasonRefused"), t(lang, "signReasonMissing")], own: t(lang, "signReasonOwn"),
        unionHint: t(lang, "signUnionHint"), next: t(lang, "signNext"), save: t(lang, "save"), saved: t(lang, "saved"),
        notSaved: t(lang, "notSaved"), numberRefused: t(lang, "packNumberRefused"), needPick: t(lang, "signNeedPick"),
        needReason: t(lang, "signNeedReason") },
    },
    age: {
      has: answers.hasAgePapers === "yes" || answers.hasAgePapers === "no" ? answers.hasAgePapers : null,
      fields: PERM_FIELDS.map((id) => ({ id, label: t(lang, PERM_LABELS[id]), value: answers[id] ?? "" })),
      words: { title: t(lang, "signAgeTitle"), yes: t(lang, "packYes"), no: t(lang, "packNo"), intro: t(lang, "signPermIntro"),
        save: t(lang, "save"), saved: t(lang, "saved"), notSaved: t(lang, "notSaved"), numberRefused: t(lang, "packNumberRefused"),
        needAll: t(lang, "signAgeNeedAll") },
    },
  };

  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/board" />
        <h1 className="title">{t(lang, pack.title)}</h1>
      </header>
      <main className="dm-home">
        <BoardPack screen={screen} />
        <TrustLine lang={lang} line="packStays" />
      </main>
    </>
  );
}
