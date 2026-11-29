import { connection } from "next/server";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { VouchReply } from "@/components/vouch-reply";
import { getDb } from "@/lib/db/client";
import { dateLabel, todayIST } from "@/lib/engine/dates";
import { screenLang, t } from "@/lib/i18n";
import "@/lib/i18n/all";
import { vouchByToken } from "@/lib/record/vouch";

// The link is the whole permission, so it is kept out of search results and out of Referer headers.
export const metadata: Metadata = { title: "Daymark", robots: { index: false, follow: false }, referrer: "no-referrer" };

// What a co-worker opens from the WhatsApp link: the days the worker says they worked, and two buttons. There is no sign-in
// and no worker session here: the page reads one link by its token and writes nothing but the one answer. An unknown token
// and a malformed one read the same.
export default async function VouchPage({ params }: PageProps<"/v/[token]">): Promise<ReactElement> {
  await connection();
  const { token } = await params;
  const found = await vouchByToken(await getDb(), token);
  if (!found) {
    return <main className="dm-home"><p className="body dm-2">{t("hi", "vouchGone")} / {t("en", "vouchGone")}</p></main>;
  }
  const lang = screenLang(found.lang);
  const { answer, workerName: worker, employerName: employer } = found;
  return (
    <main lang={lang} className="dm-home">
      <section className="dm-stack" aria-labelledby="vouch-days">
        <p className="body dm-strong">{t(lang, "vouchPageIntro", { worker, employer })}</p>
        <h1 className="label dm-2" id="vouch-days">{t(lang, "vouchPageDays", { count: found.days.length })}</h1>
        <ul className="dm-chips" aria-labelledby="vouch-days">
          {found.days.map((day) => <li key={day} className="dm-tag">{dateLabel(day, lang)}</li>)}
        </ul>
      </section>
      <section className="dm-stack" aria-labelledby="vouch-ask">
        <p id="vouch-ask" className="body dm-strong">{t(lang, "vouchPageAsk", { worker })}</p>
        {answer ? (
          <div className="dm-card dm-stack" role="status">
            <p className="body dm-strong">
              {t(lang, answer.verdict === "yes" ? "vouchWasYes" : "vouchWasNo", { name: answer.name, date: dateLabel(todayIST(new Date(answer.at)), lang) })}
            </p>
            <p className="dm-tag">{t(lang, "vouchAlready")}</p>
          </div>
        ) : (
          <>
            <VouchReply token={token} words={{
              yes: t(lang, "vouchYes"), no: t(lang, "vouchNo"), yourName: t(lang, "vouchYourName"), phoneLabel: t(lang, "vouchPhone4Label"),
              noId: t(lang, "vouchNoId"), send: t(lang, "vouchSend"), sendNote: t(lang, "vouchSendNote"), done: t(lang, "vouchDone"),
              already: t(lang, "vouchAlready"), failed: t(lang, "notSaved"), needName: t(lang, "vouchNeedName"), badPhone: t(lang, "vouchBadPhone"),
            }} />
            <p className="dm-tag">{t(lang, "vouchNoAccount")}</p>
          </>
        )}
      </section>
    </main>
  );
}
