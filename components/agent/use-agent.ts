"use client";

import { type HookCallbacks, type HookOptions, useConversationControls, useConversationInput } from "@elevenlabs/react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AnswerCard } from "@/lib/agent/answers";
import { handoffLine, recallToday, rememberMessage } from "@/lib/agent/chat-store";
import { MAX_DURATION_S, QUIET_END_S, READBACK_FALLBACK } from "@/lib/agent/config";
import type { Mode } from "@/lib/agent/config";
import { noisyChip } from "@/lib/agent/suggestions";
import { type Ending, endingOf } from "@/lib/agent/endings";
import { type NavigationHold, navigationHold } from "@/lib/agent/hold";
import type { ProcedureName } from "@/lib/agent/procedures";
import type { ToolContext } from "@/lib/agent/tools";
import { activityAfterAgentSpeech } from "@/lib/agent/stream";
import { type AgentCard, type Turns, start, step, type TurnEvent } from "@/lib/agent/turns";
import type { Lang } from "@/lib/engine/types";
import { languageOf } from "@/lib/engine/languages";
import type { Card } from "@/lib/record/record";
import { useRefresh, useSheet } from "@/lib/use-sheet";
import { preloadOrb } from "./bars";
import { type Draft, draftOf } from "./draft";
import { toolHandlers } from "./handlers";
import { playReadback, stopReadback } from "./readback-player";

// What the worker sees, one phase at a time (spec 7.6). "live" is a connected conversation, and its finer states
// (listening, speaking, thinking, mic off...) are worked out from the fields below.
export type Phase = "idle" | "starting" | "disclosure" | "mic" | "mic_refused" | "no_key" | "limit" | "offline" | "live" | "ended";
export type Row = { id: string; kind: "user" | "agent" | "card" | "answer"; text: string; cut?: boolean; interim?: boolean;
  streaming?: boolean;
  // An agent row's language, for the speaker button; a worker row the agent never got, which can be sent again.
  lang?: Lang; failed?: boolean;
  responseId?: string; answer?: AnswerCard;
  // A card row: the card, and how the record has since decided it (set by the window's daymark:card events).
  card?: AgentCard; cardState?: "saved" | "crossed" | "undone";
  // A card row whose tool call has landed and whose card hasn't: it shows `draft` at once, and the card fills it in place.
  pending?: boolean; draft?: Draft };
// A card in the transcript, once for each card id.
const cardRow = (card: AgentCard): Row => ({ id: `card-${card.id}`, kind: "card", text: card.text, card });
// A conversation that ends or is replaced leaves no reply streaming: a row still marked so would hide its last word and
// keep the typing dots up for good.
const settled = (all: Row[]): Row[] => (all.some((r) => r.streaming) ? all.map((r) => (r.streaming ? { ...r, streaming: false } : r)) : all);
// The worker's final words take the place of the line that showed them tentatively, so a reply that began streaming first
// does not end up above the question. A tentative line with anything but replies after it is stale, and just goes.
const withFinal = (all: Row[], row: Row): Row[] => {
  const at = all.findIndex((r) => r.interim);
  if (at < 0) return [...all, row];
  if (all.slice(at + 1).every((r) => r.kind === "agent")) return [...all.slice(0, at), row, ...all.slice(at + 1)];
  return [...all.filter((r) => !r.interim), row];
};
// `after` is the row the chip came after, so the transcript can show it in time order, before the answer it produced.
export type Chip = { id: string; tool: string; state: "run" | "done" | "other"; after: string | null };
export type Worker = { name: string; lang: Lang; demoSlug: "ramesh" | "selvi" | null };

// ---- openAgent: the module-level entry the dock, first run and Task 11 call ----------------------------------------
type Request = { mode: Mode; opts: { procedures?: ProcedureName[]; context?: string }; n: number };
let request: Request | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export function openAgent(mode: Mode, opts: Request["opts"] = {}): void {
  request = { mode, opts, n: (request?.n ?? 0) + 1 };
  for (const listener of listeners) listener();
}

type Ticket = { mode: Mode; token?: string; signedUrl?: string; conversationId: string; context: string;
  startProcedureIds: string[] };
const DISCLOSED = "daymark:agent-disclosed";
const CONNECT_TIMEOUT_MS = 15_000;
// The agent's own limit on a client tool is 20 seconds (tools.ts); the card's slow path (card-tools) goes to 20 as well.
const TOOL_TIMEOUT_MS = 25_000;
const isLang = (code: unknown): code is Lang => typeof code === "string" && languageOf(code) !== null;
// Every language with a voice is a preset on the agent (lib/agent/body.ts), so it can start in it. A chat-only language
// starts with the agent's default, and the context line names the worker's language. The cast is there because the SDK's
// type leaves out codes the API takes, such as "or".
type OverrideLang = NonNullable<NonNullable<NonNullable<HookOptions["overrides"]>["agent"]>["language"]>;
const overrideLang = (code: Lang): OverrideLang | undefined =>
  languageOf(code)?.voice === "agent" ? (code as OverrideLang) : undefined;
// A flag in localStorage, in try/catch: private windows and cleared data can make it throw. Plan 03's consent stays
// the real gate.
const wasDisclosed = () => {
  try {
    return localStorage.getItem(DISCLOSED) === "1";
  } catch {
    return false;
  }
};
const markDisclosed = () => {
  try {
    localStorage.setItem(DISCLOSED, "1");
  } catch {
    // The sheet shows again next time, which is the safe way to fail.
  }
};
const post = (path: string, body: object) => fetch(path, { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify(body) });
const PRE_LIVE: readonly Phase[] = ["starting", "disclosure", "mic", "mic_refused", "no_key", "limit", "offline"];
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Closing the agent's sheet is a history traversal (lib/use-sheet.ts), and a router.push sent in the same tick is undone by
// it. So a screen opens only after the traversal has landed. Whichever of the popstate or the timer comes first runs `go`,
// once. Shared by the agent and the answer cards' links, which both close the sheet before they open a screen.
export function leaveSheet(sheet: Pick<ReturnType<typeof useSheet>, "open" | "onOpenChange">, go: () => void): void {
  if (!sheet.open) return go();
  let gone = false;
  const once = () => {
    if (gone) return;
    gone = true;
    window.removeEventListener("popstate", once);
    setTimeout(go, 0);
  };
  window.addEventListener("popstate", once);
  setTimeout(once, 1500); // no traversal came (the sheet was already closed): go anyway
  sheet.onOpenChange(false);
}

// The whole conversation: tickets, mic, disclosure, the SDK's callbacks, the turns and the clocks. The sheet only draws
// what this returns.
export function useAgent(worker: Worker, workerMark: string) {
  const sheet = useSheet("agent");
  const router = useRouter();
  const pathname = usePathname();
  const refresh = useRefresh();
  const controls = useConversationControls();
  const input = useConversationInput();
  const asked = useSyncExternalStore(subscribe, () => request, () => null);

  const [phaseState, setPhaseState] = useState<Phase>("idle");
  const [mode, setMode] = useState<Mode>("voice");
  const [ending, setEnding] = useState<Ending | null>(null);
  const [limit, setLimit] = useState<{ until: string | null; mode: Mode } | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [chips, setChips] = useState<Chip[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [thinkingSince, setThinkingSince] = useState<number | null>(null);
  const [activityAt, setActivityAt] = useState(0);
  // The quiet clock, for the callbacks: when the worker last acted, whether they are waiting on the agent, and whether the
  // agent's current speech began unprompted (its own question to a silent worker, say).
  const activityRef = useRef(0);
  const pendingRef = useRef(false);
  const proactiveRef = useRef(false);
  const speakingRef = useRef(false);
  const mark = useCallback((at: number) => {
    activityRef.current = at;
    setActivityAt(at);
  }, []);
  const [connectedAt, setConnectedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [announce, setAnnounce] = useState(""); // a chat reply, for the screen reader

  const run = useRef(0); // each start gets a number, and callbacks of an older one are dropped
  const connectedRun = useRef(0);
  const endedRun = useRef(0); // the run that has ended: the app's own ending wins over the SDK's disconnect after it
  const want = useRef(false); // false once the worker has ended or closed this start
  const ticket = useRef<Ticket | null>(null);
  const last = useRef<Request | null>(null);
  const lang = useRef<Lang>(worker.lang);
  const modeRef = useRef<Mode>("voice");
  const turns = useRef<Turns | null>(null);
  const lastUser = useRef("");
  const guardrail = useRef(false);
  const connectTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const vadTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pendingSend = useRef<{ text: string; answer: boolean; id: string } | null>(null);
  // Text this app sent that the agent will echo back as a user message: the echo is dropped, since the row is already shown
  // and the turns already have the words (or, for a suggestion, must never have them).
  const echoes = useRef<string[]>([]);
  // The line that carries a conversation across a switch of mode, sent once the new session connects.
  const handoff = useRef("");
  const nextId = useRef(0);
  const [noisy, setNoisy] = useState(false);
  // Voice turns that gave nothing, one after another: the worker's words came back empty, or the agent had to speak up
  // again into a silent line. Two in a row offer typing. A turn with words clears it.
  const emptyTurns = useRef(0);
  const agentSpoke = useRef(false);
  const [hushed, setHushed] = useState(false);
  const [typeFocus, setTypeFocus] = useState(false);
  const hear = useCallback((words: boolean) => {
    emptyTurns.current = words ? 0 : emptyTurns.current + 1;
    setHushed(emptyTurns.current >= 2);
  }, []);
  // The chat is kept per worker, by the layout's mark, so a worker who takes over the browser never recalls another's chat.
  const memory = `daymark:agent-chat:${workerMark}`;

  const dispatch = useCallback((event: TurnEvent) => {
    const next = step(turns.current ?? start(modeRef.current, READBACK_FALLBACK[modeRef.current]), event);
    turns.current = next;
    setNoisy(noisyChip(next.slots.at(-1) ?? null, "voice") !== null);
  }, []);
  const phaseRef = useRef<Phase>("idle");
  const inputRef = useRef(input);
  const refreshRef = useRef(refresh);
  const rowsRef = useRef(rows);
  const lastRowId = () => rowsRef.current.findLast((r) => !r.interim)?.id ?? null;
  useEffect(() => {
    rowsRef.current = rows;
    phaseRef.current = phaseState;
    inputRef.current = input;
    refreshRef.current = refresh;
  });

  // The app reads a card back itself while READBACK_FALLBACK is on. In chat nothing is played: the caption shows under
  // the agent's reply and the card opens at once. In voice the player mutes the mic, speaks, and opens the card when it ends.
  // In voice, speech of the agent's own that is still going (its "one moment" before a tool call) finishes first: the read-back
  // starts when it stops, or after 6 seconds if the line never says so.
  const afterSpeech = useRef<(() => void) | null>(null);
  const readBack = useCallback((card: AgentCard) => {
    const end = () => dispatch({ type: "readback_end", cardId: card.id, at: Date.now() });
    if (modeRef.current === "chat") return end();
    const play = () => playReadback(card, { bcp47: languageOf(lang.current)?.speech ?? "en-IN", isMuted: () => inputRef.current.isMuted,
      setMuted: (muted) => inputRef.current.setMuted(muted), duck: (on) => controls.setVolume({ volume: on ? 0 : 1 }), onEnd: end });
    if (!speakingRef.current) return play();
    const go = () => {
      if (afterSpeech.current !== go) return;
      afterSpeech.current = null;
      play();
    };
    afterSpeech.current = go;
    setTimeout(go, 6000);
  }, [dispatch, controls]);

  // A screen the agent opens waits while an answer card from the same turn is on show (lib/agent/hold.ts). The hold is made
  // once and goes through the latest sheet and router.
  // Two screens asked for in one turn leave the sheet once and open the last, not a push for each. A screen that is already
  // showing is not pushed again.
  const goRef = useRef<(path: string) => void>(() => {});
  const leaving = useRef<string | null>(null);
  useEffect(() => {
    goRef.current = (path) => {
      if (leaving.current !== null) {
        leaving.current = path;
        return;
      }
      leaving.current = path;
      leaveSheet(sheet, () => {
        const to = leaving.current;
        leaving.current = null;
        if (to !== null && to !== `${window.location.pathname}${window.location.search}`) router.push(to);
      });
    };
  });
  const holdRef = useRef<NavigationHold | null>(null);
  const hold = useCallback((): NavigationHold => (holdRef.current ??= navigationHold((path) => goRef.current(path))), []);

  // ---- one place for what is sent to the agent ---------------------------------------------------------------------
  // The live conversation can trail onConnect by a moment, so a send that throws is tried again for two seconds.
  const sendSoon = useCallback((text: string) => {
    const go = (tries: number) => {
      try {
        controls.sendContextualUpdate(text);
      } catch {
        if (tries > 0) setTimeout(() => go(tries - 1), 100);
      }
    };
    go(20);
  }, [controls]);

  // Hands one typed message to the agent. A throw marks the row, which can then be sent again.
  const deliver = useCallback((text: string, id: string) => {
    const at = Date.now();
    setThinkingSince(at);
    mark(at);
    pendingRef.current = true;
    try {
      controls.sendUserMessage(text);
      echoes.current.push(text);
      setRows((all) => all.map((r) => (r.id === id && r.failed ? { ...r, failed: false } : r)));
    } catch {
      pendingRef.current = false;
      setThinkingSince(null);
      setRows((all) => all.map((r) => (r.id === id ? { ...r, failed: true } : r)));
    }
  }, [controls, mark]);

  // `answer` is false for a suggestion chip: its words are shown and sent, but they are never the worker's answer to a card.
  // `shown` is the id of a row that already shows the text (a message held while a new conversation connected).
  const sendUser = useCallback((text: string, answer = true, shown?: string) => {
    const id = shown ?? `u${(nextId.current += 1)}`;
    if (answer) {
      lastUser.current = text;
      dispatch({ type: "user_words", text, at: Date.now() });
    }
    if (!shown) setRows((all) => [...all, { id, kind: "user", text }]);
    rememberMessage(memory, { role: "worker", text, at: Date.now() });
    deliver(text, id);
  }, [deliver, dispatch, memory]);

  // ---- an ending ---------------------------------------------------------------------------------------------------
  const finish = useCallback((why: Ending, my: number) => {
    // The app names its own endings (Quiet, 15 s without a connection), and endSession() makes the SDK report a "user"
    // disconnect afterwards. The first ending of a run is the one that counts.
    if (my !== run.current || endedRun.current === my) return;
    endedRun.current = my;
    clearTimeout(connectTimer.current);
    want.current = false;
    afterSpeech.current = null;
    stopReadback();
    hold().turnEnded(); // a screen still held when the conversation ends opens anyway
    dispatch({ type: "ended", at: Date.now() });
    setSpeaking(false);
    setUserSpeaking(false);
    setThinkingSince(null);
    setChips((all) => all.map((c) => (c.state === "run" ? { ...c, state: "other" } : c)));
    setRows((all) => settled(all.filter((row) => !row.interim)));
    setEnding(why);
    setPhaseState("ended");
    // The chat's next message starts a new conversation by itself; voice waits for a tap.
  }, [dispatch, hold]);

  const endNow = useCallback((app: "user" | "quiet") => {
    const my = run.current;
    try {
      controls.endSession();
    } catch {
      // Nothing was open yet.
    }
    finish(endingOf({ reason: "user", app }), my);
  }, [controls, finish]);

  // ---- client tools: each declared tool runs its handler with this conversation's context -----------------------------
  const contextFor = (conversationId: string, draftId?: string): ToolContext => ({
    lang: lang.current,
    mode: modeRef.current,
    conversationId,
    turns: { get: () => turns.current ?? start(modeRef.current, READBACK_FALLBACK[modeRef.current]), dispatch },
    lastUserText: () => lastUser.current,
    now: () => Date.now(),
    sleep,
    // The sheet shrinks to the pill, and the screen opens behind it, once the turn's answer card has had its say.
    navigate: (path) => hold().navigate(path),
    // The card fills the row the call opened, in place, so what was already on screen stays and the rest fills in.
    showCard: (card) => setRows((all) => {
      const shown = all.some((r) => r.card?.id === card.id);
      if (shown) return all.filter((r) => r.id !== draftId || !r.pending);
      return all.some((r) => r.id === draftId && r.pending) ? all.map((r) => (r.id === draftId ? { ...cardRow(card), id: r.id } : r))
        : [...all, cardRow(card)];
    }),
    readBack,
    showAnswer: (card) => {
      hold().answerShown();
      setRows((all) => [...all, { id: `answer-${card.id}`, kind: "answer", text: card.say, answer: card }]);
    },
    contextUpdate: (line) => sendSoon(line),
  });

  const clientToolsFor = (conversationId: string): NonNullable<HookOptions["clientTools"]> => Object.fromEntries(
    Object.entries(toolHandlers).map(([tool, handler]) => [tool, async (params: Record<string, unknown>) => {
      const chip = `t${(nextId.current += 1)}`;
      setThinkingSince(null);
      mark(Date.now());
      pendingRef.current = true;
      setChips((all) => [...all, { id: chip, tool, state: "run", after: lastRowId() }]);
      // A card is coming. It takes its place now, with what the call already says, instead of after the record's answer.
      const draftId = tool === "prepare_entry" ? `draft-${chip}` : undefined;
      if (draftId) setRows((all) => [...all, { id: draftId, kind: "card", text: "", pending: true, draft: draftOf(params, lang.current) }]);
      let cutoff: ReturnType<typeof setTimeout> | undefined;
      try {
        // A call that never comes back would leave the chip and the quiet clock stuck, and the agent waiting: it is answered
        // as failed after TOOL_TIMEOUT_MS.
        const result = await Promise.race([handler(params, contextFor(conversationId, draftId)),
          new Promise<never>((_, reject) => { cutoff = setTimeout(() => reject(new Error("tool timeout")), TOOL_TIMEOUT_MS); })]);
        setChips((all) => all.map((c) => (c.id === chip ? { ...c, state: "error" in result ? "other" : "done" } : c)));
        setThinkingSince(Date.now());
        return JSON.stringify(result);
      } catch {
        setChips((all) => all.map((c) => (c.id === chip ? { ...c, state: "other" } : c)));
        return JSON.stringify({ error: "failed" });
      } finally {
        clearTimeout(cutoff);
        // No card came (the record refused, or the call failed): the placeholder goes.
        if (draftId) setRows((all) => all.filter((r) => r.id !== draftId || !r.pending));
      }
    }]));

  // ---- the SDK's callbacks -----------------------------------------------------------------------------------------
  const callbacksFor = (my: number): HookCallbacks => {
    const mine = () => my === run.current;
    // A response id belongs to its conversation: rows outlive a conversation, and a later one may reuse an id.
    const scoped = (id: string | undefined) => (id === undefined ? undefined : `${my}:${id}`);
    return {
      onConnect: () => {
        if (!mine()) return;
        // A session that connects after the sheet closed, or after the worker ended it, is ended at once.
        if (!want.current) {
          controls.endSession();
          return;
        }
        clearTimeout(connectTimer.current);
        connectedRun.current = my;
        const at = Date.now();
        setConnectedAt(at);
        mark(at);
        pendingRef.current = false;
        speakingRef.current = false;
        setNow(at);
        setPhaseState("live");
        if (modeRef.current === "voice") {
          try {
            input.setMuted(false);
          } catch {
            // The mic state isn't ready, and it starts unmuted.
          }
          navigator.vibrate?.(10);
        }
        if (ticket.current?.context) sendSoon(ticket.current.context);
        if (pendingSend.current !== null) {
          const held = pendingSend.current;
          pendingSend.current = null;
          setTimeout(() => sendUser(held.text, held.answer, held.id), 0);
        }
      },
      onDisconnect: (details) => {
        // Only a disconnect of the run that connected marks an ending; a failed start before connect is "no_connect".
        if (!mine()) return;
        if (connectedRun.current !== my) return finish("no_connect", my);
        if (guardrail.current) return finish("guardrail", my);
        const info = details.reason === "user" ? {} : { closeCode: details.closeCode, closeReason: details.closeReason };
        finish(endingOf({ reason: details.reason, ...info,
          contextType: details.reason === "user" ? undefined : details.context?.type }), my);
      },
      onError: () => {
        // A tool throwing turns the status to error mid-conversation, so only a failure before connect ends here.
        if (mine() && connectedRun.current !== my && phaseRef.current === "starting") finish("no_connect", my);
      },
      onMessage: (m) => {
        if (!mine()) return;
        const at = Date.now();
        if (m.role === "user") {
          // The echo of text this app typed in: its row is shown and its words are already in the turns.
          const echo = echoes.current.indexOf(m.message);
          if (echo >= 0) {
            echoes.current.splice(echo, 1);
            return;
          }
          // Silence and noise come back as "..." (live check). That is no turn of the worker's: it must not show as their words,
          // replace what they last said, or reach the turns and the saved chat. It counts as a turn that gave nothing.
          if (!/[\p{L}\p{N}]/u.test(m.message)) {
            hear(false);
            setRows((all) => all.filter((r) => !r.interim));
            setUserSpeaking(false);
            return;
          }
          hear(m.message.trim().length >= 2);
          rememberMessage(memory, { role: "worker", text: m.message, at });
          mark(at);
          pendingRef.current = true;
          lastUser.current = m.message;
          dispatch({ type: "user_words", text: m.message, at });
          const id = `u${(nextId.current += 1)}`;
          setRows((all) => withFinal(all, { id, kind: "user", text: m.message }));
          setUserSpeaking(false);
          setThinkingSince(at);
          return;
        }
        dispatch({ type: "agent_text", text: m.message, at });
        rememberMessage(memory, { role: "agent", text: m.message, at });
        setThinkingSince(null);
        if (modeRef.current === "chat") {
          setAnnounce(m.message);
          hold().turnEnded(); // the reply's last text: in chat the card goes as soon as it lands
        }
        // The whole message replaces the streamed parts of the same response. With no id on it, the reply still streaming is
        // the one it completes.
        const key = scoped(m.response_id);
        const fresh = `a${(nextId.current += 1)}`;
        setRows((all) => {
          const same = all.findLastIndex((r) => r.kind === "agent" && (key !== undefined ? r.responseId === key : r.streaming === true));
          const row: Row = { id: same >= 0 ? (all[same]?.id ?? fresh) : fresh, kind: "agent", text: m.message, responseId: key, lang: lang.current };
          return same >= 0 ? all.map((r, i) => (i === same ? row : r)) : [...all, row];
        });
      },
      onAgentChatResponsePart: (part) => {
        if (!mine()) return;
        setThinkingSince(null);
        // A reply grows a word at a time, so a conjunct is never split: the row keeps all the text, and the transcript
        // shows it up to the last space while it streams (shownWords).
        const key = scoped(part.response_id);
        const fresh = `a${(nextId.current += 1)}`;
        setRows((all) => {
          const same = part.type === "start" && key === undefined ? -1
            : all.findLastIndex((r) => r.kind === "agent" && (key !== undefined ? r.responseId === key : r.streaming === true));
          const prev = same >= 0 ? all[same] : undefined;
          // A part that arrives after the whole message has replaced its row, or a stop for no reply, adds nothing.
          if (part.type !== "start" && (prev === undefined ? part.type === "stop" : prev.streaming !== true)) return all;
          const text = part.type === "start" ? "" : `${prev?.text ?? ""}${part.text}`;
          const row: Row = { id: prev?.id ?? fresh, kind: "agent", text, responseId: key, streaming: part.type !== "stop", lang: lang.current };
          return prev ? all.map((r, i) => (i === same ? row : r)) : [...all, row];
        });
      },
      onModeChange: ({ mode: next }) => {
        if (!mine()) return;
        if (next === "speaking") {
          // Speech that no worker input is waiting on is the agent's own (the still-there question, say).
          proactiveRef.current = !pendingRef.current;
          pendingRef.current = false;
          speakingRef.current = true;
          setSpeaking(true);
          setThinkingSince(null);
        } else if (speakingRef.current) {
          speakingRef.current = false;
          const at = Date.now();
          afterSpeech.current?.(); // a card's read-back that waited for the agent to finish
          dispatch({ type: "speech_end", at });
          // The agent's own words into a silent line (not the first thing it says) count as a turn that gave nothing.
          if (proactiveRef.current && agentSpoke.current) hear(false);
          agentSpoke.current = true;
          hold().turnEnded(); // the change to listening: a screen the answer card held back opens now
          mark(activityAfterAgentSpeech({ now: at, lastActivity: activityRef.current, replyToWorker: !proactiveRef.current }));
          setSpeaking(false);
        }
      },
      onVadScore: ({ vadScore }) => {
        if (!mine() || vadScore <= 0.5) return;
        mark(Date.now());
        setUserSpeaking(true);
        clearTimeout(vadTimer.current);
        vadTimer.current = setTimeout(() => setUserSpeaking(false), 1200);
        dispatch({ type: "user_activity", at: Date.now() });
      },
      onIncomingEvent: (event) => {
        if (!mine() || event?.type !== "tentative_user_transcript") return;
        const text = String(event.tentative_user_transcription_event?.user_transcript ?? "");
        mark(Date.now());
        setUserSpeaking(true);
        setRows((all) => [...all.filter((r) => !r.interim), { id: "interim", kind: "user", text, interim: true }]);
      },
      onAgentResponseCorrection: (fix) => {
        if (!mine()) return;
        // The row of the reply that was cut keeps only the words it said: found by its response id, then by the words it was
        // sent with, and the latest reply only when neither names it.
        const key = scoped(fix.response_id);
        setRows((all) => {
          const named = key !== undefined ? all.findLastIndex((r) => r.kind === "agent" && r.responseId === key)
            : all.findLastIndex((r) => r.kind === "agent" && r.text.trim() === fix.original_agent_response.trim());
          const at = named >= 0 ? named : all.findLastIndex((r) => r.kind === "agent");
          return all.map((r, i) => (i === at ? { ...r, text: fix.corrected_agent_response, cut: true, streaming: false } : r));
        });
      },
      onAgentToolRequest: (req) => {
        if (!mine() || req.tool_name in toolHandlers) return;
        setThinkingSince(null);
        setChips((all) => (all.some((c) => c.id === req.tool_call_id) ? all
          : [...all, { id: req.tool_call_id, tool: req.tool_name, state: "run", after: lastRowId() }]));
      },
      onAgentToolResponse: (res) => {
        if (!mine()) return;
        // language_detection's result carries the conversation's language, in the JSON string full_tool_result.
        if ("full_tool_result" in res && res.tool_name === "language_detection") {
          try {
            const code = (JSON.parse(res.full_tool_result) as { language?: unknown }).language;
            if (isLang(code)) lang.current = code;
          } catch {
            // A result that isn't JSON leaves the language as it was.
          }
        }
        if (res.tool_name in toolHandlers) return;
        setChips((all) => all.map((c) => (c.id === res.tool_call_id ? { ...c, state: res.is_error ? "other" : "done" } : c)));
      },
      onGuardrailTriggered: () => {
        if (mine()) guardrail.current = true;
      },
    };
  };

  // ---- starting ----------------------------------------------------------------------------------------------------
  const connect = (my: number) => {
    const t = ticket.current;
    if (!t || my !== run.current) return;
    setPhaseState("starting");
    clearTimeout(connectTimer.current);
    connectTimer.current = setTimeout(() => {
      if (my !== run.current || connectedRun.current === my) return;
      try {
        controls.endSession();
      } catch {
        // Nothing was open yet.
      }
      finish(endingOf({ app: "timeout" }), my);
    }, CONNECT_TIMEOUT_MS);
    const chat = modeRef.current === "chat";
    const base = {
      ...callbacksFor(my),
      clientTools: clientToolsFor(t.conversationId),
      startProcedureIds: t.startProcedureIds,
      overrides: { agent: { language: overrideLang(lang.current) }, ...(chat ? { conversation: { textOnly: true } } : {}) },
      ...(chat ? { textOnly: true } : {}),
    };
    if (t.token) controls.startSession({ ...base, conversationToken: t.token, connectionType: "webrtc" });
    else if (t.signedUrl) controls.startSession({ ...base, signedUrl: t.signedUrl, connectionType: "websocket" });
    else finish("no_connect", my);
  };

  // The mic, asked for by the app itself and let go at once, so a refusal costs nothing.
  const askMic = async (my: number) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      for (const track of stream.getTracks()) track.stop();
    } catch {
      if (my === run.current) setPhaseState("mic_refused");
      return;
    }
    if (my === run.current) connect(my);
  };

  const withMic = async (my: number) => {
    if (modeRef.current === "chat") return connect(my);
    // ponytail: Talk opens voice in every language for now. No language's voice start has failed yet (the voice rows
    // wait for the spike's Step 7), so nothing switches a language to chat here. When one fails, send it to chat here.
    let granted = false;
    try {
      granted = (await navigator.permissions.query({ name: "microphone" as PermissionName })).state === "granted";
    } catch {
      // No Permissions API for the mic: the sheet asks.
    }
    if (my !== run.current) return;
    if (granted) await askMic(my);
    else setPhaseState("mic");
  };

  const afterTicket = async (my: number) => {
    if (my !== run.current) return;
    if (!wasDisclosed()) {
      setPhaseState("disclosure");
      return;
    }
    await withMic(my);
  };

  const getTicket = async (my: number, r: Request, retried = false): Promise<void> => {
    let res: Response;
    try {
      res = await post("/api/agent/session", { mode: r.mode, ...(r.opts.procedures ? { procedures: r.opts.procedures } : {}) });
    } catch {
      handoff.current = "";
      if (my === run.current) {
        if (navigator.onLine) finish("no_connect", my);
        else setPhaseState("offline");
      }
      return;
    }
    if (my !== run.current) return;
    if (res.status === 200) {
      const body = (await res.json()) as Ticket;
      if (my !== run.current) return;
      ticket.current = { ...body, context: [body.context, r.opts.context, handoff.current].filter(Boolean).join("\n") };
      handoff.current = "";
      return afterTicket(my);
    }
    const reason = ((await res.json().catch(() => null)) as { reason?: string; until?: string } | null) ?? {};
    if (res.status === 401 && !retried && worker.demoSlug) {
      // A demo visitor with no cookie yet: take the demo worker's cookie and ask once more.
      await post("/api/demo", { slug: worker.demoSlug }).catch(() => null);
      return getTicket(my, r, true);
    }
    // The ticket failed, so the line carried over from the last session has no session to ride into.
    handoff.current = "";
    if (res.status === 403 && reason.reason === "no_consent") {
      // Plan 03's consent step. Nothing connected, and hand entry carries on.
      run.current += 1;
      want.current = false;
      setPhaseState("idle");
      leaveSheet(sheet, () => router.push("/privacy"));
    } else if (res.status === 429) {
      setLimit({ until: reason.until ?? null, mode: r.mode });
      setPhaseState("limit");
    } else if (res.status === 503 && reason.reason === "key_not_set") setPhaseState("no_key");
    // The controller's note on Task 4's route: 400 bad_request, 403 cross_site (never read as no_consent) and 502
    // provider_error end as Dropped, with hand entry carrying on. Any other refusal is Couldn't connect.
    else if (res.status === 400 || res.status === 502 || res.status === 403) finish("dropped", my);
    else finish("no_connect", my);
  };

  const begin = (r: Request) => {
    run.current += 1;
    const my = run.current;
    // The old run's finish() is skipped now that the run has moved on, so a screen it still holds opens here, and a read-back
    // it started stops (and gives the mic back) instead of speaking into the new conversation.
    afterSpeech.current = null;
    stopReadback();
    hold().turnEnded();
    try {
      controls.endSession();
    } catch {
      // Nothing was open.
    }
    last.current = r;
    emptyTurns.current = 0;
    agentSpoke.current = false;
    setHushed(false);
    setTypeFocus(false);
    want.current = true;
    guardrail.current = false;
    ticket.current = null;
    echoes.current = [];
    if (turns.current && turns.current.mode !== r.mode) {
      dispatch({ type: "mode", mode: r.mode, fallback: READBACK_FALLBACK[r.mode], at: Date.now() });
    }
    modeRef.current = r.mode;
    // The orb's chunk loads while the ticket and the connection are made, so it is ready when listening starts.
    if (r.mode === "voice") preloadOrb();
    lang.current = worker.lang;
    setMode(r.mode);
    setEnding(null);
    setLimit(null);
    setChips([]);
    setSpeaking(false);
    setUserSpeaking(false);
    setThinkingSince(null);
    // The first start of a visit brings today's chat back, above whatever this one adds.
    setRows((all) => (all.length > 0 ? settled(all.filter((row) => !row.interim))
      : recallToday(memory, new Date()).map((m, i): Row => (m.role === "worker" ? { id: `h${i}`, kind: "user", text: m.text }
        : { id: `h${i}`, kind: "agent", text: m.text, lang: worker.lang }))));
    sheet.show(null);
    if (!navigator.onLine) {
      setPhaseState("offline");
      return;
    }
    setPhaseState("starting");
    void getTicket(my, r);
  };

  // A tap on Talk or Type, or any other caller of openAgent: askedRef (set below, once switchMode exists) decides what it does.
  const askedRef = useRef<(r: Request) => void>(() => {});
  const seen = useRef(0);

  // The sheet closing before a conversation is live cancels the start (a start that connects later is ended at once).
  // A live conversation shrinks to the pill instead.
  const closedEarly = !sheet.open && PRE_LIVE.includes(phaseState);
  useEffect(() => {
    if (!closedEarly || !want.current) return;
    run.current += 1;
    want.current = false;
    afterSpeech.current = null;
    stopReadback();
    clearTimeout(connectTimer.current);
    try {
      controls.endSession();
    } catch {
      // Nothing was open yet.
    }
  }, [closedEarly, controls]);
  const phase: Phase = closedEarly ? "idle" : phaseState;
  // ---- the clocks --------------------------------------------------------------------------------------------------
  useEffect(() => {
    if (phase !== "live") return;
    // The clock event lets an answer that ran past its 8 seconds leave its card to the tick, so the noisy-site chip can show
    // while the line is quiet.
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      dispatch({ type: "clock", at });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, dispatch]);

  const working = chips.some((c) => c.state === "run");
  const muted = mode === "voice" && input.isMuted;
  // The worker's turn in voice with nothing happening: the quiet clock runs only then, and only in voice.
  const waiting = phase === "live" && mode === "voice" && !speaking && !userSpeaking && !working && !muted && thinkingSince === null;
  const quietFor = waiting ? Math.floor((now - activityAt) / 1000) : 0;
  const quietLeft = waiting && quietFor >= QUIET_END_S / 2 ? Math.max(0, QUIET_END_S - quietFor) : null;
  const minutesLeft = phase === "live" && mode === "voice" && now - connectedAt >= (MAX_DURATION_S - 120) * 1000
    ? Math.max(1, Math.ceil((MAX_DURATION_S * 1000 - (now - connectedAt)) / 60_000)) : null;
  const thinkingFor = thinkingSince === null ? 0 : Math.floor((now - thinkingSince) / 1000);

  useEffect(() => {
    if (waiting && quietFor >= QUIET_END_S) endNow("quiet");
  }, [waiting, quietFor, endNow]);

  // One short context line on each screen change while a conversation is live.
  const shown = useRef(pathname);
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (phase === "live") sendSoon(`Context update: the worker opened ${pathname}.`);
  }, [pathname, phase, sendSoon]);

  // The tick, the cross and Undo report through the window, so the turns know each card's state.
  useEffect(() => {
    const onCard = (event: Event) => {
      const { id: cardId, status } = (event as CustomEvent<{ id: string; status: "saved" | "crossed" | "undone" }>).detail;
      dispatch({ type: status, cardId, at: Date.now() });
      setRows((all) => all.map((r) => (r.card?.id === cardId ? { ...r, cardState: status } : r)));
      refreshRef.current();
      if (phaseRef.current === "live") {
        sendSoon(`Context update: card ${cardId} was ${status}.`);
      }
    };
    // An Undo makes the same input into a new card, and it comes back into the conversation the old one was in.
    const onAgain = (event: Event) => {
      const { was, card } = (event as CustomEvent<{ was: string; card: Card }>).detail;
      if (!turns.current?.slots.some((s) => s.card.id === was)) return;
      const next: AgentCard = { id: card.id, kind: "entry", say: card.say, text: card.text, numbers: card.numbers, hash: card.hash };
      // The same Undo can report twice, and a conversation that has ended has no voice to read the card in.
      if (rowsRef.current.some((r) => r.card?.id === next.id)) return;
      dispatch({ type: "card", card: next, reread: false, at: Date.now() });
      setRows((all) => (all.some((r) => r.card?.id === next.id) ? all : [...all, cardRow(next)]));
      if (READBACK_FALLBACK[modeRef.current] && phaseRef.current === "live") readBack(next);
    };
    window.addEventListener("daymark:card", onCard);
    window.addEventListener("daymark:card-again", onAgain);
    return () => {
      window.removeEventListener("daymark:card", onCard);
      window.removeEventListener("daymark:card-again", onAgain);
    };
  }, [dispatch, sendSoon, readBack]);

  // After a drop or the time limit, the chat's next message starts a new conversation without a tap, and goes in once it
  // connects. `id` is the row that already shows it, if there is one.
  const resume = (text: string, answer: boolean, id?: string) => {
    const r = last.current;
    if (!r || mode !== "chat" || (phase !== "ended" && phase !== "idle")) return;
    const row = id ?? `u${(nextId.current += 1)}`;
    if (!id) setRows((all) => [...all, { id: row, kind: "user", text }]);
    else setRows((all) => all.map((x) => (x.id === id ? { ...x, failed: false } : x)));
    pendingSend.current = { text, answer, id: row };
    begin(r);
  };

  const send = (text: string, answer: boolean) => {
    const trimmed = text.trim();
    if (trimmed === "") return;
    if (phase === "live") return sendUser(trimmed, answer);
    resume(trimmed, answer);
  };

  // Talk and Type swap: this session ends and the other starts, with the cards as they are (a `mode` event, never `ended`),
  // and the new one is told the last turns and the card still open.
  const switchMode = (to: Mode) => {
    const r = last.current;
    if (!r || r.mode === to) return;
    const text = rows.filter((row) => (row.kind === "user" || row.kind === "agent") && !row.interim && row.text !== "")
      .map((row) => ({ role: row.kind === "user" ? "worker" as const : "agent" as const, text: row.text }));
    const t = turns.current;
    handoff.current = handoffLine(text, t?.slots.find((s) => s.card.id === t.open)?.card ?? null);
    begin({ ...r, mode: to });
  };

  // Talk or Type tapped again while that conversation is live or still connecting (a double tap, the dock under the pill)
  // brings the sheet back instead of ending it and asking for a second ticket. The other mode swaps, as its own button does.
  // A request that names a procedure (the first run) always starts its own.
  useEffect(() => {
    askedRef.current = (r) => {
      const going = want.current && (phaseRef.current === "live" || phaseRef.current === "starting") && last.current !== null;
      if (!going || r.opts.procedures !== undefined) return begin(r);
      if (last.current?.mode === r.mode) sheet.show(null);
      else switchMode(r.mode);
    };
  });
  // After the effect above in the same commit, so a request made before the sheet mounted is read by the latest.
  useEffect(() => {
    if (!asked || asked.n === seen.current) return;
    seen.current = asked.n;
    askedRef.current(asked);
  }, [asked]);

  return {
    phase, mode, ending, limit, announce, rows, chips, speaking, userSpeaking, muted, working, thinkingFor, quietLeft, minutesLeft,
    // The agent owes a reply: the worker's words or a tool's result are with it.
    busy: thinkingSince !== null || working,
    sheet,
    // The pill shows while a conversation is live and the sheet is shrunk.
    pill: phase === "live" && !sheet.open,
    lastRequest: () => last.current,
    allowMic: () => {
      const my = run.current;
      void askMic(my);
    },
    acceptDisclosure: () => {
      markDisclosed();
      void withMic(run.current);
    },
    typeInstead: () => switchMode("chat"),
    switchMode,
    noisy: (noisy || hushed) && mode === "voice" && phase === "live",
    // The noisy-site chip: type instead, with the cursor in the box once the chat opens.
    typeFocus,
    typeNoisy: () => {
      setTypeFocus(true);
      switchMode("chat");
      // begin() clears the flag as it starts, so it is raised again after.
      setTimeout(() => setTypeFocus(true), 0);
    },
    // A "try saying" line. In chat it is typed and sent in this session. In voice the session switches to typing once and the
    // line goes in when it connects, so a tap opens one session at most.
    tryLine: (text: string) => {
      const r = last.current;
      if (!r) return;
      if (r.mode === "chat") return send(text, false);
      const id = `u${(nextId.current += 1)}`;
      pendingSend.current = { text, answer: false, id };
      switchMode("chat");
      setRows((all) => [...all, { id, kind: "user", text }]);
    },
    // A suggestion chip: its words go to the agent, and they never answer a card.
    pick: (text: string) => send(text, false),
    retry: (id: string) => {
      const row = rows.find((r) => r.id === id && r.failed);
      if (!row) return;
      if (phase === "live") deliver(row.text, id);
      else resume(row.text, true, id);
    },
    toggleMute: () => {
      if (mode !== "voice") return;
      mark(Date.now());
      input.setMuted(!input.isMuted);
    },
    end: () => endNow("user"),
    again: () => {
      const r = last.current;
      if (r) begin(r);
    },
    send: (text: string) => send(text, true),
    // Used by the pill's open button and anything else that brings the sheet back.
    reopen: (opener: HTMLElement | null) => sheet.show(opener),
  };
}







