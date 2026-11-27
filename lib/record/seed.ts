import { eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { employers, workers } from "../db/schema.ts";
import type { Employer, Worker } from "../engine/types.ts";

type Who = "ramesh" | "selvi" | "empty";
type SeedEmployer = Pick<Employer, "name" | "kind"> & Partial<Pick<Employer, "aliases" | "site">>;

const people: Record<Who, { worker: Omit<Worker, "id" | "slug" | "demo">; employers: SeedEmployer[] }> = {
  ramesh: {
    worker: { name: "रमेश कुमार", lang: "hi", pack: "construction", state: "DL", city: "दिल्ली", dob: "1988-03-14" },
    employers: [
      { name: "शर्मा जी", kind: "construction", aliases: ["sharma ji", "sharma"], site: "द्वारका सेक्टर 12" },
      { name: "गुप्ता जी", kind: "construction" },
      { name: "विकास जी (घर का काम)", kind: "other" },
    ],
  },
  selvi: {
    worker: { name: "செல்வி", lang: "ta", pack: "gig", state: "TN", city: "சென்னை", dob: null },
    employers: [{ name: "Swiggy", kind: "platform" }, { name: "Zomato", kind: "platform" }],
  },
  empty: {
    worker: { name: "टेस्ट", lang: "hi", pack: "construction", state: "DL", city: "दिल्ली", dob: null },
    employers: [],
  },
};

// The slug and demo flag go in last: a start killed halfway leaves an unslugged worker, and the next start seeds again.
export async function seedWorker(db: Db, as: Who, now: Date, opts: { slug?: string } = {}): Promise<string> {
  const person = people[as];
  const [inserted] = await db.insert(workers).values({ ...person.worker, createdAt: now }).returning({ id: workers.id });
  if (inserted === undefined) throw new Error("seedWorker: the worker insert returned no row");
  const { id } = inserted;
  if (person.employers.length) {
    await db.insert(employers).values(person.employers.map((e) => ({ ...e, workerId: id, createdAt: now })));
  }
  if (opts.slug) await db.update(workers).set({ slug: opts.slug, demo: true }).where(eq(workers.id, id));
  return id;
}

export async function seed(db: Db, now: Date): Promise<void> {
  for (const slug of ["ramesh", "selvi"] as const) {
    const [existing] = await db.select({ id: workers.id }).from(workers).where(eq(workers.slug, slug));
    if (!existing) await seedWorker(db, slug, now, { slug });
  }
}
