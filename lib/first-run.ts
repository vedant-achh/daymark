// The first run's steps, in order, and the plan for reading a text aloud one word at a time. No next/* here, so the
// engine's node checks can load it.
export const FIRST_RUN_STEPS = [
  "welcome", "language", "age", "consent", "mic", "voice", "name", "work", "place", "employer", "entry", "code", "install",
] as const;

export type FirstRunStep = (typeof FIRST_RUN_STEPS)[number];

// The five answers a first run collects, in the order they are asked. Plan 02's tool and the field route use them too.
export const FIRST_RUN_FIELDS = ["name", "work", "state", "city", "employer"] as const;
export type FirstRunField = (typeof FIRST_RUN_FIELDS)[number];
export const isFirstRunField = (value: unknown): value is FirstRunField => FIRST_RUN_FIELDS.some((f) => f === value);

function neighbour(step: FirstRunStep, by: -1 | 1): FirstRunStep | null {
  return FIRST_RUN_STEPS[FIRST_RUN_STEPS.indexOf(step) + by] ?? null;
}

// The steps from which Back leads nowhere: the first, and everything from the mic on that isn't between two answers.
// Going back past consent would make a second worker, and a saved first entry stays saved.
const NO_BACK: readonly FirstRunStep[] = ["welcome", "mic", "voice", "name", "entry", "code", "install"];

// The step before this one, or null where Back doesn't go.
export function back(step: FirstRunStep): FirstRunStep | null {
  return NO_BACK.includes(step) ? null : neighbour(step, -1);
}

// The step after this one, or null at the last.
export const next = (step: FirstRunStep): FirstRunStep | null => neighbour(step, 1);

// What to read aloud: the text as one string, and where each word starts in it, so a speech boundary's character index
// finds its word. `line` says which of the given lines the word belongs to.
export type ReadPlan = { text: string; words: { line: number; text: string; start: number }[] };

export function readPlan(lines: readonly string[]): ReadPlan {
  let text = "";
  const words: ReadPlan["words"] = [];
  lines.forEach((line, index) => {
    for (const word of line.split(/\s+/)) {
      if (word === "") continue;
      if (text !== "") text += " ";
      words.push({ line: index, text: word, start: text.length });
      text += word;
    }
  });
  return { text, words };
}

// The word being said at a character index: the last one that has started. -1 before the first.
export function wordAt(plan: ReadPlan, charIndex: number): number {
  let found = -1;
  for (let i = 0; i < plan.words.length; i++) {
    const word = plan.words[i];
    if (word === undefined || word.start > charIndex) break;
    found = i;
  }
  return found;
}
