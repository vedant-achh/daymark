"use client";

import { ArrowsClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowsClockwise";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { KeyboardIcon } from "@phosphor-icons/react/dist/ssr/Keyboard";
import { SunHorizonIcon } from "@phosphor-icons/react/dist/ssr/SunHorizon";
import { useEffect, useRef } from "react";
import type { ToolName } from "@/lib/agent/tools";
import { t } from "@/lib/i18n";
import { AnswerCard } from "./answer-card";
import { Orb, type OrbState } from "./bars";
import { CardRow } from "./card-row";
import { toolHandlers } from "./handlers";
import { SpeakerButton } from "./speaker-button";
import { shownText } from "./stream-text";
import type { Chip, Row, Worker } from "./use-agent";

type Lang = Worker["lang"];

const DRAWN: ReadonlySet<string> = new Set(["balance", "count", "entries"]);

const toolWord = (lang: Lang, tool: string) =>
  tool in toolHandlers ? t(lang, `agentSheetTool_${tool as ToolName}`) : t(lang, "agentSheetToolWork");

// A tool at work is a pill with a shimmer. Once done it is a small tick, and the words stay for a screen reader.
function TraceChip({ lang, chip }: { lang: Lang; chip: Chip }) {
  const word = toolWord(lang, chip.tool);
  const plain = word.replace(/…$/, "");
  return (
    <div className="dm-trace" data-state={chip.state} title={chip.state === "done" ? plain : undefined}>
      {chip.state === "done" ? (
        <>
          <CheckIcon className="dm-i" weight="bold" aria-hidden />
          <span className="dm-sr">{plain}: {t(lang, "agentSheetToolDone")}</span>
        </>
      ) : <span className={chip.state === "run" ? "dm-agent-shimmer" : undefined}>{chip.state === "other" ? t(lang, "agentSheetToolOther") : word}</span>}
    </div>
  );
}

function Avatar() {
  return <span className="dm-agent-avatar" aria-hidden="true"><SunHorizonIcon className="dm-i" weight="fill" aria-hidden /></span>;
}

function Typing({ lang }: { lang: Lang }) {
  return (
    <div className="dm-msg" data-who="agent">
      <Avatar />
      <div className="dm-bubble dm-typing">
        <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
        <span className="dm-sr">{t(lang, "agentSheetWriting")}</span>
      </div>
    </div>
  );
}

// What the log draws, in time order. An answer card belongs under the agent's sentence that comes with it, so the card's
// own plain line is dropped when that sentence exists, and the card moves to it. Tool chips go where they happened.
type Item =
  | { key: string; kind: "chip"; chip: Chip }
  | { key: string; kind: "row"; row: Row; cards: Row[] };

function plan(rows: Row[], chips: Chip[]): Item[] {
  const ids = new Set(rows.map((r) => r.id));
  const at = (id: string | null) => chips.filter((c) => c.after === id).map((chip): Item => ({ key: chip.id, kind: "chip", chip }));
  const items: Item[] = [...at(null)];
  const carried = new Map<string, Row[]>();
  rows.forEach((row, i) => {
    if (row.kind === "answer") {
      // The next agent reply before the worker's next message takes this card.
      const next = rows.findIndex((r, j) => j > i && (r.kind === "agent" || r.kind === "user") && !r.interim);
      const home = next >= 0 && rows[next]?.kind === "agent" ? rows[next] : undefined;
      if (home) carried.set(home.id, [...(carried.get(home.id) ?? []), row]);
      else items.push({ key: row.id, kind: "row", row, cards: [] });
    } else items.push({ key: row.id, kind: "row", row, cards: carried.get(row.id) ?? [] });
    items.push(...at(row.id));
  });
  // A chip whose row has since gone (an interim line) goes last.
  items.push(...chips.filter((c) => c.after !== null && !ids.has(c.after)).map((chip): Item => ({ key: chip.id, kind: "chip", chip })));
  return items;
}

// The conversation, a log that isn't live. Chat shows bubbles; voice shows only what needs a tap (the cards), since its
// words are the captions. Each row is React text, never HTML.
export function Transcript({ lang, name, rows, chips, chat, busy, slow, onRetry, noisy, onNoisy }: { lang: Lang; name: string; rows: Row[];
  chips: Chip[]; chat: boolean; busy: boolean; slow: boolean; onRetry: (id: string) => void; noisy: boolean; onNoisy: () => void }) {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = log.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: calm ? "auto" : "smooth" });
  }, [rows, chips, noisy, busy]);

  const working = chips.some((c) => c.state === "run");
  const tail = rows.at(-1);
  const waitingForWords = tail?.kind === "agent" && tail.streaming === true && shownText(tail.text, tail.lang ?? lang, true) === "";
  const typing = chat && ((busy && !working) || waitingForWords);

  const newest = rows.findLast((r) => r.kind === "card" && (r.card !== undefined || r.pending))?.id;
  const draw = (item: Item) => {
    // The entry card is the trace of prepare_entry (waiting, then filled), so the tool's pill would say it twice. A failure keeps its pill.
    if (item.kind === "chip") return item.chip.tool === "prepare_entry" && item.chip.state !== "other" ? null : <TraceChip key={item.key} lang={lang} chip={item.chip} />;
    const { row, cards } = item;
    if (row.kind === "user") {
      if (!chat) return null;
      return (
        <div key={item.key} className="dm-msg" data-who="user" data-interim={row.interim || undefined}>
          <div className="dm-bubble"><span className="dm-sr">{name}: </span>{row.text}</div>
          {row.failed && (
            <div className="dm-agent-failed">
              <span className="dm-note" role="status">{t(lang, "agentChatNotSent")}</span>
              <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={() => onRetry(row.id)}>
                <ArrowsClockwiseIcon className="dm-i" weight="bold" aria-hidden />
                {t(lang, "agentChatRetry")}
              </button>
            </div>
          )}
        </div>
      );
    }
    if (row.kind === "card" && (row.card || row.pending)) {
      // Only the newest card asks for a yes. An older one nobody answered is muted, and a tap on it goes to the newest.
      const latest = row.id === newest;
      const superseded = !latest && row.card !== undefined && row.cardState === undefined;
      return (
        <div key={item.key} className="dm-msg" data-who="agent" data-latest-card={latest || undefined}>
          <Avatar />
          <div className="dm-msg-col">
            <div className="dm-cardbox" onClick={superseded ? () => log.current?.querySelector("[data-latest-card]")
              ?.scrollIntoView({ block: "nearest", behavior: "smooth" }) : undefined}>
              <CardRow lang={lang} row={row} chat={chat} superseded={superseded} />
            </div>
          </div>
        </div>
      );
    }
    // An answer with no reply after it: the card's own line is the sentence, but only once the agent has stopped working,
    // since a reply is probably on its way and would replace it.
    const alone = row.kind === "answer";
    // The scheme and help cards have no drawing (answer-card.tsx), so in voice they would leave an avatar with nothing beside it.
    const answers = (alone && row.answer ? [row] : cards).filter((a) => a.answer !== undefined && DRAWN.has(a.answer.kind));
    const words = alone ? (!busy || slow ? row.text : "") : shownText(row.text, row.lang ?? lang, row.streaming === true);
    const bubble = chat && words !== "";
    if (!bubble && answers.length === 0) return null;
    return (
      <div key={item.key} className="dm-msg" data-who="agent">
        <Avatar />
        <div className="dm-msg-col">
          {bubble && (
            <div className="dm-bubble">
              <span className="dm-sr">{t(lang, "agentSheetAgent")}: </span>
              {words}
              {row.cut && <span className="dm-agent-cut"> {t(lang, "agentSheetStopped")}</span>}
            </div>
          )}
          {answers.map((a) => (a.answer ? <AnswerCard key={a.id} card={a.answer} /> : null))}
          {bubble && !alone && !row.streaming && <SpeakerButton text={row.text} lang={row.lang ?? lang} ui={lang} />}
          {bubble && alone && <SpeakerButton text={row.text} lang={row.answer?.lang ?? lang} ui={lang} />}
        </div>
      </div>
    );
  };

  return (
    <div className="dm-agent-log" role="log" aria-live="off" tabIndex={0} ref={log}>
      {chat && rows.length === 0 && <div className="dm-agent-empty" aria-hidden="true"><Avatar /></div>}
      {plan(rows, chips).map(draw)}
      {typing && <Typing lang={lang} />}
      {chat && busy && slow && <p className="dm-note dm-agent-slow">{t(lang, "agentSheetNoReply")}</p>}
      {noisy && (
        <button type="button" className="dm-btn dm-btn-secondary dm-agent-noisy dm-press" onClick={onNoisy}>
          <KeyboardIcon className="dm-i" weight="bold" aria-hidden />
          {t(lang, "agentChatNoisy")}
        </button>
      )}
    </div>
  );
}

// The voice screen: the orb, the state in big words, and the last thing heard and said as captions.
export function VoiceStage({ lang, name, state, word, quiet, rows, read, live }: { lang: Lang; name: string; state: OrbState;
  word: string; quiet: boolean; rows: Row[]; read: () => number; live: boolean }) {
  const heard = rows.findLast((r) => r.kind === "user" && r.text !== "");
  const said = rows.findLast((r) => r.kind === "agent" && shownText(r.text, r.lang ?? lang, r.streaming === true) !== "");
  const caps = [heard, said].filter((r): r is Row => r !== undefined).sort((a, b) => rows.indexOf(a) - rows.indexOf(b));
  return (
    <section className="dm-voice">
      <Orb state={state} read={read} live={live} />
      <p className="dm-voice-state" data-quiet={quiet || undefined}>{word}</p>
      <div className="dm-voice-caps">
        {caps.map((r) => (
          <p key={r.id} className="dm-cap" data-who={r.kind} data-interim={r.interim || undefined}>
            <span className="dm-cap-who">{r.kind === "user" ? name : t(lang, "agentSheetAgent")}</span>
            <span className="dm-cap-text">{r.kind === "agent" ? shownText(r.text, r.lang ?? lang, r.streaming === true) : r.text}</span>
          </p>
        ))}
      </div>
    </section>
  );
}
