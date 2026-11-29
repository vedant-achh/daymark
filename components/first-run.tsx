"use client";

import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { StopIcon } from "@phosphor-icons/react/dist/ssr/Stop";
import { useRouter } from "next/navigation";
import { type ReactElement, useMemo, useState, useTransition } from "react";
import { type LangCode, dirOf } from "@/lib/engine/languages";
import { back, type FirstRunStep, readPlan } from "@/lib/first-run";
import { t } from "@/lib/i18n";
import { BackButton } from "./navigation";
import { clearOfflineCopies } from "./offline-guard";
import { Age } from "./first-run/age";
import { Consent, type ConsentPhase } from "./first-run/consent";
import { FONT_VAR, Language, type StartLanguage } from "./first-run/language";
import { useSpeaker, useVoiceCheck } from "./first-run/use-speaker";
import { Welcome } from "./first-run/welcome";

export type StartNotice = { rows: { who: string; what: string }[]; contact: string[]; hash: string; live: boolean };

// The first run, welcome to consent. The step lives here, so choosing a language, which asks the server to write the
// screens again, leaves it where it is. A step is spoken when it is entered by a tap, and again from its Listen button.
// Task 11 carries on from consent with the mic step.
export function FirstRun({ lang, languages, notice, shown }: {
  lang: LangCode; // the language the visitor picked, which the notice and its hash are in
  languages: readonly StartLanguage[];
  notice: StartNotice;
  shown: LangCode; // the language the strings are in, which is lang once its table is complete and English until then
}): ReactElement {
  const router = useRouter();
  const speaker = useSpeaker();
  const hasVoice = useVoiceCheck();
  const [step, setStep] = useState<FirstRunStep>("welcome");
  const [under, setUnder] = useState(false);
  const [picked, setPicked] = useState<LangCode>(lang);
  const [what, setWhat] = useState<"sample" | "prompt">("prompt");
  const [on, setOn] = useState(false);
  const [phase, setPhase] = useState<ConsentPhase>("idle");
  const [switching, startSwitch] = useTransition();

  const voice = languages.find((l) => l.code === shown)?.speech ?? "hi-IN";
  const lines = useMemo(() => [...notice.rows.map(({ who, what: text }) => (who === "" ? text : `${who}: ${text}`)), ...notice.contact], [notice]);
  const plan = useMemo(() => readPlan(lines), [lines]);

  // Says what the step asks. The consent step reads the notice, word by word.
  const say = (target: FirstRunStep, isUnder: boolean) => {
    setWhat("prompt");
    if (target === "consent") speaker.say(plan.text, voice, plan);
    else if (target === "welcome") speaker.say(t(shown, "startWelcome"), voice);
    else if (target === "language") speaker.say(t(shown, "startLangPrompt"), voice);
    else if (target === "age") speaker.say(t(shown, isUnder ? "startUnder" : "startAgePrompt"), voice);
  };
  const go = (target: FirstRunStep) => {
    setStep(target);
    say(target, false);
  };

  const pick = (code: LangCode, again: boolean) => {
    const language = languages.find((l) => l.code === code);
    if (!again) {
      setPicked(code);
      startSwitch(() => router.replace(`/start?lang=${code}`, { scroll: false }));
    }
    if (language?.sample) {
      setWhat("sample");
      speaker.say(language.sample, language.speech);
    } else {
      speaker.stop();
    }
  };

  const answerAge = (adult: boolean) => {
    if (adult) {
      go("consent");
      return;
    }
    setUnder(true);
    say("age", true);
  };

  const goBack = () => {
    if (under) {
      setUnder(false);
      say("age", false);
      return;
    }
    const before = back(step);
    if (before) go(before);
  };

  const finish = async () => {
    setPhase("saving");
    speaker.stop();
    const response = await fetch("/api/start", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ lang, adult: true, consent: { on, noticeHash: notice.hash } }),
    }).catch(() => null);
    if (response?.status === 200) {
      await clearOfflineCopies();
      // Task 11 goes on to "mic" here. Until that step has a screen, the new worker's Home is next.
      router.replace("/");
      return;
    }
    setPhase(response?.status === 409 ? "changed" : response?.status === 503 ? "busy" : "failed");
    if (response?.status === 409) router.refresh(); // the notice's new words and hash arrive
  };

  return (
    <div className="dm-start" lang={shown} dir={dirOf(shown)} style={{ fontFamily: `var(${FONT_VAR[shown]}), var(--font-sans)` }}>
      <div className="dm-between">
        {step === "welcome" ? <BackButton lang={shown} parent="/" /> : (
          <button type="button" className="dm-btn dm-btn-quiet dm-press" aria-label={t(shown, "back")} onClick={goBack}>
            <ArrowLeftIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
          </button>
        )}
        {hasVoice(voice) && (
          <button type="button" className="dm-btn dm-btn-quiet dm-press"
            onClick={speaker.speaking ? speaker.stop : () => say(step, under)}>
            {speaker.speaking ? <StopIcon className="dm-i" weight="fill" aria-hidden /> : <SpeakerHighIcon className="dm-i" weight="bold" aria-hidden />}
            {speaker.speaking ? t(shown, "startStop") : t(shown, "startHear")}
          </button>
        )}
      </div>
      {step === "welcome" && <Welcome lang={shown} onStart={() => go("language")} />}
      {step === "language" && (
        <div className="dm-stack">
          <Language lang={shown} languages={languages} picked={picked} sampling={speaker.speaking && what === "sample"} onPick={pick} />
          <button type="button" className="dm-btn dm-btn-primary dm-btn-lg dm-btn-block dm-press"
            aria-disabled={switching || picked !== lang} onClick={() => { if (!switching && picked === lang) go("age"); }}>
            {t(shown, "next")}
          </button>
        </div>
      )}
      {step === "age" && <Age lang={shown} under={under} onAnswer={answerAge} />}
      {step === "consent" && (
        <Consent lang={shown} plan={plan} rowCount={notice.rows.length} active={speaker.active} on={on} phase={phase} live={notice.live}
          onToggle={setOn} onFinish={() => void finish()} />
      )}
    </div>
  );
}
