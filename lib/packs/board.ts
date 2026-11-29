import type { PackKey } from "../i18n/board-pack.ts";
import { DELHI } from "./delhi.ts";

export { fieldLabel, NATIONAL_HELP } from "./shared.ts";

export type PartId = "sheet" | "sign" | "statement" | "affidavit";
export type SignerKind = "employer" | "union" | "officer" | "local_body";

// The ids on the copy sheet, in the order the Delhi form asks them.
export type SheetFieldId =
  | "workCategory" | "workLocality" | "workplaceAddress" | "lastEmployer" | "lastEmployerDays" | "employerAddress"
  | "employerEmail" | "employerPhone" | "workplaceNature" | "aadhaarBasics" | "name" | "fatherName" | "dob" | "post"
  | "presentAddress" | "bank" | "union" | "esiPf" | "otherBoard" | "nomineeName" | "nomineeRelation" | "family" | "photo";
// The parts use these too, but they aren't on the sheet. Tasks 3 and 4 use them.
export type PartFieldId = "signer" | "noSignReason" | "hasAgePapers" | "permVillage" | "permPostOffice"
  | "permPoliceStation" | "permTehsil" | "permDistrict" | "permState";
export type FieldId = SheetFieldId | PartFieldId;

export type FieldSpec = { id: SheetFieldId; section: "work" | "personal" | "other"; label: PackKey;
  source: "record" | "said" | "portal" | "record_or_said"; optional?: boolean };

export type BoardPack = {
  id: "delhi" | "general"; title: PackKey; asOf: PackKey | null; note: PackKey | null;
  fields: FieldSpec[]; // what the screen shows and counts, in portal order
  parts: PartId[]; // the order the screen and the pages lead with
  partLabels: Partial<Record<PartId, PackKey>>;
  signers: SignerKind[]; // what "कौन साइन करेगा?" offers besides no one
  signerLabels: Partial<Record<Exclude<SignerKind, "employer">, PackKey>>;
  signHeadings: Partial<Record<SignerKind, PackKey>>;
  officeLang: "hi" | "en"; // the language the office reads
  statementNeedsNoSigner: boolean; // Delhi: the statement opens only after "no one" and a reason
  bring: PackKey; go: PackKey; uploads: PackKey[] | null;
  help: { label: PackKey; number: string }[];
};

// Fields a worker can answer, by hand or by voice: said fields and the ones saved on the record, and the parts' fields.
// A record-only field (name, the days) or a portal field is never answered here.
export const ANSWERABLE: readonly FieldId[] = [
  "workplaceAddress", "employerAddress", "employerPhone", "dob", "fatherName", "post", "presentAddress", "union",
  "otherBoard", "nomineeName", "nomineeRelation", "signer", "noSignReason", "hasAgePapers", "permVillage",
  "permPostOffice", "permPoliceStation", "permTehsil", "permDistrict", "permState",
];
export const YES_NO: readonly FieldId[] = ["union", "otherBoard", "hasAgePapers"];

// "DL" is the only exact pack until Task 8 adds the general one.
export function boardPackFor(state: string): BoardPack | null {
  return state === "DL" ? DELHI : null;
}
