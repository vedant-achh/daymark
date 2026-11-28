import type { Message } from "../i18n.ts";

// The A4 page (plan 03 Task 1). The source tags, the receipt line and the footer go on every document.
export const hi = {
  printTagRecord: "आपके रिकॉर्ड से",
  printTagSaid: "आपने कहा",
  printTagPortal: "पोर्टल पर भरें",
  printReceipt: "आखिरी रसीद: {code}",
  printNoEntries: "अभी कोई एंट्री नहीं",
  printFooter: "यह आपका अपना रखा हुआ रिकॉर्ड है। इसे लेबर ऑफ़िस, हेल्पलाइन या बोर्ड को दिखा सकते हैं। इसे किसी सरकारी दफ़्तर ने न बनाया है, न जाँचा है।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  printTagRecord: "From your record",
  printTagSaid: "You said",
  printTagPortal: "Fill in on the portal",
  printReceipt: "Last receipt: {code}",
  printNoEntries: "No entries yet",
  printFooter: "This is a record you kept yourself. You can show it to a labour office, a helpline or the board. No government office made it or checked it.",
};

export const ta: Record<keyof typeof hi, Message> = {
  printTagRecord: "உங்கள் பதிவேட்டிலிருந்து",
  printTagSaid: "நீங்கள் சொன்னது",
  printTagPortal: "போர்ட்டலில் நிரப்புங்கள்",
  printReceipt: "கடைசி ரசீது: {code}",
  printNoEntries: "இன்னும் பதிவு எதுவும் இல்லை",
  printFooter: "இது நீங்களே வைத்திருக்கும் பதிவேடு. இதைத் தொழிலாளர் அலுவலகம், உதவி எண் அல்லது வாரியத்திடம் காட்டலாம். இதை எந்த அரசு அலுவலகமும் உருவாக்கவோ சரிபார்க்கவோ இல்லை.",
};
