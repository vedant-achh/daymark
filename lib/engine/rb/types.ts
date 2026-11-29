// A read-back's words for one language: one template string per line kind. A language with no table here reads in English.
// {when} is a date phrase, {employer} and {person} and {name} are names the worker typed, {n} a count of days, {h} hours,
// {money} an amount with its ₹ or its spoken rupee word, {part} the day part with its owner, {from} and {to} the two ends
// of a range. A template holds no digits and no direction marks, so the same words serve the screen and the voice.
export type Placeholder = "when" | "employer" | "person" | "n" | "money" | "h" | "name" | "note" | "reason" | "from" | "to" | "part";

export type ReadbackTemplates = {
  work: string; // one work clause: {when} {employer} {part}
  workFor: string; // whose day it is, put before the day part: {person}
  workHours: string; // {h}
  workSame: string; // "same as last time"
  workOvertime: string; // {money}
  daily: string; // follows a figure that repeats on every day of a range
  fullDay: string;
  halfDay: string;
  platformOne: string; // one day on a platform, with no count: {when} {employer}
  platformDay: string; // several days on a platform: {when} {employer} {n}
  platformEarned: string; // {money}
  payment: string; // {when} {employer} {money}
  advance: string; // {when} {employer} {money}
  deduction: string; // {when} {employer} {money}
  note: string; // {note}
  reason: string; // {reason}
  newEmployer: string; // {name}
  unusual: string; // {money}
  lateWrite: string; // {n}
  lateChange: string; // {n}
  before: string; // a label put before the old line of a fix
  now: string; // a label put before the new line of a fix
  verbs: { write: string; change: string; remove: string }; // the question that ends the card
  today: string;
  yesterday: string;
  dayBefore: string;
  range: string; // {from} {to}
  end: string; // the mark that ends a line
  rupee: string; // the word spoken after the digits of an amount
};

// The placeholders each key must hold. The verbs and the plain words hold none.
export const REFERENCE = {
  work: ["when", "employer", "part"],
  workFor: ["person"],
  workHours: ["h"],
  workSame: [],
  workOvertime: ["money"],
  daily: [],
  fullDay: [],
  halfDay: [],
  platformOne: ["when", "employer"],
  platformDay: ["when", "employer", "n"],
  platformEarned: ["money"],
  payment: ["when", "employer", "money"],
  advance: ["when", "employer", "money"],
  deduction: ["when", "employer", "money"],
  note: ["note"],
  reason: ["reason"],
  newEmployer: ["name"],
  unusual: ["money"],
  lateWrite: ["n"],
  lateChange: ["n"],
  before: [],
  now: [],
  verbs: [],
  today: [],
  yesterday: [],
  dayBefore: [],
  range: ["from", "to"],
  end: [],
  rupee: [],
} as const satisfies Record<keyof ReadbackTemplates, readonly Placeholder[]>;
