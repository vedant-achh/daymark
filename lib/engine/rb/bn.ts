// Bengali read-back templates. Claude's draft, unchecked until a Bengali speaker reads it.
// Forms avoided: none of the banned words has a Bengali form in use here; the words are plain spoken Bengali.
import type { ReadbackTemplates } from "./types.ts";

export const rb: ReadbackTemplates | null = {
  work: "{when}, {employer}-এর ওখানে {part}",
  workFor: "{person}-এর",
  workHours: "{h} ঘণ্টা",
  workSame: "গতবারের মতো",
  workOvertime: "ওভারটাইম {money}",
  daily: "প্রতিদিন",
  fullDay: "পূর্ণ দিন",
  halfDay: "অর্ধেক দিন",
  platformDay: "{when}, {employer}-এ {n} দিন কাজ",
  platformEarned: "{money} আয়",
  payment: "{when}, {employer}-এর কাছ থেকে {money} পাওয়া গেছে",
  advance: "{when}, {employer}-এর কাছ থেকে {money} অগ্রিম পাওয়া গেছে",
  deduction: "{when}, {employer} {money} কেটে নিয়েছে",
  note: "নোট: {note}",
  reason: "কারণ: {reason}",
  newEmployer: "{name} নতুন",
  unusual: "খেয়াল করুন, সাধারণত {money} হয়",
  lateWrite: "এটি {n} দিন পরে লেখা হচ্ছে",
  lateChange: "এটি {n} দিন পরে বদলানো হচ্ছে",
  before: "আগে:",
  now: "এখন:",
  verbs: { write: "লিখে দেব?", change: "বদলে দেব?", remove: "মুছে দেব?" },
  today: "আজ",
  yesterday: "গতকাল",
  dayBefore: "গত পরশু",
  range: "{from} থেকে {to} পর্যন্ত",
  end: "।",
  rupee: "টাকা",
};
