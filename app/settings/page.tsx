import { sql } from "drizzle-orm";
import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { ReactElement } from "react";
import { SettingsForm } from "@/components/settings-form";
import { BackButton } from "@/components/navigation";
import { getDb } from "@/lib/db/client";
import { LANGUAGES } from "@/lib/engine/languages";
import { skillLabel } from "@/lib/engine/min-wage";
import { STATES, stateKey } from "@/lib/engine/setting";
import { t } from "@/lib/i18n";
import { PREFS_COOKIE, parsePrefs } from "@/lib/prefs";
import { readAnswers } from "@/lib/record/pack-answers";
import { hasRestoreCode, ownRecord } from "@/lib/record/restore";
import { currentWorker } from "@/lib/session";
import { boardPackFor } from "@/lib/packs/board";
import "./settings.css";

// Settings (§6.5): language, text size, read-aloud, work type, place and the board pack's profile, each section with its
// own save button, then the providers' status and the links to Privacy and About. It reads the environment at request
// time and writes nothing; the buttons post to /api/settings and /api/prefs.
export default async function SettingsPage(): Promise<ReactElement> {
  await connection();
  const db = await getDb();
  const worker = await currentWorker(db);
  const { lang } = worker;
  const prefs = parsePrefs((await cookies()).get(PREFS_COOKIE.name)?.value);
  const hasPackFields = worker.pack === "construction" && boardPackFor(worker.state) !== null;
  const [answers, dbUp, hasCode] = await Promise.all([
    readAnswers(db, worker.id),
    db.execute(sql`select 1`).then(() => true, () => false),
    ownRecord(worker) ? hasRestoreCode(db, worker.id) : false,
  ]);
  const keySet = Boolean(process.env.ELEVENLABS_API_KEY);
  const field = (key: "fatherName" | "post" | "presentAddress" | "nomineeName" | "nomineeRelation") => answers[key] ?? "";

  return (
    <>
      <header className="dm-row-h">
        <BackButton lang={lang} parent="/" />
        <h1 className="title">{t(lang, "setTitle")}</h1>
      </header>
      <main className="dm-home set">
        <SettingsForm
          lang={worker.lang} pack={worker.pack} state={worker.state} city={worker.city} name={worker.name} dob={worker.dob ?? ""}
          prefs={prefs} hasPackFields={hasPackFields} canLock={hasCode} skill={answers.skill ?? ""}
          details={{ gender: worker.gender ?? "", district: worker.district ?? "", pincode: worker.pincode ?? "", phone: worker.phone ?? "",
            yearsInWork: worker.yearsInWork === null || worker.yearsInWork === undefined ? "" : String(worker.yearsInWork) }}
          answers={{ fatherName: field("fatherName"), post: field("post"), presentAddress: field("presentAddress"),
            nomineeName: field("nomineeName"), nomineeRelation: field("nomineeRelation") }}
          languages={LANGUAGES.map(({ code, name, dir, checked }) => ({ code, name, dir, checked }))}
          states={STATES.map((code) => ({ code, name: t(lang, stateKey(code)) }))}
          words={{
            lang: t(lang, "setLang"), unchecked: t(lang, "setLangUnchecked"), size: t(lang, "setSize"), preview: t(lang, "setPreview"),
            aloud: t(lang, "setAloud"), aloudNote: t(lang, "setAloudNote"), on: t(lang, "setOn"), off: t(lang, "setOff"),
            work: t(lang, "setWork"), construction: t(lang, "setPackConstruction"), gig: t(lang, "setPackGig"),
            recordStays: t(lang, "setRecordStays"), place: t(lang, "setPlace"), state: t(lang, "setState"), city: t(lang, "setCity"),
            profile: t(lang, "setProfile"), profileNote: t(lang, "setProfileNote"), profileNoPack: t(lang, "setProfileNoPack"),
            name: t(lang, "setName"), dob: t(lang, "setDob"), save: t(lang, "save"), saving: t(lang, "saving"),
            saved: t(lang, "setSavedLine"), failed: t(lang, "notSent"),
            tryAgain: t(lang, "tryAgain"), offSaveWaits: t(lang, "offSaveWaits"),
            lock: { title: t(lang, "lkLockTitle"), note: t(lang, "lkLockNote"), on: t(lang, "lkLockOn"), pin: t(lang, "lkPin"),
              pinAgain: t(lang, "lkPinAgain"), set: t(lang, "lkPinSet"), change: t(lang, "lkPinChange"), off: t(lang, "lkLockOff"),
              bad: t(lang, "lkPinBad"), mismatch: t(lang, "lkPinMismatch"), notKept: t(lang, "lkPinNotKept"),
              needsCode: t(lang, "lkNeedsCode"), privacy: t(lang, "privTitle") },
            skill: { label: t(lang, "mwSkillLabel"),
              levels: { unskilled: skillLabel(lang, "unskilled"), semiskilled: skillLabel(lang, "semiskilled"), skilled: skillLabel(lang, "skilled") } },
            hide: { title: t(lang, "lkHideTitle"), note: t(lang, "lkHideNote") },
            script: { title: t(lang, "lkScript"), deva: t(lang, "lkScriptDeva"), roman: t(lang, "lkScriptRoman"), note: t(lang, "lkScriptNote") },
            problems: { setProblemBad: t(lang, "setProblemBad"), setProblemNumber: t(lang, "setProblemNumber"),
              setProblemAge: t(lang, "setProblemAge"), setProblemNoPack: t(lang, "setProblemNoPack"),
              setProblemPhone: t(lang, "setProblemPhone"), setProblemPincode: t(lang, "setProblemPincode"),
              setProblemYears: t(lang, "setProblemYears") },
            personal: { title: t(lang, "perTitle"), note: t(lang, "perNote"), later: t(lang, "perNoteLater"), age: t(lang, "perAge", { age: "{age}" }),
              gender: t(lang, "perGender"),
              genders: { female: t(lang, "perGenderFemale"), male: t(lang, "perGenderMale"), other: t(lang, "perGenderOther") },
              district: t(lang, "perDistrict"), pincode: t(lang, "perPincode"), phone: t(lang, "perPhone"), phoneNote: t(lang, "perPhoneNote"),
              years: t(lang, "perYears"), locate: t(lang, "perLocate"), locating: t(lang, "perLocating"), located: t(lang, "perLocated"),
              locDenied: t(lang, "perLocDenied"), locFailed: t(lang, "perLocFailed"), locNone: t(lang, "perLocNone"),
              locNote: t(lang, "perLocNote") },
            fields: { fatherName: t(lang, "packField_fatherName"), post: t(lang, "packField_post"),
              presentAddress: t(lang, "packField_presentAddress"), nomineeName: t(lang, "packField_nomineeName"),
              nomineeRelation: t(lang, "packField_nomineeRelation") },
          }}
        />

        <section className="dm-stack" aria-labelledby="set-providers">
          <h2 className="title" id="set-providers">{t(lang, "setProviders")}</h2>
          <ul className="dm-stack">
            <li className="set-status">
              <span className="set-dot" data-ok={keySet ? "" : undefined} aria-hidden />
              <span className="body"><span className="dm-strong" translate="no">ElevenLabs</span>: {t(lang, "setElevenLabs")}, {keySet ? t(lang, "setKeySet") : t(lang, "keyNotSet")}</span>
            </li>
            <li className="set-status">
              <span className="set-dot" data-ok={dbUp ? "" : undefined} aria-hidden />
              <span className="body">{t(lang, "setDatabase")}: {dbUp ? t(lang, "setDbOk") : t(lang, "setDbDown")}</span>
            </li>
          </ul>
        </section>

        <nav className="dm-stack" aria-label={t(lang, "setTitle")}>
          {/* Rarely opened, and a save here renders the page again, which would fetch both a second time. */}
          <Link href="/verify" prefetch={false} className="dm-btn dm-btn-secondary dm-btn-lg dm-press dm-btn-block">{t(lang, "lkVerifyTitle")}</Link>
          <Link href="/privacy" prefetch={false} className="dm-btn dm-btn-secondary dm-btn-lg dm-press dm-btn-block">{t(lang, "privTitle")}</Link>
          <Link href="/about" prefetch={false} className="dm-btn dm-btn-secondary dm-btn-lg dm-press dm-btn-block">{t(lang, "aboutTitle")}</Link>
        </nav>
      </main>
    </>
  );
}
