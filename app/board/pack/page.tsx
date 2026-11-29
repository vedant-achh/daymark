import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { BoardPack, type PackRowDto, type PackScreen } from "@/components/board-pack";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { fieldText } from "@/lib/engine/board-pack";
import { BOARD_NEED } from "@/lib/engine/projections";
import { screenLang, t } from "@/lib/i18n";
import { ANSWERABLE, YES_NO } from "@/lib/packs/board";
import { readBoardPack } from "@/lib/record/pack-answers";
import { currentWorker } from "@/lib/session";
import "./pack.css";

const SECTIONS = [
  { id: "work", title: "packSecWork" }, { id: "personal", title: "packSecPersonal" }, { id: "other", title: "packSecOther" },
] as const;
const STATES = { ready: "packStateReady", needs: "packStateNeeds", not_needed: "packStateNotNeeded", locked: "packStateLocked" } as const;
const TAGS = { record: "printTagRecord", said: "printTagSaid", portal: "printTagPortal" } as const;

// The Board pack (§6.5): the Delhi copy sheet for the e-District form, its four parts and what to bring. It reads the
// record and the worker's answers and writes nothing. A worker with no pack for their state or work has none to open.
export default async function BoardPackPage(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const pv = await readBoardPack(db, worker.id, new Date());
  if (!pv) notFound();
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
  };

  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/board" />
        <h1 className="title">{t(lang, pack.title)}</h1>
      </header>
      <main className="dm-home">
        <BoardPack screen={screen} />
      </main>
    </>
  );
}
