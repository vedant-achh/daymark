import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { BellRingingIcon } from "@phosphor-icons/react/dist/ssr/BellRinging";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { LockSimpleIcon } from "@phosphor-icons/react/dist/ssr/LockSimple";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { PhoneCallIcon } from "@phosphor-icons/react/dist/ssr/PhoneCall";
import { UsersThreeIcon } from "@phosphor-icons/react/dist/ssr/UsersThree";
import Link from "next/link";
import { connection } from "next/server";
import type { CSSProperties, ReactElement } from "react";
import { AnimatedNumber } from "@/components/about/animated-number";
import { SmoothScroll } from "@/components/about/smooth-scroll";
import { TextEffect } from "@/components/about/text-effect";
import { TextPath } from "@/components/about/text-path";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { todayIST } from "@/lib/engine/dates";
import { LANGUAGES } from "@/lib/engine/languages";
import { BOARD_NEED, boardDays } from "@/lib/engine/projections";
import { LOCALE, t } from "@/lib/i18n";
import { FIRST_PREV_HASH, getWorker, readRecord } from "@/lib/record/read";
import { currentWorker } from "@/lib/session";
import "./about.css";

// The spoken line's path, in the 400 by 440 box TextPath draws for. It starts at the mic and ends at the tick.
const SAY_PATH = "M70 56 C70 140 330 120 330 220 S70 310 70 384";

// Ninety marks, one for each day the board asks for. The first `on` are solid.
function DayMarks({ on }: { on: number }): ReactElement {
  return (
    <ol className="about-marks" aria-hidden>
      {Array.from({ length: BOARD_NEED }, (_, i) => (
        <li key={i} className="about-mark" data-on={i < on ? "" : undefined} style={{ "--i": i } as CSSProperties} />
      ))}
    </ol>
  );
}

// About: the story in six sections, for people who haven't met the app. The figures are Ramesh's real record's and the
// real language list's. It is written in Hindi or English; for any other worker it reads in English and says so.
export default async function About(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const [worker, ramesh] = await Promise.all([currentWorker(db), getWorker(db, "ramesh")]);
  if (!ramesh) throw new Error("About: the ramesh demo worker is missing");
  const lang = worker.lang === "hi" ? "hi" : "en";
  const locale = LOCALE[lang];
  const record = await readRecord(db, ramesh.id);
  const { count } = boardDays(record, todayIST(new Date()));
  const receipts = record.entries.slice(-3);

  const checked = LANGUAGES.filter((l) => l.checked);
  const chat = LANGUAGES.filter((l) => l.voice === "chat").length;
  const names = new Intl.ListFormat(locale, { style: "long", type: "conjunction" })
    .format(checked.map((l) => (lang === "hi" ? l.name : l.english)));

  return (
    <SmoothScroll>
      <div className="about" lang={lang}>
        <header className="about-top">
          <BackButton lang={lang} parent="/" />
          <p className="label dm-2">{t(lang, "aboutTitle")}</p>
        </header>
        <main>
          <section className="about-sec" aria-labelledby="about-no-record">
            <h1 className="about-h about-h-xl" id="about-no-record"><TextEffect text={t(lang, "aboutNoRecordTitle")} /></h1>
            <p className="about-lead">{t(lang, "aboutNoRecordBody")}</p>
            <DayMarks on={0} />
            <p className="about-caption">{t(lang, "aboutNoRecordCaption")}</p>
          </section>

          <section className="about-sec about-split" aria-labelledby="about-say">
            <div className="about-copy">
              <h2 className="about-h" id="about-say"><TextEffect text={t(lang, "aboutSayTitle")} /></h2>
              <p className="about-lead">{t(lang, "aboutSayBody")}</p>
            </div>
            <TextPath text={t(lang, "aboutSayLine")} d={SAY_PATH} ends={(
              <>
                <span className="about-end about-end-mic" style={{ insetInlineStart: "17.5%", insetBlockStart: "12.73%" }}>
                  <MicrophoneIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
                </span>
                <span className="about-end about-end-tick" style={{ insetInlineStart: "17.5%", insetBlockStart: "87.27%" }}>
                  <CheckIcon className="dm-i dm-i-28" weight="bold" aria-hidden />
                </span>
              </>
            )} />
          </section>

          <section className="about-sec about-split about-split-flip" aria-labelledby="about-record">
            <div className="about-copy">
              <h2 className="about-h" id="about-record"><TextEffect text={t(lang, "aboutRecordTitle")} /></h2>
              <p className="about-lead">{t(lang, "aboutRecordBody")}</p>
            </div>
            <div>
              <p className="about-chain-label" id="about-chain">{t(lang, "aboutChainLabel", { count: receipts.length, name: ramesh.name })}</p>
              <ol className="about-chain" aria-labelledby="about-chain">
                {receipts.map((entry) => (
                  <li key={entry.seq}>
                    <div>
                      <code className="about-code" translate="no">{entry.hash.slice(0, 8)}</code>
                      <p className="about-chain-note">
                        {entry.prevHash === FIRST_PREV_HASH ? t(lang, "aboutChainFirst") : t(lang, "aboutChainAfter", { code: entry.prevHash.slice(0, 8) })}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="about-sec" aria-labelledby="about-board">
            <h2 className="about-h" id="about-board"><TextEffect text={t(lang, "aboutBoardTitle")} /></h2>
            <p className="about-figure" role="img" aria-label={t(lang, "boardCount", { count, need: BOARD_NEED })}>
              <span className="about-figure-n"><AnimatedNumber value={count} locale={locale} /></span>
              <span className="about-figure-u">{t(lang, "aboutBoardOf", { need: BOARD_NEED })}</span>
            </p>
            <DayMarks on={Math.min(count, BOARD_NEED)} />
            <p className="about-caption">{t(lang, "aboutBoardWhen", { name: ramesh.name })}</p>
            <p className="about-lead">{t(lang, "aboutBoardBody")}</p>
          </section>

          <section className="about-sec" aria-labelledby="about-lang">
            <h2 className="about-h" id="about-lang"><TextEffect text={t(lang, "aboutLangTitle")} /></h2>
            <p className="about-figure" role="img" aria-label={`${LANGUAGES.length} ${t(lang, "aboutLangUnit")}`}>
              <span className="about-figure-n"><AnimatedNumber value={LANGUAGES.length} locale={locale} /></span>
              <span className="about-figure-u">{t(lang, "aboutLangUnit")}</span>
            </p>
            <ul className="about-langs" aria-label={t(lang, "aboutLangList", { count: LANGUAGES.length })}>
              {LANGUAGES.map((l) => (
                <li key={l.code} className="about-lang" lang={l.code} dir={l.dir} data-checked={l.checked ? "" : undefined}>{l.name}</li>
              ))}
            </ul>
            <p className="about-lead">
              {t(lang, "aboutLangBody", { checked: checked.length, names, rest: LANGUAGES.length - checked.length, chat })}
            </p>
          </section>

          <section className="about-sec" aria-labelledby="about-next">
            <h2 className="about-h" id="about-next"><TextEffect text={t(lang, "aboutNextTitle")} /></h2>
            <p className="about-lead">{t(lang, "aboutNextLead")}</p>
            <ul className="about-next">
              <li>
                <PhoneCallIcon className="dm-i dm-i-32" weight="bold" aria-hidden />
                <h3>{t(lang, "aboutNextPhoneTitle")}</h3>
                <p>{t(lang, "aboutNextPhoneBody")}</p>
              </li>
              <li>
                <UsersThreeIcon className="dm-i dm-i-32" weight="bold" aria-hidden />
                <h3>{t(lang, "aboutNextCoworkersTitle")}</h3>
                <p>{t(lang, "aboutNextCoworkersBody")}</p>
              </li>
              <li>
                <LockSimpleIcon className="dm-i dm-i-32" weight="bold" aria-hidden />
                <h3>{t(lang, "aboutNextSharedTitle")}</h3>
                <p>{t(lang, "aboutNextSharedBody")}</p>
              </li>
              <li>
                <BellRingingIcon className="dm-i dm-i-32" weight="bold" aria-hidden />
                <h3>{t(lang, "aboutNextRemindersTitle")}</h3>
                <p>{t(lang, "aboutNextRemindersBody")}</p>
              </li>
            </ul>
            <div className="dm-self-start">
              <Link href="/" className="dm-btn dm-btn-primary dm-btn-lg dm-press">
                {t(lang, "aboutOpenRecord")}
                <ArrowRightIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
              </Link>
            </div>
          </section>
        </main>
      </div>
    </SmoothScroll>
  );
}
