import { LANGUAGES } from "./engine/languages.ts";
import type { EmployerKind, EntryKind, Lang, PackId } from "./engine/types.ts";

export type Pack = {
  id: PackId;
  employerNoun: Record<Lang, string>;
  employerKind: EmployerKind;
  kinds: EntryKind[];
  counter: "board_days" | "aggregator_days";
};

// The noun in every language: Hindi in Hindi, English everywhere else until a language has its own word. The cast is
// safe because the table is built from LANGUAGES, which holds every Lang.
const nounOf = (hi: string, en: string, ta: string): Record<Lang, string> =>
  Object.fromEntries(LANGUAGES.map(({ code }) => [code, code === "hi" ? hi : code === "ta" ? ta : en])) as Record<Lang, string>;

export const packs: Record<PackId, Pack> = {
  construction: {
    id: "construction",
    employerNoun: nounOf("ठेकेदार", "contractor", "ஒப்பந்ததாரர்"),
    employerKind: "construction",
    kinds: ["work", "payment", "advance", "deduction"],
    counter: "board_days",
  },
  gig: {
    id: "gig",
    employerNoun: nounOf("प्लेटफ़ॉर्म", "platform", "தளம்"),
    employerKind: "platform",
    kinds: ["platform_day", "payment", "deduction"],
    counter: "aggregator_days",
  },
};
