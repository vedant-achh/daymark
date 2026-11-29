"use client";

import { ConversationProvider, useConversationControls } from "@elevenlabs/react";
import { ArrowsClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowsClockwise";
import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { ClockIcon } from "@phosphor-icons/react/dist/ssr/Clock";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { KeyboardIcon } from "@phosphor-icons/react/dist/ssr/Keyboard";
import { MicrophoneSlashIcon } from "@phosphor-icons/react/dist/ssr/MicrophoneSlash";
import { PhoneDisconnectIcon } from "@phosphor-icons/react/dist/ssr/PhoneDisconnect";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { WifiSlashIcon } from "@phosphor-icons/react/dist/ssr/WifiSlash";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import type { Ending } from "@/lib/agent/endings";
import type { ToolName } from "@/lib/agent/tools";
import { languageOf } from "@/lib/engine/languages";
import { LOCALE, screenLang, t } from "@/lib/i18n";
import { AnswerCard } from "./answer-card";
import { Bars, type BarsState } from "./bars";
import { CardRow } from "./card-row";
import { Composer, Suggestions } from "./composer";
import { DisclosureSheet } from "./disclosure-sheet";
import { toolHandlers } from "./handlers";
import { MicSheet } from "./mic-sheet";
import { SpeakerButton } from "./speaker-button";
import { StreamText } from "./stream-text";
import { type Chip, type Row, useAgent, type Worker } from "./use-agent";

// The conversation the dock's Talk and Type open (spec 7.6). Mount it once, in the layout: openAgent(mode) starts it.
export function AgentSheet({ worker, mark }: { worker: Worker; mark: string }) {
  return (
    <ConversationProvider>
      <Sheet worker={worker} mark={mark} />
    </ConversationProvider>
  );
}

const ENDING_WORDS = {
  user: "agentSheetEndUser",
  agent: "agentSheetEndAgent",
  quiet: "agentSheetEndQuiet",
  time_limit: "agentSheetEndTime",
  guardrail: "agentSheetEndGuardrail",
  busy: "agentSheetEndBusy",
  no_connect: "agentSheetEndNoConnect",
  dropped: "agentSheetEndDropped",
} as const satisfies Record<Ending, `agentSheet${string}`>;

// "बात टूट गई" gets Reconnect, "Couldn't connect" gets Try again. The worker's own end and the agent's carry no notice.
const QUIET_ENDINGS: readonly Ending[] = ["user", "agent"];

function Sheet({ worker, mark }: { worker: Worker; mark: string }) {
  const a = useAgent(worker, mark);
  const { lang } = worker;
  const controls = useConversationControls();
  const read = useCallback(() => (a.speaking ? controls.getOutputVolume() : controls.getInputVolume()), [a.speaking, controls]);
  const live = a.phase === "live";
  const screen = usePathname();
  // The eight languages with no voice open chat only.
  const canTalk = languageOf(lang)?.voice !== "chat";

  // The conversation's state in one word: the worker's turn, the agent's, or a tool running.
  const word = !live ? null
    : a.muted ? "agentSheetMicOff"
      : a.thinkingFor >= 20 ? "agentSheetNoReply"
        : a.thinkingFor >= 4 ? "agentSheetAMoment"
          : a.thinkingFor > 0 || a.working ? "agentSheetThinking"
            : a.speaking ? "agentSheetSpeaking" : "agentSheetListening";
  const thinking = word === "agentSheetThinking" || word === "agentSheetAMoment" || word === "agentSheetNoReply";
  const bars: BarsState = !live ? "still" : a.muted ? "off" : a.speaking ? "speaking" : thinking ? "thinking"
    : a.mode === "voice" ? "listening" : "still";

  // A polite region: the state word, but "listening" only once per conversation so a screen reader doesn't talk into
  // the open mic. A chat reply is announced whole. The text goes into the region directly, since it is announcement
  // text and not something the page shows.
  const region = useRef<HTMLParagraphElement>(null);
  const listened = useRef(false);
  useEffect(() => {
    const el = region.current;
    if (!el) return;
    if (!live) {
      listened.current = false;
      el.textContent = "";
    } else if (a.mode === "chat") el.textContent = a.announce;
    else if (word) {
      if (word === "agentSheetListening") {
        if (listened.current) return;
        listened.current = true;
      }
      el.textContent = t(lang, word);
    }
  }, [live, word, a.mode, a.announce, lang]);
  const endingNotice = a.phase === "ended" && a.ending && !QUIET_ENDINGS.includes(a.ending);
  const header = a.quietLeft !== null ? t(lang, "agentSheetClosingIn", { count: a.quietLeft })
    : a.minutesLeft !== null ? t(lang, "agentSheetTimeLeft", { count: a.minutesLeft }) : null;

  return (
    <>
      <Drawer open={a.sheet.open} onOpenChange={a.sheet.onOpenChange}>
        <DrawerContent finalFocus={a.sheet.finalFocus}>
          {a.phase === "disclosure" ? <DisclosureSheet lang={lang} onOk={a.acceptDisclosure} />
            : a.phase === "mic" || a.phase === "mic_refused"
              ? <MicSheet lang={lang} refused={a.phase === "mic_refused"} onAllow={a.allowMic} onType={a.typeInstead} />
              : a.phase === "no_key" ? <Notice lang={lang} title={t(lang, "noKey")} icon="warn">
                <p className="dm-note"><span lang="en">{t(lang, "keyNotSet")}</span><code className="dm-code">ELEVENLABS_API_KEY</code></p>
              </Notice>
                : a.phase === "offline" ? <Notice lang={lang} title={t(lang, "agentSheetOffline")} icon="offline">
                  <p className="dm-note">{t(lang, "agentSheetOfflineBody")}</p>
                </Notice>
                  : a.phase === "limit" ? <LimitNotice lang={lang} until={a.limit?.until ?? null} mode={a.limit?.mode ?? "voice"} />
                    : (
                      <div className="dm-sheet-body dm-agent">
                        <span className="dm-grab" aria-hidden="true" />
                        <div className="dm-agent-head">
                          <DrawerTitle className="dm-agent-title">{t(lang, "agentSheetTitle")}</DrawerTitle>
                          {header && <span className="dm-agent-clock" aria-live="off"><ClockIcon className="dm-i" weight="bold" aria-hidden />{header}</span>}
                          <DrawerClose className="dm-agent-iconbtn dm-press" aria-label={t(lang, live ? "agentSheetMinimize" : "close")}>
                            <CaretDownIcon className="dm-i" weight="bold" aria-hidden />
                          </DrawerClose>
                        </div>
                        <Bars state={bars} read={read} live={live && a.mode === "voice"} />
                        <p className="dm-agent-state" data-quiet={a.quietLeft !== null || undefined}>
                          {a.phase === "starting" ? t(lang, "agentSheetConnecting") : word ? t(lang, word) : ""}
                        </p>
                        <Transcript lang={lang} name={worker.name} rows={a.rows} chips={a.chips} chat={a.mode === "chat"} screen={screen}
                          thinking={a.mode === "chat" && thinking} onPick={a.pick} onRetry={a.retry}
                          noisy={a.noisy} onNoisy={() => a.switchMode("chat")} />
                        {a.phase === "ended" && a.ending && <Ended lang={lang} ending={a.ending} onAgain={a.again} />}
                        {a.mode === "chat" ? (
                          <>
                            <Composer lang={lang} onSend={a.send} disabled={a.phase === "starting"} />
                            {canTalk && (
                              <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press" onClick={() => a.switchMode("voice")}>
                                <MicrophoneIcon className="dm-i" weight="bold" aria-hidden />
                                {t(lang, "agentChatToTalk")}
                              </button>
                            )}
                          </>
                        ) : live && (
                          <>
                            <div className="dm-agent-controls">
                              <button type="button" className="dm-btn dm-btn-secondary dm-press" aria-pressed={a.muted} onClick={a.toggleMute}>
                                {a.muted ? <MicrophoneIcon className="dm-i" weight="bold" aria-hidden />
                                  : <MicrophoneSlashIcon className="dm-i" weight="bold" aria-hidden />}
                                {t(lang, a.muted ? "agentSheetUnmute" : "agentSheetMute")}
                              </button>
                              <button type="button" className="dm-btn dm-btn-primary dm-press" onClick={a.end}>
                                <PhoneDisconnectIcon className="dm-i" weight="bold" aria-hidden />
                                {t(lang, "agentSheetEnd")}
                              </button>
                            </div>
                            <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press" onClick={() => a.switchMode("chat")}>
                              <KeyboardIcon className="dm-i" weight="bold" aria-hidden />
                              {t(lang, "agentChatToType")}
                            </button>
                          </>
                        )}
                        <p className="dm-sr" aria-live="polite" ref={region} />
                        <p className="dm-sr" role="alert">{endingNotice && a.ending ? t(lang, ENDING_WORDS[a.ending]) : ""}</p>
                      </div>
                    )}
        </DrawerContent>
      </Drawer>
      {a.pill && (
        <div className="dm-agent-pill" role="group" aria-label={t(lang, "agentSheetTitle")}>
          <button type="button" className="dm-agent-pill-open dm-press" onClick={(event) => a.reopen(event.currentTarget)}>
            <span className="dm-agent-dot" aria-hidden />
            {word ? t(lang, word) : t(lang, "agentSheetOpen")}
          </button>
          {a.mode === "voice" && (
            <button type="button" className="dm-agent-iconbtn dm-press" aria-pressed={a.muted} aria-label={t(lang, a.muted ? "agentSheetUnmute" : "agentSheetMute")}
              onClick={a.toggleMute}>
              {a.muted ? <MicrophoneSlashIcon className="dm-i" weight="bold" aria-hidden /> : <MicrophoneIcon className="dm-i" weight="bold" aria-hidden />}
            </button>
          )}
          <button type="button" className="dm-agent-iconbtn dm-agent-end dm-press" aria-label={t(lang, "agentSheetEnd")} onClick={a.end}>
            <PhoneDisconnectIcon className="dm-i" weight="bold" aria-hidden />
          </button>
        </div>
      )}
    </>
  );
}

function Notice({ lang, title, icon, children }: { lang: Worker["lang"]; title: string; icon: "warn" | "offline"; children: React.ReactNode }) {
  return (
    <div className="dm-sheet-body">
      <span className="dm-grab" aria-hidden="true" />
      <DrawerTitle className="readback">
        {icon === "offline" ? <WifiSlashIcon className="dm-i dm-i-gap" weight="fill" aria-hidden /> : <WarningCircleIcon className="dm-i dm-i-gap" weight="fill" aria-hidden />}
        {title}
      </DrawerTitle>
      {children}
      <DrawerClose className="dm-btn dm-btn-quiet dm-btn-block dm-press">{t(lang, "close")}</DrawerClose>
    </div>
  );
}

// Which feature stopped, when it's back and that hand entry still works. Try again stays inactive until then.
function LimitNotice({ lang, until, mode }: { lang: Worker["lang"]; until: string | null; mode: "voice" | "chat" }) {
  const date = until === null ? null : new Date(until);
  const time = date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat(LOCALE[screenLang(lang)], { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(date) : "";
  return (
    <Notice lang={lang} icon="warn" title={t(lang, mode === "voice" ? "agentSheetLimitTitleVoice" : "agentSheetLimitTitleChat")}>
      <p className="dm-note">{time ? t(lang, "agentSheetLimitBody", { time }) : t(lang, "agentSheetEndBusy")}</p>
      <button type="button" className="dm-btn dm-btn-secondary dm-btn-block dm-press" disabled aria-disabled="true">
        <ArrowsClockwiseIcon className="dm-i" weight="bold" aria-hidden />
        {t(lang, "tryAgain")}
      </button>
    </Notice>
  );
}

const toolWord = (lang: Worker["lang"], tool: string) =>
  tool in toolHandlers ? t(lang, `agentSheetTool_${tool as ToolName}`) : t(lang, "agentSheetToolWork");

function TraceChip({ lang, chip }: { lang: Worker["lang"]; chip: Chip }) {
  const word = toolWord(lang, chip.tool);
  return (
    <li className="dm-agent-chip" data-state={chip.state}>
      {chip.state === "done" ? <CheckIcon className="dm-i dm-i-paid" weight="bold" aria-hidden /> : null}
      <span className={chip.state === "run" ? "dm-agent-shimmer" : undefined}>
        {chip.state === "other" ? t(lang, "agentSheetToolOther") : chip.state === "done" ? word.replace(/…$/, "") : word}
      </span>
      {chip.state === "done" && <span className="dm-sr">{t(lang, "agentSheetToolDone")}</span>}
    </li>
  );
}

// The transcript is a log that isn't live. Each row is React text, never HTML.
function Transcript({ lang, name, rows, chips, chat, screen, thinking, onPick, onRetry, noisy, onNoisy }: { lang: Worker["lang"]; name: string;
  rows: Row[]; chips: Chip[]; chat: boolean; screen: string; thinking: boolean; onPick: (text: string) => void;
  onRetry: (id: string) => void; noisy: boolean; onNoisy: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [rows, chips, noisy]);
  return (
    <div className="dm-agent-log" role="log" aria-live="off" tabIndex={0}>
      {chat && rows.length === 0 && <Suggestions lang={lang} screen={screen} onPick={onPick} disabled={false} />}
      {rows.map((row) => (
        <div key={row.id} className="dm-agent-row" data-kind={row.kind} data-interim={row.interim || undefined}>
          {row.kind === "answer" && row.answer ? (
            <>
              <p>{row.text}</p>
              <AnswerCard card={row.answer} />
            </>
          ) : row.kind === "card" && row.card ? (
            <CardRow lang={lang} card={row.card} state={row.cardState} />
          ) : (
            <>
              {(row.kind === "user" || row.kind === "agent") && (
                <span className="dm-agent-who">{row.kind === "user" ? name : t(lang, "agentSheetAgent")}</span>
              )}
              <p>
                {row.kind === "agent" ? <StreamText text={row.text} lang={row.lang ?? lang} streaming={row.streaming === true} /> : row.text}
                {row.cut && <span className="dm-agent-cut"> {t(lang, "agentSheetStopped")}</span>}
              </p>
              {chat && row.kind === "agent" && !row.streaming && row.text !== "" && <SpeakerButton text={row.text} lang={row.lang ?? lang} ui={lang} />}
              {row.failed && (
                <div className="dm-agent-failed">
                  <span className="dm-note" role="status">{t(lang, "agentChatNotSent")}</span>
                  <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={() => onRetry(row.id)}>
                    <ArrowsClockwiseIcon className="dm-i" weight="bold" aria-hidden />
                    {t(lang, "agentChatRetry")}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ))}
      {noisy && (
        <button type="button" className="dm-btn dm-btn-secondary dm-agent-noisy dm-press" onClick={onNoisy}>
          <KeyboardIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "agentChatNoisy")}
        </button>
      )}
      {chips.length > 0 && <ul className="dm-agent-chips">{chips.map((chip) => <TraceChip key={chip.id} lang={lang} chip={chip} />)}</ul>}
      {thinking && <p className="dm-agent-writing dm-agent-shimmer">{t(lang, "agentSheetWriting")}</p>}
      <div ref={end} />
    </div>
  );
}

function Ended({ lang, ending, onAgain }: { lang: Worker["lang"]; ending: Ending; onAgain: () => void }) {
  return (
    <div className="dm-agent-ended">
      <p className="dm-agent-divider">{t(lang, ENDING_WORDS[ending])}</p>
      <div className="dm-agent-controls">
        <button type="button" className="dm-btn dm-btn-primary dm-press" onClick={onAgain}>
          <ArrowsClockwiseIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, ending === "dropped" ? "agentSheetReconnect" : ending === "no_connect" ? "tryAgain" : "agentSheetNewConversation")}
        </button>
        <DrawerClose className="dm-btn dm-btn-quiet dm-press">{t(lang, "close")}</DrawerClose>
      </div>
    </div>
  );
}





