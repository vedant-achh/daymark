import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CasePhotos } from "@/components/case-photos";
import { DocActions } from "@/components/doc-actions";
import { DocView } from "@/components/doc-view";
import { getDb } from "@/lib/db/client";
import { sha256Hex } from "@/lib/engine/hash";
import { t } from "@/lib/i18n";
import { getDocument } from "@/lib/record/documents";
import { currentWorker, employersOf } from "@/lib/session";
import "./document.css";

// A saved document at A4. It reads the stored model and nothing else, so it never changes after it's made. A missing
// id and another worker's id both answer 404.
export default async function DocumentPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ print?: string | string[] }>;
}) {
  await connection();
  const { id } = await params;
  const { print } = await searchParams;
  const db = await getDb();
  const worker = await currentWorker(db);
  const doc = await getDocument(db, worker.id, id);
  if (!doc) notFound();
  const { lang } = worker;
  // A case summary names its employer only in its title, so the employer is the one whose title it would have today.
  const employer = doc.kind === "case"
    ? (await employersOf(db, worker.id)).find((e) => t(doc.lang, "caseDocTitle", { employer: e.name }) === doc.title) : undefined;
  return (
    <>
      <header className="dm-between dm-doc-bar">
        <Link href="/" className="dm-btn dm-btn-quiet dm-press">
          <ArrowLeftIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
          {t(lang, "back")}
        </Link>
      </header>
      <main>
        <DocView model={doc.model} lastReceipt={doc.lastReceipt} />
        {employer && <CasePhotos lang={doc.lang} mark={sha256Hex(worker.id).slice(0, 12)} employerId={employer.id} employerName={employer.name} />}
        <DocActions title={doc.title} text={doc.model.share} autoPrint={print === "1"}
          labels={{ save: t(lang, "printSave"), send: t(lang, "printSend"), hint: t(lang, "printSaveHint"),
            copied: t(lang, "printCopied"), failed: t(lang, "notSent") }} />
      </main>
    </>
  );
}
