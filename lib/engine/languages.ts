// The 23 languages Daymark's strings can be written in. Only hi, en and ta have been read by a native speaker, so only
// those are checked; the names in their own scripts wait for the first native reader of each (plan 04 Task 23).
export type LangCode = "hi" | "en" | "ta" | "bn" | "gu" | "mr" | "ne" | "or" | "te" | "kn" | "ml" | "as" | "pa"
  | "ur" | "sd" | "ks" | "brx" | "doi" | "kok" | "mai" | "mni" | "sa" | "sat";

export type Language = {
  code: LangCode; name: string; english: string;
  intl: string; // Intl locale, Latin digits
  speech: string; // locale for speech recognition and synthesis
  script: string; dir: "ltr" | "rtl";
  voice: "agent" | "chat"; // the eight with no voice open chat
  checked: boolean; font: string;
};

export const LANGUAGES: readonly Language[] = [
  { code: "hi", name: "हिन्दी", english: "Hindi", intl: "hi-IN-u-nu-latn", speech: "hi-IN", script: "Deva", dir: "ltr", voice: "agent", checked: true, font: "Anek Devanagari" },
  { code: "en", name: "English", english: "English", intl: "en-IN-u-nu-latn", speech: "en-IN", script: "Latn", dir: "ltr", voice: "agent", checked: true, font: "Anek Latin" },
  { code: "ta", name: "தமிழ்", english: "Tamil", intl: "ta-IN-u-nu-latn", speech: "ta-IN", script: "Taml", dir: "ltr", voice: "agent", checked: true, font: "Anek Tamil" },
  { code: "bn", name: "বাংলা", english: "Bengali", intl: "bn-IN-u-nu-latn", speech: "bn-IN", script: "Beng", dir: "ltr", voice: "agent", checked: false, font: "Anek Bangla" },
  { code: "gu", name: "ગુજરાતી", english: "Gujarati", intl: "gu-IN-u-nu-latn", speech: "gu-IN", script: "Gujr", dir: "ltr", voice: "agent", checked: false, font: "Anek Gujarati" },
  { code: "mr", name: "मराठी", english: "Marathi", intl: "mr-IN-u-nu-latn", speech: "mr-IN", script: "Deva", dir: "ltr", voice: "agent", checked: false, font: "Anek Devanagari" },
  { code: "ne", name: "नेपाली", english: "Nepali", intl: "ne-IN-u-nu-latn", speech: "ne-IN", script: "Deva", dir: "ltr", voice: "agent", checked: false, font: "Anek Devanagari" },
  { code: "or", name: "ଓଡ଼ିଆ", english: "Odia", intl: "or-IN-u-nu-latn", speech: "or-IN", script: "Orya", dir: "ltr", voice: "agent", checked: false, font: "Anek Odia" },
  { code: "te", name: "తెలుగు", english: "Telugu", intl: "te-IN-u-nu-latn", speech: "te-IN", script: "Telu", dir: "ltr", voice: "agent", checked: false, font: "Anek Telugu" },
  { code: "kn", name: "ಕನ್ನಡ", english: "Kannada", intl: "kn-IN-u-nu-latn", speech: "kn-IN", script: "Knda", dir: "ltr", voice: "agent", checked: false, font: "Anek Kannada" },
  { code: "ml", name: "മലയാളം", english: "Malayalam", intl: "ml-IN-u-nu-latn", speech: "ml-IN", script: "Mlym", dir: "ltr", voice: "agent", checked: false, font: "Anek Malayalam" },
  { code: "as", name: "অসমীয়া", english: "Assamese", intl: "as-IN-u-nu-latn", speech: "as-IN", script: "Beng", dir: "ltr", voice: "agent", checked: false, font: "Anek Bangla" },
  { code: "pa", name: "ਪੰਜਾਬੀ", english: "Punjabi", intl: "pa-IN-u-nu-latn", speech: "pa-IN", script: "Guru", dir: "ltr", voice: "agent", checked: false, font: "Anek Gurmukhi" },
  { code: "ur", name: "اردو", english: "Urdu", intl: "ur-IN-u-nu-latn", speech: "ur-IN", script: "Arab", dir: "rtl", voice: "agent", checked: false, font: "Noto Nastaliq Urdu" },
  { code: "sd", name: "سنڌي", english: "Sindhi", intl: "sd-Arab-IN-u-nu-latn", speech: "sd-Arab-IN", script: "Arab", dir: "rtl", voice: "agent", checked: false, font: "Noto Naskh Arabic" },
  { code: "ks", name: "کٲشُر", english: "Kashmiri", intl: "ks-Arab-IN-u-nu-latn", speech: "ks-Arab-IN", script: "Arab", dir: "rtl", voice: "chat", checked: false, font: "Noto Nastaliq Urdu" },
  { code: "brx", name: "बड़ो", english: "Bodo", intl: "brx-IN-u-nu-latn", speech: "brx-IN", script: "Deva", dir: "ltr", voice: "chat", checked: false, font: "Anek Devanagari" },
  { code: "doi", name: "डोगरी", english: "Dogri", intl: "doi-IN-u-nu-latn", speech: "doi-IN", script: "Deva", dir: "ltr", voice: "chat", checked: false, font: "Anek Devanagari" },
  { code: "kok", name: "कोंकणी", english: "Konkani", intl: "kok-IN-u-nu-latn", speech: "kok-IN", script: "Deva", dir: "ltr", voice: "chat", checked: false, font: "Anek Devanagari" },
  { code: "mai", name: "मैथिली", english: "Maithili", intl: "mai-IN-u-nu-latn", speech: "mai-IN", script: "Deva", dir: "ltr", voice: "chat", checked: false, font: "Anek Devanagari" },
  { code: "mni", name: "ꯃꯤꯇꯩꯂꯣꯟ", english: "Meiteilon (Manipuri)", intl: "mni-Mtei-IN-u-nu-latn", speech: "mni-Mtei-IN", script: "Mtei", dir: "ltr", voice: "chat", checked: false, font: "Noto Sans Meetei Mayek" },
  { code: "sa", name: "संस्कृतम्", english: "Sanskrit", intl: "sa-IN-u-nu-latn", speech: "sa-IN", script: "Deva", dir: "ltr", voice: "chat", checked: false, font: "Anek Devanagari" },
  { code: "sat", name: "ᱥᱟᱱᱛᱟᱲᱤ", english: "Santali", intl: "sat-Olck-IN-u-nu-latn", speech: "sat-Olck-IN", script: "Olck", dir: "ltr", voice: "chat", checked: false, font: "Noto Sans Ol Chiki" },
];

// Each language's Intl locale, Latin digits. Here and not in lib/i18n.ts so the engine can read it without the strings;
// lib/i18n.ts re-exports it. The cast is safe because LANGUAGES holds every LangCode (languages.test.ts pins the 23).
export const LOCALE = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.intl])) as Record<LangCode, string>;

export function languageOf(code: string): Language | null {
  return LANGUAGES.find((l) => l.code === code) ?? null;
}

export function dirOf(code: string): "ltr" | "rtl" {
  return languageOf(code)?.dir ?? "ltr";
}
