import type { ReactElement } from "react";
import type { LangCode } from "@/lib/engine/languages";
import { t } from "@/lib/i18n";

export type StartLanguage = {
  code: LangCode; name: string; english: string; speech: string; checked: boolean;
  sample: string | null; // what a tap on the row says, in that language, when its table has the words
};

// Each language's face, as next/font's variable, so a name in a script the page's own face lacks still draws in it.
// The rows also carry the language in their lang attribute, for the screen reader's voice and the font rules.
export const FONT_VAR = {
  hi: "--font-anek-devanagari", en: "--font-anek-latin", ta: "--font-anek-tamil", bn: "--font-anek-bangla",
  gu: "--font-anek-gujarati", mr: "--font-anek-devanagari", ne: "--font-anek-devanagari", or: "--font-anek-odia",
  te: "--font-anek-telugu", kn: "--font-anek-kannada", ml: "--font-anek-malayalam", as: "--font-anek-bangla",
  pa: "--font-anek-gurmukhi", ur: "--font-noto-nastaliq-urdu", sd: "--font-noto-naskh-arabic", ks: "--font-noto-nastaliq-urdu",
  brx: "--font-anek-devanagari", doi: "--font-anek-devanagari", kok: "--font-anek-devanagari", mai: "--font-anek-devanagari",
  mni: "--font-noto-sans-meetei-mayek", sa: "--font-anek-devanagari", sat: "--font-noto-sans-ol-chiki",
} as const satisfies Record<LangCode, string>;

// A small level meter: three bars that move while the sample is being said, and stand still under reduced motion.
function Level(): ReactElement {
  return <span className="dm-lvl" aria-hidden><i /><i /><i /></span>;
}

// The 23 languages, each in its own script. A tap picks the row and says its sample where the phone has a voice. The
// highlight is one element that slides to the picked row. A language no native speaker has read says so under the list.
export function Language({ lang, languages, picked, sampling, onPick }: {
  lang: LangCode; languages: readonly StartLanguage[]; picked: LangCode;
  sampling: boolean; // the picked row's sample is playing
  onPick: (code: LangCode, again: boolean) => void;
}): ReactElement {
  const index = Math.max(0, languages.findIndex((l) => l.code === picked));
  const chosen = languages[index];
  return (
    <fieldset className="dm-field">
      <legend className="title">{t(lang, "startLangPrompt")}</legend>
      <div className="dm-langs">
        <span className="dm-langpick" aria-hidden
          style={{ transform: `translateY(calc(${index} * (var(--target-primary) + var(--space-2))))` }} />
        {languages.map((l) => {
          const on = l.code === picked;
          return (
            <label key={l.code} className="dm-langrow" lang={l.code} data-on={on || undefined}
              style={{ fontFamily: `var(${FONT_VAR[l.code]}), var(--font-sans)` }}>
              <input type="radio" name="language" value={l.code} className="dm-sr" checked={on}
                onChange={() => onPick(l.code, false)} onClick={() => { if (on) onPick(l.code, true); }} />
              <span className="dm-langname">{l.name}</span>
              <span className="dm-row-h">
                {on && sampling && <Level />}
                {l.code !== "en" && <span className="dm-tag" lang="en" translate="no">{l.english}</span>}
              </span>
            </label>
          );
        })}
      </div>
      <div role="status">
        {chosen && !chosen.checked && (
          <p className="dm-tag">{t(lang, "startUnchecked", { name: chosen.name })}</p>
        )}
      </div>
    </fieldset>
  );
}
