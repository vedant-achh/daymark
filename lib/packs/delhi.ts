import type { BoardPack, FieldSpec, SheetFieldId } from "./board.ts";
import { fieldLabel, NATIONAL_HELP } from "./shared.ts";

type Row = [SheetFieldId, FieldSpec["section"], FieldSpec["source"], boolean?];

// The Delhi e-District form's fields in the portal's order, work details first (§5.2). A "portal" field is shown and
// never counted.
const ROWS: Row[] = [
  ["workCategory", "work", "portal"],
  ["workLocality", "work", "portal"],
  ["workplaceAddress", "work", "record_or_said"],
  ["lastEmployer", "work", "record"],
  ["lastEmployerDays", "work", "record"],
  ["employerAddress", "work", "said"],
  ["employerEmail", "work", "portal", true],
  ["employerPhone", "work", "record"],
  ["workplaceNature", "work", "portal"],
  ["aadhaarBasics", "personal", "portal"],
  ["name", "personal", "record"],
  ["fatherName", "personal", "said"],
  ["dob", "personal", "record_or_said"],
  ["post", "personal", "said"],
  ["presentAddress", "personal", "said"],
  ["bank", "other", "portal"],
  ["union", "other", "said"],
  ["esiPf", "other", "portal"],
  ["otherBoard", "other", "said"],
  ["nomineeName", "other", "said"],
  ["nomineeRelation", "other", "said"],
  ["family", "other", "portal"],
  ["photo", "other", "portal"],
];

export const DELHI_FIELDS: FieldSpec[] = ROWS.map(([id, section, source, optional]) => ({
  id, section, source, label: fieldLabel(id), ...(optional ? { optional } : {}),
}));

export const DELHI = {
  id: "delhi", title: "packDelhiTitle", asOf: "packDelhiAsOf", note: null,
  fields: DELHI_FIELDS,
  parts: ["sheet", "sign", "statement", "affidavit"],
  partLabels: { sheet: "packPartSheet", sign: "packPartSign", statement: "packPartStatement", affidavit: "packPartAffidavit" },
  signers: ["employer", "union", "officer"],
  signerLabels: { union: "packSignerUnion", officer: "packSignerOfficer" },
  signHeadings: { employer: "packSignHeadEmployer", union: "packSignHeadUnion", officer: "packSignHeadOfficer" },
  officeLang: "hi",
  statementNeedsNoSigner: true,
  bring: "packBring", go: "packGo",
  uploads: ["packUpSelf", "packUpAddress", "packUpBirth", "packUpBank", "packUp90", "packUpAadhaar"],
  help: NATIONAL_HELP,
} satisfies BoardPack;
