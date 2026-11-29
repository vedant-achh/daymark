import { eq, inArray } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { employers, packAnswers, workers } from "../db/schema.ts";
import { addDays, datesFrom, demoWeek, fyOf, todayIST } from "../engine/dates.ts";
import type { Employer, Lang, Worker } from "../engine/types.ts";
import type { ItemInput } from "../engine/validate.ts";
import { confirm, prepare } from "./record.ts";

type Who = "ramesh" | "selvi" | "empty";
type SeedEmployer = Pick<Employer, "name" | "kind"> & Partial<Pick<Employer, "aliases" | "site">>;
// One save in a seeded history. A fix or removal points at a work day by its date, so its item waits for that day's seq.
type Planned = { at: Date; item: ItemInput | ((seqOn: (date: string) => number) => ItemInput) };
type History = (today: string, idOf: (name: string) => string) => Planned[];

const people: Record<Who, { worker: Omit<Worker, "id" | "slug" | "demo">; employers: SeedEmployer[]; history: History;
  answers?: Record<string, string> }> = {
  ramesh: {
    // The board pack's answers, so the demo asks only for Sharma ji's address and mobile number.
    answers: {
      fatherName: "सुरेश कुमार", post: "मिस्त्री", presentAddress: "उत्तम नगर, नई दिल्ली", union: "no", otherBoard: "no",
      nomineeName: "सुनीता देवी", nomineeRelation: "पत्नी",
    },
    worker: { name: "रमेश कुमार", lang: "hi", pack: "construction", state: "DL", city: "दिल्ली", dob: "1988-03-14" },
    employers: [
      { name: "शर्मा जी", kind: "construction", aliases: ["sharma ji", "sharma"], site: "द्वारका सेक्टर 12" },
      { name: "गुप्ता जी", kind: "construction" },
      { name: "विकास जी (घर का काम)", kind: "other" },
    ],
    history: rameshHistory,
  },
  selvi: {
    worker: { name: "செல்வி", lang: "ta", pack: "gig", state: "TN", city: "சென்னை", dob: null },
    employers: [{ name: "Swiggy", kind: "platform" }, { name: "Zomato", kind: "platform" }],
    history: selviHistory,
  },
  empty: {
    worker: { name: "टेस्ट", lang: "hi", pack: "construction", state: "DL", city: "दिल्ली", dob: null },
    employers: [],
    history: () => [],
  },
};

const ist = (date: string, time = "19:00") => new Date(`${date}T${time}:00+05:30`);
const mondayOf = (date: string) => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));

// 28 full weeks before the demo week, oldest first: Gupta at ₹650 for 12, then Sharma at ₹600 for 8 and ₹700 for 8,
// on Mondays, Wednesdays and Fridays. Each Saturday pays that week, except the two most recent, and the last brings a
// ₹500 advance. One Monday three weeks back is saved late. Five Tuesdays at Vikas's house, one removed and the other
// four paid.
function rameshHistory(today: string, idOf: (name: string) => string): Planned[] {
  const sharma = idOf("शर्मा जी");
  const gupta = idOf("गुप्ता जी");
  const vikas = idOf("विकास जी (घर का काम)");
  const plan: Planned[] = [];
  for (let back = 28; back >= 1; back--) {
    const monday = addDays(demoWeek(today).monday, -7 * back);
    const employer = back > 16 ? gupta : sharma;
    const rate = back > 16 ? 650 : back > 8 ? 600 : 700;
    for (const offset of [0, 2, 4]) {
      const date = addDays(monday, offset);
      const late = back === 3 && offset === 0; // saved 12 days after its date, which is still before today
      plan.push({ at: ist(late ? addDays(date, 12) : date), item: { kind: "work", employer: { id: employer }, date, rate } });
    }
    let week = 3 * rate;
    if (back === 5) { // that Wednesday becomes a half day the same evening, before the week is paid
      const date = addDays(monday, 2);
      plan.push({ at: ist(date, "21:00"),
        item: (seqOn) => ({ kind: "fix", of: seqOn(date), item: { kind: "work", employer: { id: sharma }, date, part: "half" } }) });
      week -= rate / 2;
    }
    const saturday = addDays(monday, 5);
    if (back > 2) plan.push({ at: ist(saturday), item: { kind: "payment", employer: { id: employer }, date: saturday, amount: week } });
    if (back === 1) plan.push({ at: ist(saturday), item: { kind: "advance", employer: { id: sharma }, date: saturday, amount: 500 } });
    if ([26, 20, 14, 8, 2].includes(back)) {
      const date = addDays(monday, 1);
      plan.push({ at: ist(date), item: { kind: "work", employer: { id: vikas }, date, rate: 600 } });
      if (back === 20) plan.push({ at: ist(date, "21:00"), item: (seqOn) => ({ kind: "removal", of: seqOn(date), reason: "गलती से लिखा" }) });
      if (back === 2) plan.push({ at: ist(date), item: { kind: "payment", employer: { id: vikas }, date, amount: 4 * 600 } });
    }
  }
  return plan;
}

// This financial year: the 105 dates up to the Saturday before the current week, Swiggy on the first 74 and Zomato on
// the last 51, so 20 dates have both. Earnings run ₹600 to ₹1,100 and round again. Last financial year: 30 Swiggy days,
// every third day from 1 January.
// ponytail: this assumes now falls between August and March, which holds through the finale. A start in April to July
// would need the days moved to the previous year.
function selviHistory(today: string, idOf: (name: string) => string): Planned[] {
  const day = (employer: string) => (date: string, i: number): Planned =>
    ({ at: ist(date), item: { kind: "platform_day", employer: { id: employer }, date, earned: 600 + 100 * (i % 6) } });
  const saturday = addDays(mondayOf(today), -2);
  const dates = datesFrom(addDays(saturday, -104), saturday);
  const lastYear = Array.from({ length: 30 }, (_, i) => addDays(`${fyOf(today).start.slice(0, 4)}-01-01`, 3 * i));
  const swiggy = day(idOf("Swiggy"));
  return [...lastYear.map(swiggy), ...dates.slice(0, 74).map(swiggy), ...dates.slice(54).map(day(idOf("Zomato")))];
}

// Every planned save goes through prepare and confirm, in order of its time, so seq and confirmedAt rise together.
// The sort is stable, so saves planned for one time keep their order.
async function saveAll(db: Db, workerId: string, lang: Lang, plan: Planned[]): Promise<void> {
  const seqs = new Map<string, number>(); // a work day's date → its entry's seq
  const seqOn = (date: string) => {
    const seq = seqs.get(date);
    if (seq === undefined) throw new Error(`seedWorker: no work day saved on ${date} for a later entry to point at`);
    return seq;
  };
  for (const { at, item } of [...plan].sort((a, b) => a.at.getTime() - b.at.getTime())) {
    const input = typeof item === "function" ? item(seqOn) : item;
    const made = await prepare(db, workerId, { items: [input] }, { now: at, source: "seed", lang });
    if (!made.ok) throw new Error(`seedWorker: ${input.kind} at ${at.toISOString()} refused: ${JSON.stringify(made.problems)}`);
    const done = await confirm(db, workerId, { cardId: made.card.id, hash: made.card.hash }, { now: at });
    if (!done.ok) throw new Error(`seedWorker: ${input.kind} at ${at.toISOString()} not saved: ${done.reason}`);
    if (input.kind === "work") {
      const [entry] = done.saved;
      if (!entry) throw new Error(`seedWorker: the work day on ${input.date} was confirmed but saved no entry`);
      seqs.set(input.date, entry.seq);
    }
  }
}

// The slug and demo flag go in last: a start killed halfway leaves an unslugged worker, and the next start seeds again.
export async function seedWorker(db: Db, as: Who, now: Date, opts: { slug?: string } = {}): Promise<string> {
  const person = people[as];
  const [inserted] = await db.insert(workers).values({ ...person.worker, createdAt: now }).returning({ id: workers.id });
  if (inserted === undefined) throw new Error("seedWorker: the worker insert returned no row");
  const { id } = inserted;
  const made = person.employers.length
    ? await db.insert(employers).values(person.employers.map((e) => ({ ...e, workerId: id, createdAt: now })))
      .returning({ id: employers.id, name: employers.name })
    : [];
  const idOf = (name: string) => {
    const employer = made.find((e) => e.name === name);
    if (!employer) throw new Error(`seedWorker: ${as} has no employer named ${name}`);
    return employer.id;
  };
  await saveAll(db, id, person.worker.lang, person.history(todayIST(now), idOf));
  const answers = Object.entries(person.answers ?? {});
  if (answers.length) await db.insert(packAnswers).values(answers.map(([field, value]) => ({ workerId: id, field, value, updatedAt: now })));
  if (opts.slug) await db.update(workers).set({ slug: opts.slug, demo: true }).where(eq(workers.id, id));
  return id;
}

export async function seed(db: Db, now: Date): Promise<void> {
  const slugs = ["ramesh", "selvi"] as const;
  // One read for both demos; a start that finds them does nothing more.
  const have = new Set((await db.select({ slug: workers.slug }).from(workers).where(inArray(workers.slug, [...slugs]))).map((w) => w.slug));
  for (const slug of slugs) if (!have.has(slug)) await seedWorker(db, slug, now, { slug });
}
