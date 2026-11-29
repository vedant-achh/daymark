import { isPlainObject } from "../engine/validate.ts";
import type { ItemInput } from "../engine/validate.ts";
import { ITEMS_PER_CALL } from "./config.ts";

// One tool item in Phase 1's shape: employer_id becomes { id }, new_employer { newName }, and an amount named `x_rupees`
// becomes `x`, and every other field goes through as it is, so validate can check it or refuse it.
export function itemOf(item: unknown): unknown {
  if (!isPlainObject(item)) return item;
  const { employer_id, new_employer, ...rest } = item;
  const plain = Object.fromEntries(Object.entries(rest).map(([key, value]) => [key.replace(/_rupees$/, ""), value]));
  return { ...plain, employer: { ...(employer_id === undefined ? {} : { id: employer_id }),
    ...(new_employer === undefined ? {} : { newName: new_employer }) } };
}

// The tool's items as Phase 1's input, or null when there are none or more than ITEMS_PER_CALL.
export function itemsFrom(params: unknown): ItemInput[] | null {
  const items = isPlainObject(params) ? params.items : undefined;
  if (!Array.isArray(items) || items.length === 0 || items.length > ITEMS_PER_CALL) return null;
  // The cast stands at a trust boundary: validate checks every item's shape and refuses what doesn't fit.
  return items.map(itemOf) as ItemInput[];
}
