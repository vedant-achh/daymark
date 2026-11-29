import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { BackButton } from "@/components/navigation";
import { DeclarationReview, type DeclarationScreen } from "@/components/declaration-review";
import { TrustLine } from "@/components/trust-line";
import { getDb } from "@/lib/db/client";
import { dateLabel } from "@/lib/engine/dates";
import { languageOf } from "@/lib/engine/languages";
import { dayMonth, vouchPrintLine } from "@/lib/engine/vouch";
import { LOCALE, screenLang, t } from "@/lib/i18n";
import { readDeclarationReview } from "@/lib/record/declaration";
import { currentWorker } from "@/lib/session";
import "./declaration.css";

// The Self Declaration review (§6.5, §6.9): each employer's days from the record, the entries logged late, the warning and
// the button that makes the declaration. It reads the record and writes nothing. No review to show goes back to the pack.
export default async function DeclarationPage(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const seen = await readDeclarationReview(db, worker.id, new Date(), worker.lang);
  if (!seen) redirect("/board/pack");
  const { review, say } = seen;
  const { lang } = worker;
  const shown = screenLang(lang);

  const screen: DeclarationScreen = {
    lang, locale: LOCALE[shown], speech: languageOf(shown)?.speech ?? "en-IN", reviewHash: review.reviewHash, warning: say,
    // A language no native speaker has checked shows the checked Hindi and English warning under its own (§9).
    checkedWarnings: languageOf(shown)?.checked ? [] : [t("hi", "declWarning"), t("en", "declWarning")],
    reason: review.reason === null ? null : t(lang, "declReason", { reason: review.reason }),
    windowLabel: t(lang, "declWindowLabel"), total: review.total, unit: t(lang, "declDayUnit", { count: review.total }),
    employers: review.employers.map((e) => ({
      id: e.id, name: e.name, days: e.days, unit: t(lang, "declDayUnit", { count: e.days }),
      late: t(lang, "declLateDays", { count: e.lateDays }), phone: e.phone, noPhone: t(lang, "declNoPhone"), href: `/employer/${e.id}`,
      // The middle six digits stay hidden on screen. The document carries the whole number.
      coworkers: [
        e.coworkers.length === 0 ? "" : t(lang, "cowReviewLine", {
          list: e.coworkers.map((c) => (c.phone ? `${c.name} ${c.phone.slice(0, 2)}xxxxxx${c.phone.slice(-2)}` : t(lang, "cowReviewNoPhone", { name: c.name }))).join(", "),
        }),
        ...e.vouches.map((v) => vouchPrintLine(shown, v, dayMonth(v.at, shown))),
      ].filter((part) => part !== "").join("; ") || null,
    })),
    began: t(lang, "declBegan", {
      month: new Intl.DateTimeFormat(LOCALE[shown], { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(`${review.recordBegan}T00:00:00Z`)),
    }),
    lateSummary: t(lang, "declLate", { count: review.late.length }),
    late: review.late.map((l) => ({
      seq: l.seq, href: `/log?entry=${l.seq}`,
      label: t(lang, "declLateRow", { date: dateLabel(l.date, shown), employer: l.employer, count: l.lateByDays }),
    })),
    boardCalls: t(lang, "declBoardCalls"),
    words: { fix: t(lang, "declFix"), button: t(lang, "declButton"), changed: t(lang, "declChanged"), failed: t(lang, "notSaved") },
  };

  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/board/pack" />
        <h1 className="title">{t(lang, "declTitle")}</h1>
      </header>
      <main className="dm-home">
        <DeclarationReview screen={screen}>
          <TrustLine lang={lang} />
        </DeclarationReview>
      </main>
    </>
  );
}
