import type { Message } from "../i18n.ts";

// Calendar reminders, made in the browser as .ics files. Every key starts with "rem".
export const hi = {
  remWeekly: "हर हफ़्ते की याद जोड़ें",
  remWeeklySummary: "Daymark: इस हफ़्ते का काम लिखें",
  remWeeklyText: "इस हफ़्ते जहाँ काम किया और जो पैसे मिले, Daymark में लिख लें।",
  remRenewal: "नवीनीकरण की याद जोड़ें",
  remRenewalSummary: "Daymark: बोर्ड का नवीनीकरण",
  remRenewalText: "आपकी बताई तारीख पर बोर्ड का नवीनीकरण है। एक हफ़्ते पहले यह याद आएगी।",
  remHint: "फ़ाइल खोलने पर आपके कैलेंडर में जुड़ जाएगी।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  remWeekly: "Add a weekly reminder",
  remWeeklySummary: "Daymark: record this week's work",
  remWeeklyText: "Write down where you worked this week and what you were paid, in Daymark.",
  remRenewal: "Add a renewal reminder",
  remRenewalSummary: "Daymark: board renewal",
  remRenewalText: "Your board renewal is on the date you gave. This reminds you a week before.",
  remHint: "Open the file and it adds itself to your calendar.",
};

export const ta: Record<keyof typeof hi, Message> = {
  remWeekly: "வாராந்திர நினைவூட்டலைச் சேர்",
  remWeeklySummary: "Daymark: இந்த வாரப் பணியைப் பதிவு செய்யுங்கள்",
  remWeeklyText: "இந்த வாரம் எங்கே வேலை செய்தீர்கள், என்ன பணம் பெற்றீர்கள் என்பதை Daymark இல் எழுதுங்கள்.",
  remRenewal: "புதுப்பித்தல் நினைவூட்டலைச் சேர்",
  remRenewalSummary: "Daymark: வாரியப் புதுப்பித்தல்",
  remRenewalText: "நீங்கள் கொடுத்த தேதியில் வாரியப் புதுப்பித்தல் உள்ளது. ஒரு வாரத்துக்கு முன் இது நினைவூட்டும்.",
  remHint: "கோப்பைத் திறந்தால் அது உங்கள் நாட்காட்டியில் சேரும்.",
};
