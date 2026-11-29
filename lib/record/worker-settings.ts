import { eq } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { packAnswers, workers } from "../db/schema.ts";
import { languageOf } from "../engine/languages.ts";
import { checkSetting, PERSONAL_ANSWERS, type Setting, type SettingProblem } from "../engine/setting.ts";
import { setPackAnswers } from "./pack-answers.ts";

// Saves one setting on the worker's own row, or in the board pack's answers for a profile field. The value is checked
// again here, so every caller gets the same rules. Saving a value twice changes nothing. A pack change leaves the
// record as it is: only the worker's `pack` column moves. It touches no other worker.
export async function applySetting(db: Db, workerId: string, setting: Setting, value: string, { now }: { now: Date }):
  Promise<{ ok: true } | { ok: false; problem: SettingProblem }> {
  const checked = checkSetting(setting, value);
  if (!checked.ok) return checked;
  const { value: v } = checked;
  const set = async (columns: Partial<typeof workers.$inferInsert>) => {
    await db.update(workers).set(columns).where(eq(workers.id, workerId));
    return { ok: true } as const;
  };
  switch (setting) {
    case "lang": {
      const language = languageOf(v);
      return language ? set({ lang: language.code }) : { ok: false, problem: "setProblemBad" };
    }
    case "pack": return set({ pack: v === "gig" ? "gig" : "construction" });
    case "state": return set({ state: v });
    case "city": return set({ city: v });
    case "name": return set({ name: v });
    case "dob": return set({ dob: v });
    case "gender": return set({ gender: v });
    case "district": return set({ district: v });
    case "pincode": return set({ pincode: v });
    case "phone": return set({ phone: v });
    case "yearsInWork": return set({ yearsInWork: Number(v) });
    default: {
      const saved = await setPackAnswers(db, workerId, { [setting]: v }, { now });
      if (saved.ok) return { ok: true };
      // Father's name and the address are the worker's own details, so a worker with no board pack can give them too.
      if (PERSONAL_ANSWERS.some((s) => s === setting) && saved.problems.some((p) => p.problem === "no_pack")) {
        await db.insert(packAnswers).values({ workerId, field: setting, value: v, updatedAt: now })
          .onConflictDoUpdate({ target: [packAnswers.workerId, packAnswers.field], set: { value: v, updatedAt: now } });
        return { ok: true };
      }
      return { ok: false, problem: saved.problems.some((p) => p.problem === "no_pack") ? "setProblemNoPack" : "setProblemBad" };
    }
  }
}
