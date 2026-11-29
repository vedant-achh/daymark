"use client";

import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { SpeakerHighIcon } from "@phosphor-icons/react/dist/ssr/SpeakerHigh";
import { StopIcon } from "@phosphor-icons/react/dist/ssr/Stop";
import { useRouter } from "next/navigation";
import { type ReactElement, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { type LangCode, dirOf } from "@/lib/engine/languages";
import { back, type FirstRunStep, readPlan } from "@/lib/first-run";
import { type MessageKey, t } from "@/lib/i18n";
import { FirstRunVoice } from "./first-run-voice";
import { BackButton } from "./navigation";
import { clearOfflineCopies } from "./offline-guard";
import { Age } from "./first-run/age";
import { Code } from "./first-run/code";
import { Consent, type ConsentPhase } from "./first-run/consent";
import { Entry } from "./first-run/entry";
import { Install, type InstallPrompt, type InstallWay, installWay } from "./first-run/install";
import { FONT_VAR, Language, type StartLanguage } from "./first-run/language";
import { Mic } from "./first-run/mic";
import { Profile, type ProfileStep, type Saved } from "./first-run/profile";
import { useSpeaker, useVoiceCheck } from "./first-run/use-speaker";
import { Welcome } from "./first-run/welcome";

export type StartNotice = { rows: { who: string; what: string }[]; contact: string[]; hash: string; live: boolean };

// What each step says when it is entered by a tap. The ones not listed (the first entry's sheet, the code, the install
// offer) say nothing of their own.
const PROMPT: Partial<Record<FirstRunStep, MessageKey>> = {
  welcome: "startWelcome", language: "startLangPrompt", mic: "startMicBody", voice: "agentFirstRunBody", name: "startAskName",
  work: "startAskWork", place: "startAskState", employer: "startAskEmployer", entry: "startFirstBody", install: "startInstallBody",
};

// The first run, welcome to the install offer. The step lives here, so choosing a language, which asks the server to write
// the screens again, leaves it where it is. A step is spoken when it is entered by a tap, and again from its Listen button.
export function FirstRun({ lang, languages, notice, shown, states }: {
  lang: LangCode; // the language the visitor picked, which the notice and its hash are in
  languages: readonly StartLanguage[];
  notice: StartNotice;
  shown: LangCode; // the language the strings are in, which is lang once its table is complete and English until then
  states: readonly { code: string; name: string }[]; // the 36 states by name in `shown`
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
  // What the tap steps have saved: the pack for hand entry, and the first employer it opens with.
  const [pack, setPack] = useState<"construction" | "gig">("construction");
  const [employer, setEmployer] = useState<{ id: string; name: string } | null>(null);
  // Whether the agent can be reached (the key is set), asked of the server once the mic step is on screen.
  const [agent, setAgent] = useState(false);
  // Chrome's install event, kept from the moment the page loads; it usually fires then, long before the offer.
  const held = useRef<InstallPrompt | null>(null);
  const [way, setWay] = useState<InstallWay>("none");

  const voice = languages.find((l) => l.code === shown)?.speech ?? "hi-IN";
  const lines = useMemo(() => [...notice.rows.map(({ who, what: text }) => (who === "" ? text : `${who}: ${text}`)), ...notice.contact], [notice]);
  const plan = useMemo(() => readPlan(lines), [lines]);

  useEffect(() => {
    const keep = (event: Event) => {
      event.preventDefault(); // so the browser's own banner waits for the offer
      held.current = event as InstallPrompt;
    };
    window.addEventListener("beforeinstallprompt", keep);
    return () => window.removeEventListener("beforeinstallprompt", keep);
  }, []);

  useEffect(() => {
    if (step !== "mic") return;
    let current = true;
    fetch("/api/status").then((r) => r.json()).then((s: { elevenlabs?: unknown }) => {
      if (current) setAgent(s.elevenlabs === true);
    }).catch(() => {});
    return () => {
      current = false;
    };
  }, [step]);

  // Says what the step asks. The consent step reads the notice, word by word.
  const say = (target: FirstRunStep, isUnder: boolean) => {
    setWhat("prompt");
    const key = target === "age" ? (isUnder ? "startUnder" : "startAgePrompt") : PROMPT[target];
    if (target === "consent") speaker.say(plan.text, voice, plan);
    else if (key) speaker.say(t(shown, key), voice);
    else speaker.stop();
  };
  const go = (target: FirstRunStep) => {
    setStep(target);
    say(target, false);
  };

  // The run is over: Home, loaded whole. A soft replace keeps the layout from before the first entry (no employers for the
  // dock, no name for the agent), and a refresh during the run would have been sent Home by /start and cut it short.
  const goHome = () => window.location.replace("/");

  // The install offer, when there is one to make. A browser with nothing to offer goes straight Home.
  const offerInstall = () => {
    const offered = installWay(held.current);
    if (offered === "none") {
      goHome();
      return;
    }
    setWay(offered);
    go("install");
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

  const profileSaved = (saved: Saved) => {
    if (saved.pack) setPack(saved.pack);
    if (step === "employer") {
      if (saved.employer) setEmployer(saved.employer);
      go("entry");
    } else go(step === "name" ? "work" : step === "work" ? "place" : "employer");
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
      router.refresh(); // the layout reads the new worker, which the agent and hand entry need
      go("mic");
      return;
    }
    setPhase(response?.status === 409 ? "changed" : response?.status === 503 ? "busy" : "failed");
    if (response?.status === 409) router.refresh(); // the notice's new words and hash arrive
  };

  const canGoBack = step === "welcome" || under || back(step) !== null;

  return (
    <div className="dm-start" lang={shown} dir={dirOf(shown)} style={{ fontFamily: `var(${FONT_VAR[shown]}), var(--font-sans)` }}>
      <div className="dm-between">
        {step === "welcome" ? <BackButton lang={shown} parent="/" /> : canGoBack ? (
          <button type="button" className="dm-btn dm-btn-quiet dm-press" aria-label={t(shown, "back")} onClick={goBack}>
            <ArrowLeftIcon className="dm-i dm-i-flip" weight="bold" aria-hidden />
          </button>
        ) : <span />}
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
      {step === "mic" && <Mic lang={shown} onNext={(granted) => go(granted && agent && on ? "voice" : "name")} />}
      {step === "voice" && (
        <div className="dm-stack">
          <FirstRunVoice lang={shown} onDone={() => go("code")} />
          <button type="button" className="dm-btn dm-btn-secondary dm-btn-lg dm-btn-block dm-press" onClick={() => go("name")}>
            {t(shown, "agentFirstRunTap")}
          </button>
        </div>
      )}
      {(step === "name" || step === "work" || step === "place" || step === "employer") && (
        <Profile key={step} lang={shown} step={step satisfies ProfileStep} states={states} onSaved={profileSaved} />
      )}
      {step === "entry" && employer && <Entry lang={shown} pack={pack} employer={employer} onSaved={() => go("code")} />}
      {step === "code" && <Code lang={shown} onClosed={offerInstall} />}
      {step === "install" && <Install lang={shown} way={way} held={held} onDone={goHome} />}
    </div>
  );
}
