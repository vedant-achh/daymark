import {
  Anek_Bangla, Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Latin, Anek_Malayalam, Anek_Odia,
  Anek_Tamil, Anek_Telugu, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu, Noto_Sans_Meetei_Mayek, Noto_Sans_Ol_Chiki,
} from "next/font/google";

const anekLatin = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek-latin" });
const anekDevanagari = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--font-anek-devanagari" });
const anekTamil = Anek_Tamil({ subsets: ["tamil"], axes: ["wdth"], variable: "--font-anek-tamil", preload: false });

// The other scripts load only when a page has their characters, so none is preloaded. next/font reads each call's
// options statically, so every one is written out in full.
const anekBangla = Anek_Bangla({ subsets: ["bengali"], axes: ["wdth"], display: "swap", preload: false, variable: "--font-anek-bangla" });
const anekGujarati = Anek_Gujarati({ subsets: ["gujarati"], axes: ["wdth"], display: "swap", preload: false, variable: "--font-anek-gujarati" });
const anekOdia = Anek_Odia({ subsets: ["oriya"], axes: ["wdth"], display: "swap", preload: false, variable: "--font-anek-odia" });
const anekTelugu = Anek_Telugu({ subsets: ["telugu"], axes: ["wdth"], display: "swap", preload: false, variable: "--font-anek-telugu" });
const anekKannada = Anek_Kannada({ subsets: ["kannada"], axes: ["wdth"], display: "swap", preload: false, variable: "--font-anek-kannada" });
const anekMalayalam = Anek_Malayalam({ subsets: ["malayalam"], axes: ["wdth"], display: "swap", preload: false, variable: "--font-anek-malayalam" });
const anekGurmukhi = Anek_Gurmukhi({ subsets: ["gurmukhi"], axes: ["wdth"], display: "swap", preload: false, variable: "--font-anek-gurmukhi" });
const notoNastaliqUrdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], display: "swap", preload: false, variable: "--font-noto-nastaliq-urdu" });
const notoNaskhArabic = Noto_Naskh_Arabic({ subsets: ["arabic"], display: "swap", preload: false, variable: "--font-noto-naskh-arabic" });
const notoMeetei = Noto_Sans_Meetei_Mayek({ subsets: ["meetei-mayek"], display: "swap", preload: false, variable: "--font-noto-sans-meetei-mayek" });
const notoOlChiki = Noto_Sans_Ol_Chiki({ subsets: ["ol-chiki"], display: "swap", preload: false, variable: "--font-noto-sans-ol-chiki" });

// The app's faces as CSS variables, for the <html> of the layout and of the error screen that replaces it.
export const fonts = [anekLatin, anekDevanagari, anekTamil, anekBangla, anekGujarati, anekOdia, anekTelugu, anekKannada,
  anekMalayalam, anekGurmukhi, notoNastaliqUrdu, notoNaskhArabic, notoMeetei, notoOlChiki].map((f) => f.variable).join(" ");