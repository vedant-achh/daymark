"use client";

import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr/CaretDown";
import { KeyboardIcon } from "@phosphor-icons/react/dist/ssr/Keyboard";
import { MicrophoneIcon } from "@phosphor-icons/react/dist/ssr/Microphone";
import { MicrophoneSlashIcon } from "@phosphor-icons/react/dist/ssr/MicrophoneSlash";
import { PhoneDisconnectIcon } from "@phosphor-icons/react/dist/ssr/PhoneDisconnect";
import type { OrbState } from "@/components/agent/bars";
import { Composer, TryChips } from "@/components/agent/composer";
import { Transcript, VoiceStage } from "@/components/agent/conversation";
import type { Chip, Row } from "@/components/agent/use-agent";
import type { AnswerCard } from "@/lib/agent/answers";
import { t } from "@/lib/i18n";

const lang = "hi" as const;
const say = "कुल मिलाकर आपको सात सौ रुपये लेने हैं।";
const card: AnswerCard = {
  id: "balance-1", lang, kind: "balance", tag: "record", say, title: "सुनीता मैडम", owed: "₹700 बाकी",
  lines: ["₹3,700 कमाए", "₹3,000 मिले"], paid: null, last: "आखिरी बार 12 अक्टूबर को ₹3,000 मिले",
  receipts: [{ code: "a1b2c3d4", seq: 1 }, { code: "e5f60718", seq: 2 }],
  how: [{ text: "4 अक्टूबर, झाड़ू पोछा, ₹1,850", receipt: { code: "a1b2c3d4", seq: 1 } }],
  chips: [{ label: "लॉग में देखें", path: "/log" }], more: "/log",
};
const user = (id: string, text: string): Row => ({ id, kind: "user", text });
const agent = (id: string, text: string, streaming = false): Row => ({ id, kind: "agent", text, lang, streaming });
const answered: Row[] = [
  user("u1", "सुनीता मैडम का कितना बाकी है?"),
  { id: "answer-1", kind: "answer", text: say, answer: card },
  agent("a1", "सुनीता मैडम से आपको कुल मिलाकर सात सौ रुपये लेने हैं।"),
  user("u2", "ठीक है, धन्यवाद"),
];
const entry = (id: string, text: string): Row => ({ id: `card-${id}`, kind: "card", text,
  card: { id, kind: "entry", say: text, text, numbers: [700], hash: "h" } });
const done: Chip = { id: "t1", tool: "get_balance", state: "done", after: "u1" };

type View = { rows: Row[]; chips: Chip[]; busy: boolean; orb: OrbState; word: string };
const VIEWS: Record<string, View> = {
  chat: { rows: [...answered, agent("a2", "आपका स्वागत है। कुछ और हो तो बताइए।")], chips: [done], busy: false, orb: "still", word: "" },
  "chat-typing": { rows: answered, chips: [done, { id: "t2", tool: "get_balance", state: "run", after: "u2" }], busy: true, orb: "still", word: "" },
  "chat-thinking": { rows: answered, chips: [done], busy: true, orb: "still", word: "" },
  // An older unanswered card is muted under a newer one; the scheme answer has no drawing, so voice must not show an empty avatar.
  "chat-superseded": { rows: [user("u1", "आज 700"), entry("c1", "आज शर्मा जी के यहाँ पूरा दिन, ₹700। लिख दूँ?"), user("u2", "700 नहीं, 800"),
    entry("c2", "आज शर्मा जी के यहाँ पूरा दिन, ₹800। लिख दूँ?")], chips: [], busy: false, orb: "still", word: "" },
  "voice-scheme": { rows: [user("u1", "योजना बताओ"), { id: "answer-s", kind: "answer", text: "योजना का जवाब", answer: { ...card, id: "scheme-1", kind: "scheme" } as unknown as AnswerCard }],
    chips: [], busy: false, orb: "listening", word: t(lang, "agentSheetListening") },
  "chat-empty": { rows: [], chips: [], busy: false, orb: "still", word: "" },
  "voice-try": { rows: [], chips: [], busy: false, orb: "listening", word: t(lang, "agentSheetListening") },
  "voice-noisy": { rows: [], chips: [], busy: false, orb: "listening", word: t(lang, "agentSheetListening") },
  "voice-connecting": { rows: [], chips: [], busy: false, orb: "connecting", word: t(lang, "agentSheetConnecting") },
  "voice-listening": { rows: [user("u1", "सुनीता मैडम का कितना बाकी है?")], chips: [], busy: false, orb: "listening", word: t(lang, "agentSheetListening") },
  "voice-thinking": { rows: [user("u1", "सुनीता मैडम का कितना बाकी है?")], chips: [{ ...done, state: "run" }], busy: true, orb: "thinking", word: t(lang, "agentSheetThinking") },
  "voice-speaking": { rows: [answered[0] as Row, answered[1] as Row, agent("a1", "सुनीता मैडम से आपको कुल मिलाकर सात सौ रुपये लेने हैं।")], chips: [done], busy: false, orb: "speaking", word: t(lang, "agentSheetSpeaking") },
  "voice-muted": { rows: [user("u1", "सुनीता मैडम का कितना बाकी है?")], chips: [], busy: false, orb: "off", word: t(lang, "agentSheetMicOff") },
};

const level = () => 0.35;
const nothing = () => undefined;

export function Fixture({ view }: { view: string }) {
  // A "-en" suffix draws the try-saying chips in English, to see them as a non-Hindi screen shows them.
  // A "-ks" suffix gives the composer a Kashmiri worker, who has no voice and so may get the speak-to-write mic.
  const named = view.replace(/-(en|ks)$/, "");
  const ui = view.endsWith("-en") ? "en" as const : lang;
  const v = VIEWS[named] ?? (VIEWS.chat as View);
  const voice = named.startsWith("voice");
  return (
    <div className="fixed inset-0 z-50 bg-(--scrim)">
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-6rem)] w-full max-w-120 flex-col rounded-t-lg bg-surface text-ink shadow-sheet">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit]">
          <div className="dm-sheet-body dm-agent" data-mode={voice ? "voice" : "chat"}>
            <span className="dm-grab" aria-hidden="true" />
            <div className="dm-agent-head">
              <h2 className="dm-agent-title">{t(lang, "agentSheetTitle")}</h2>
              <button type="button" className="dm-agent-iconbtn dm-press" aria-label={t(lang, "agentSheetMinimize")}>
                <CaretDownIcon className="dm-i" weight="bold" aria-hidden />
              </button>
            </div>
            {voice && <VoiceStage lang={lang} name="रमेश" state={v.orb} word={v.word} quiet={false} rows={v.rows} read={level} live={v.orb !== "connecting"} />}
            <Transcript lang={lang} name="रमेश" rows={v.rows} chips={v.chips} chat={!voice} busy={v.busy} slow={false} onRetry={nothing}
              noisy={named === "voice-noisy"} onNoisy={nothing} />
            {!voice ? (
              <div className="dm-agent-foot">
                {v.rows.length === 0 && <TryChips lang={ui} onPick={nothing} disabled={false} />}
                <Composer lang={view.endsWith("-ks") ? "ks" : lang} onSend={nothing} disabled={false} />
                <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press">
                  <MicrophoneIcon className="dm-i" weight="bold" aria-hidden />
                  {t(lang, "agentChatToTalk")}
                </button>
              </div>
            ) : v.orb !== "connecting" && (
              <div className="dm-agent-foot">
                {v.rows.length === 0 && <TryChips lang={ui} onPick={nothing} disabled={false} />}
                <div className="dm-agent-controls">
                  <button type="button" className="dm-btn dm-btn-lg dm-btn-secondary dm-press" aria-pressed={v.orb === "off"}>
                    {v.orb === "off" ? <MicrophoneIcon className="dm-i" weight="bold" aria-hidden /> : <MicrophoneSlashIcon className="dm-i" weight="bold" aria-hidden />}
                    {t(lang, v.orb === "off" ? "agentSheetUnmute" : "agentSheetMute")}
                  </button>
                  <button type="button" className="dm-btn dm-btn-lg dm-agent-endbtn dm-press">
                    <PhoneDisconnectIcon className="dm-i" weight="bold" aria-hidden />
                    {t(lang, "agentSheetEnd")}
                  </button>
                </div>
                <button type="button" className="dm-btn dm-btn-quiet dm-btn-block dm-press">
                  <KeyboardIcon className="dm-i" weight="bold" aria-hidden />
                  {t(lang, "agentChatToType")}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
