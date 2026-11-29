import type { Message } from "../i18n.ts";

// Plan 04's "hisaab" strings. Every key starts with "hisaab". The first five are the button's; the rest are the
// document's, written in the page's language, and its share text, which is one line per key.
export const hi = {
  hisaabSend: "हिसाब भेजें",
  hisaabView: "देखें",
  hisaabEmpty: "इस हफ़्ते कुछ नहीं लिखा",
  hisaabFailed: "हिसाब नहीं बन पाया। फिर से दबाएँ।",
  hisaabTitle: "{employer} का हिसाब",
  hisaabEarned: "इस हफ़्ते की कमाई",
  hisaabPaid: "इस हफ़्ते मिले",
  hisaabAdvance: "इस हफ़्ते एडवांस",
  hisaabDeduction: "इस हफ़्ते कटौती",
  hisaabOwed: "आज तक का कुल बाकी",
  hisaabOverpaid: "आज तक कुल ज़्यादा मिले",
  hisaabShareHead: "{employer} का हिसाब, {range}",
  hisaabShareDays: "{count} दिन काम: {earned}",
  hisaabSharePaid: "मिले: {paid}",
  hisaabShareAdvance: "एडवांस: {advance}",
  hisaabShareOwed: "आज तक का कुल बाकी: {owed}",
  hisaabShareOverpaid: "आज तक कुल ज़्यादा मिले: {owed}",
  hisaabShareReceipt: "Daymark रसीद {code}",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  hisaabSend: "Send weekly account",
  hisaabView: "View",
  hisaabEmpty: "Nothing was recorded this week",
  hisaabFailed: "Couldn't make the account. Tap again.",
  hisaabTitle: "{employer}: weekly account",
  hisaabEarned: "Earned this week",
  hisaabPaid: "Received this week",
  hisaabAdvance: "Advance this week",
  hisaabDeduction: "Deducted this week",
  hisaabOwed: "Balance owed up to today",
  hisaabOverpaid: "Received extra up to today",
  hisaabShareHead: "{employer}: account for {range}",
  hisaabShareDays: { one: "{count} day worked: {earned}", other: "{count} days worked: {earned}" },
  hisaabSharePaid: "Received: {paid}",
  hisaabShareAdvance: "Advance: {advance}",
  hisaabShareOwed: "Balance owed up to today: {owed}",
  hisaabShareOverpaid: "Received extra up to today: {owed}",
  hisaabShareReceipt: "Daymark receipt {code}",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  hisaabSend: "கணக்கை அனுப்புங்கள்",
  hisaabView: "பாருங்கள்",
  hisaabEmpty: "இந்த வாரம் எதுவும் எழுதப்படவில்லை",
  hisaabFailed: "கணக்கை உருவாக்க முடியவில்லை. மீண்டும் தொடுங்கள்.",
  hisaabTitle: "{employer} கணக்கு",
  hisaabEarned: "இந்த வாரச் சம்பாத்தியம்",
  hisaabPaid: "இந்த வாரம் பெற்றது",
  hisaabAdvance: "இந்த வார முன்பணம்",
  hisaabDeduction: "இந்த வாரப் பிடித்தம்",
  hisaabOwed: "இன்று வரையிலான நிலுவை",
  hisaabOverpaid: "இன்று வரை கூடுதலாகப் பெற்றது",
  hisaabShareHead: "{employer} கணக்கு, {range}",
  hisaabShareDays: "{count} நாள் வேலை: {earned}",
  hisaabSharePaid: "பெற்றது: {paid}",
  hisaabShareAdvance: "முன்பணம்: {advance}",
  hisaabShareOwed: "இன்று வரையிலான நிலுவை: {owed}",
  hisaabShareOverpaid: "இன்று வரை கூடுதலாகப் பெற்றது: {owed}",
  hisaabShareReceipt: "Daymark ரசீது {code}",
};
