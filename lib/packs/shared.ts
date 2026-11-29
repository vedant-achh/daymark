import type { PackKey } from "../i18n/board-pack.ts";
import type { BoardPack, FieldId } from "./board.ts";

// The national numbers every board pack ends with (§5.5).
export const NATIONAL_HELP: BoardPack["help"] = [
  { label: "packHelpNalsa", number: "15100" },
  { label: "packHelpEshram", number: "14434" },
  { label: "packHelpLabourline", number: "1800-833-9020" },
];

// The label's key for any field id, sheet or part.
export const fieldLabel = (id: FieldId): PackKey => `packField_${id}`;
