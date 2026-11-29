import type { LangCode } from "../languages.ts";
import type { ReadbackTemplates } from "./types.ts";
import { rb as as_ } from "./as.ts";
import { rb as bn } from "./bn.ts";
import { rb as brx } from "./brx.ts";
import { rb as doi } from "./doi.ts";
import { rb as gu } from "./gu.ts";
import { rb as kn } from "./kn.ts";
import { rb as kok } from "./kok.ts";
import { rb as ks } from "./ks.ts";
import { rb as mai } from "./mai.ts";
import { rb as ml } from "./ml.ts";
import { rb as mni } from "./mni.ts";
import { rb as mr } from "./mr.ts";
import { rb as ne } from "./ne.ts";
import { rb as or_ } from "./or.ts";
import { rb as pa } from "./pa.ts";
import { rb as sa } from "./sa.ts";
import { rb as sat } from "./sat.ts";
import { rb as sd } from "./sd.ts";
import { rb as te } from "./te.ts";
import { rb as ur } from "./ur.ts";

// Hindi, English and Tamil read from code in readback.ts, so they are null here. A null language reads in English.
export const rb: Record<LangCode, ReadbackTemplates | null> = {
  hi: null, en: null, ta: null,
  bn, gu, mr, ne, or: or_, te, kn, ml, as: as_, pa, ur, sd, ks, brx, doi, kok, mai, mni, sa, sat,
};

// Puts each value in its {placeholder}. A placeholder with no value stays as written, so a mistake shows.
export function fill(template: string, values: Partial<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (found, key: string) => String(values[key] ?? found));
}
