import { connection } from "next/server";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { DocView } from "@/components/doc-view";
import { HisaabReply } from "@/components/hisaab-reply";
import { getDb } from "@/lib/db/client";
import { dateLabel, todayIST } from "@/lib/engine/dates";
import { screenLang, t } from "@/lib/i18n";
import "@/lib/i18n/all";
import { hisaabByToken, NOTE_MAX } from "@/lib/record/hisaab";
import "../../documents/[id]/document.css";

// The link is the whole permission, so it is kept out of search results and out of Referer headers.
export const metadata: Metadata = { title: "Daymark", robots: { index: false, follow: false }, referrer: "no-referrer" };

// What an employer opens from the WhatsApp link: the week's account as the worker made it, and two buttons. There is no
// sign-in and no worker session here: the page reads one hisaab by its token and writes nothing but the one answer.
// An unknown token and a malformed one read the same.
export default async function HisaabReplyPage({ params }: PageProps<"/h/[token]">): Promise<ReactElement> {
  await connection();
  const { token } = await params;
  const found = await hisaabByToken(await getDb(), token);
  if (!found) {
    return <main className="dm-home"><p className="body dm-2">{t("hi", "hisaabReplyGone")} / {t("en", "hisaabReplyGone")}</p></main>;
  }
  const lang = screenLang(found.lang);
  const { reply } = found;
  return (
    <main lang={lang} className="dm-home">
      <DocView model={found.model} lastReceipt={found.lastReceipt} />
      <section className="dm-stack" aria-labelledby="reply-title">
        <p id="reply-title" className="body dm-strong">{t(lang, "hisaabReplyIntro")}</p>
        {reply ? (
          <div className="dm-card dm-stack" role="status">
            <p className="body dm-strong">
              {t(lang, reply.verdict === "ok" ? "hisaabReplyWasOk" : "hisaabReplyWasWrong",
                { date: dateLabel(todayIST(new Date(reply.answeredAt)), lang) })}
            </p>
            {reply.note !== null && <p className="body" dir="auto">“{reply.note}”</p>}
            <p className="dm-tag">{t(lang, "hisaabReplyAlready")}</p>
          </div>
        ) : (
          <>
            <HisaabReply token={token} max={NOTE_MAX} words={{
              ok: t(lang, "hisaabReplyOk"), wrong: t(lang, "hisaabReplyWrong"), noteLabel: t(lang, "hisaabReplyNoteLabel"),
              send: t(lang, "hisaabReplySend"), sendNote: t(lang, "hisaabReplySendNote"), done: t(lang, "hisaabReplyDone"),
              already: t(lang, "hisaabReplyAlready"), failed: t(lang, "hisaabReplyFailed"),
              tooLong: t(lang, "hisaabReplyTooLong", { max: NOTE_MAX }),
            }} />
            <p className="dm-tag">{t(lang, "hisaabReplyNoAccount")}</p>
          </>
        )}
      </section>
    </main>
  );
}
