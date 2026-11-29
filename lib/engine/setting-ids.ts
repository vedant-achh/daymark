// The settings' ids, apart from their checks (lib/engine/setting.ts), so a tool's declaration can list them without pulling
// the database in.
export type Setting = "lang" | "pack" | "state" | "city" | "name" | "dob" | "gender" | "district" | "pincode" | "phone"
  | "yearsInWork" | "fatherName" | "post" | "presentAddress" | "nomineeName" | "nomineeRelation" | "skill";

// The settings a worker column holds, and the ones the board pack's answers hold.
export const COLUMN_SETTINGS = ["lang", "pack", "state", "city", "name", "dob", "gender", "district", "pincode", "phone",
  "yearsInWork"] as const;
export const PROFILE_SETTINGS = ["fatherName", "post", "presentAddress", "nomineeName", "nomineeRelation", "skill"] as const;
export const SETTINGS: readonly Setting[] = [...COLUMN_SETTINGS, ...PROFILE_SETTINGS];
export const GENDERS = ["female", "male", "other"] as const;
// Held as pack answers, but the worker may give them on any pack: they are saved without one when there is none.
export const PERSONAL_ANSWERS = ["fatherName", "presentAddress"] as const;
