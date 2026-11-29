import type { Lang } from "../engine/types.ts";
import type { Message } from "../i18n.ts";

// The Self Declaration review (plan 03 Task 4). Every key starts with "decl".
export const hi = {
  // The review screen
  declTitle: "स्व-घोषणा: जाँच लें",
  declReason: "क्यों: {reason}",
  declWindowLabel: "पिछले 12 महीने:",
  declDayUnit: { one: "दिन", other: "दिन" },
  declLateDays: "इनमें देर से लिखे: {count}",
  declNoPhone: "नंबर नहीं लिखा",
  declBegan: "रिकॉर्ड शुरू: {month}",
  declLate: "देर से लिखी एंट्री: {count} देखें",
  declLateRow: { one: "{date}, {employer}: {count} दिन देर से", other: "{date}, {employer}: {count} दिन देर से" },
  declBoardCalls: "बोर्ड इन नंबरों पर फ़ोन करके पूछ सकता है",
  declWarning: "जानकारी गलत निकली तो बोर्ड कार्रवाई कर सकता है और दिए गए लाभ वापस ले सकता है",
  declFix: "ठीक करें",
  declButton: "मैंने जाँच लिया",
  declChanged: "रिकॉर्ड बदल गया, नए आँकड़े देखें",
  // The document
  declDocTitle: "स्व-घोषणा",
  declDocReason: "साइन न कराने का कारण: {reason}",
  declStatement: "मैं, {name}, पिता/पति {father}, घोषणा करता/करती हूँ कि पिछले 12 महीनों ({from} से {to}) में मैंने नीचे लिखे नियोक्ताओं के यहाँ भवन और अन्य सन्निर्माण कार्य में कुल {total} दिन काम किया है। यह जानकारी मेरे अपने रखे रिकॉर्ड से है।",
  declColEmployer: "नियोक्ता",
  declColPhone: "फ़ोन",
  declColSite: "साइट",
  declColFrom: "से",
  declColTo: "तक",
  declColDays: "दिन",
  declColLate: "देर से लिखे",
  declColCoworkers: "साथ काम करने वाले",
  declDocBegan: "रिकॉर्ड शुरू: {date}",
  declHow: "{date} को Daymark में जाँचा। चेतावनी {warned}।",
  declWarnSpoken: "पढ़कर सुनाई गई",
  declWarnShown: "स्क्रीन पर दिखाई गई",
  declShare: "स्व-घोषणा: {total} दिन, {from} से {to}।",
  declShareEmployer: "{name}: {days} दिन।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  declTitle: "Self declaration: check it",
  declReason: "Why: {reason}",
  declWindowLabel: "Last 12 months:",
  declDayUnit: { one: "day", other: "days" },
  declLateDays: "Of these, logged late: {count}",
  declNoPhone: "No number written",
  declBegan: "Record began: {month}",
  declLate: "Entries logged late: {count}, see them",
  declLateRow: { one: "{date}, {employer}: {count} day late", other: "{date}, {employer}: {count} days late" },
  declBoardCalls: "The board can call these numbers and ask",
  declWarning: "If the information turns out to be false, the board can take action and take back any benefit given",
  declFix: "Fix it",
  declButton: "I've checked",
  declChanged: "The record changed, see the new numbers",
  declDocTitle: "Self declaration",
  declDocReason: "Why no one signed: {reason}",
  declStatement: "I, {name}, whose father or husband is {father}, declare that in the last 12 months ({from} to {to}) I worked {total} days in building and other construction work for the employers below. This comes from the record I kept myself.",
  declColEmployer: "Employer",
  declColPhone: "Phone",
  declColSite: "Site",
  declColFrom: "From",
  declColTo: "To",
  declColDays: "Days",
  declColLate: "Logged late",
  declColCoworkers: "Worked beside",
  declDocBegan: "Record began: {date}",
  declHow: "Checked in Daymark on {date}. The warning was {warned}.",
  declWarnSpoken: "read aloud",
  declWarnShown: "shown on the screen",
  declShare: "Self declaration: {total} days, {from} to {to}.",
  declShareEmployer: "{name}: {days} days.",
};

export const ta: Record<keyof typeof hi, Message> = {
  declTitle: "சுய அறிவிப்பு: சரிபார்க்கவும்",
  declReason: "ஏன்: {reason}",
  declWindowLabel: "கடந்த 12 மாதங்கள்:",
  declDayUnit: { one: "நாள்", other: "நாட்கள்" },
  declLateDays: "இவற்றில் தாமதமாக எழுதியவை: {count}",
  declNoPhone: "எண் எழுதப்படவில்லை",
  declBegan: "பதிவு தொடங்கியது: {month}",
  declLate: "தாமதமாக எழுதிய பதிவுகள்: {count}, பாருங்கள்",
  declLateRow: { one: "{date}, {employer}: {count} நாள் தாமதம்", other: "{date}, {employer}: {count} நாட்கள் தாமதம்" },
  declBoardCalls: "வாரியம் இந்த எண்களை அழைத்துக் கேட்கலாம்",
  declWarning: "தகவல் தவறு என்று தெரிந்தால் வாரியம் நடவடிக்கை எடுக்கலாம், வழங்கிய பலன்களைத் திரும்பப் பெறலாம்",
  declFix: "திருத்துங்கள்",
  declButton: "நான் சரிபார்த்துவிட்டேன்",
  declChanged: "பதிவு மாறிவிட்டது, புதிய எண்ணிக்கையைப் பாருங்கள்",
  declDocTitle: "சுய அறிவிப்பு",
  declDocReason: "யாரும் கையொப்பமிடாததற்கான காரணம்: {reason}",
  declStatement: "நான், {name}, தந்தை அல்லது கணவர் {father}, கடந்த 12 மாதங்களில் ({from} முதல் {to} வரை) கீழே எழுதிய முதலாளிகளிடம் கட்டுமானம் மற்றும் பிற கட்டுமானப் பணிகளில் மொத்தம் {total} நாட்கள் வேலை செய்தேன் என்று அறிவிக்கிறேன். இந்தத் தகவல் நான் வைத்த என் சொந்தப் பதிவிலிருந்து வந்தது.",
  declColEmployer: "முதலாளி",
  declColPhone: "தொலைபேசி",
  declColSite: "வேலை இடம்",
  declColFrom: "தொடக்கம்",
  declColTo: "முடிவு",
  declColDays: "நாட்கள்",
  declColLate: "தாமதமாக எழுதியவை",
  declColCoworkers: "உடன் வேலை செய்தவர்கள்",
  declDocBegan: "பதிவு தொடங்கிய தேதி: {date}",
  declHow: "{date} அன்று Daymark இல் சரிபார்க்கப்பட்டது. எச்சரிக்கை {warned}.",
  declWarnSpoken: "படித்துக் காட்டப்பட்டது",
  declWarnShown: "திரையில் காட்டப்பட்டது",
  declShare: "சுய அறிவிப்பு: {total} நாட்கள், {from} முதல் {to} வரை.",
  declShareEmployer: "{name}: {days} நாட்கள்.",
};

export type DeclKey = keyof typeof hi;

// A document's own strings, in the language of the page it's written for, read from this file's table directly as
// signText does. A language with no table here reads in English.
const tables = { hi, en, ta };
export function declText(lang: Lang, key: DeclKey, vars: Record<string, string | number> = {}): string {
  const table = lang === "hi" || lang === "ta" ? lang : "en";
  const message = tables[table][key];
  const template = typeof message === "string" ? message
    : new Intl.PluralRules(table).select(Number(vars.count)) === "one" ? message.one : message.other;
  return template.replace(/\{(\w+)\}/g, (placeholder: string, name: string) => String(vars[name] ?? placeholder));
}
