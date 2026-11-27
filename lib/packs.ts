import type { EmployerKind, EntryKind, PackId } from "./engine/types.ts";

export type Pack = {
  id: PackId;
  employerNoun: { hi: string; en: string };
  employerKind: EmployerKind;
  kinds: EntryKind[];
  counter: "board_days" | "aggregator_days";
};

export const packs: Record<PackId, Pack> = {
  construction: {
    id: "construction",
    employerNoun: { hi: "ठेकेदार", en: "contractor" },
    employerKind: "construction",
    kinds: ["work", "payment", "advance", "deduction"],
    counter: "board_days",
  },
  gig: {
    id: "gig",
    employerNoun: { hi: "प्लेटफ़ॉर्म", en: "platform" },
    employerKind: "platform",
    kinds: ["platform_day", "payment", "deduction"],
    counter: "aggregator_days",
  },
};
