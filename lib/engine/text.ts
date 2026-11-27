// Zeros of the decimal digits in every Indic script we read: Devanagari, Bengali-Assamese, Gurmukhi, Gujarati,
// Odia, Tamil, Telugu, Kannada, Malayalam, Ol Chiki, Meetei Mayek, Arabic-Indic, Extended Arabic-Indic.
const ZEROS = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0x1c50, 0xabf0, 0x660, 0x6f0];

export function asciiDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (ch) => {
    const cp = ch.codePointAt(0);
    if (cp === undefined) throw new Error("asciiDigits: the \\p{Nd} match was empty");
    const zero = ZEROS.find((z) => cp >= z && cp < z + 10);
    return zero === undefined ? ch : String(cp - zero);
  });
}

export function normalize(text: string): string {
  return asciiDigits(text.normalize("NFC"))
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}‌‍]+/gu, " ")
    .trim();
}

// A comma between digits is grouping ("1,500"); a comma then a space is a separator.
export function digitsIn(text: string): number[] {
  return (asciiDigits(text).match(/\d+(?:,\d+)*/g) ?? []).map((n) => Number(n.replaceAll(",", "")));
}

export function canonical(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value.normalize("NFC"));
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const parts = Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k.normalize("NFC"), v] as const)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`);
    return `{${parts.join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
