import { createHash } from "node:crypto";

export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

// An entry's receipt code: the first 8 hex characters of its hash.
export function receiptCode(hash: string): string {
  return hash.slice(0, 8);
}
