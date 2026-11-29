import type { Message } from "../i18n.ts";

// The Documents screen (plan 03 Task 6). Its title is also the Everything row.
export const hi = {
  docsTitle: "कागज़ात",
  docsMake: "बनाएँ",
  docsBoardPart: "बोर्ड पैक का हिस्सा",
  docsFullRecord: "पूरा रिकॉर्ड",
  docsOpen: "खोलें",
  docsReceipt: "रसीद {code}",
  docsRemove: "सूची से हटाएँ",
  docsRemoveAsk: "सूची से हटाएँ? रिकॉर्ड वैसा ही रहेगा।",
  docsCancel: "रद्द",
  docsEmpty: "अभी कोई कागज़ नहीं बना",
  docsFooter: "हर कागज़ बनते समय का रिकॉर्ड दिखाता है।",
  docsFull: "200 कागज़ हो चुके हैं। नया बनाने से पहले कोई पुराना हटाइए।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  docsTitle: "Documents",
  docsMake: "Make",
  docsBoardPart: "Part of the board pack",
  docsFullRecord: "Full record",
  docsOpen: "Open",
  docsReceipt: "Receipt {code}",
  docsRemove: "Remove from list",
  docsRemoveAsk: "Remove from the list? Your record stays as it is.",
  docsCancel: "Cancel",
  docsEmpty: "No documents yet",
  docsFooter: "Each document shows the record as it was when it was made.",
  docsFull: "You have 200 documents. Remove an old one before making a new one.",
};

export const ta: Record<keyof typeof hi, Message> = {
  docsTitle: "ஆவணங்கள்",
  docsMake: "உருவாக்கு",
  docsBoardPart: "வாரியப் பொதியின் ஒரு பகுதி",
  docsFullRecord: "முழுப் பதிவேடு",
  docsOpen: "திற",
  docsReceipt: "ரசீது {code}",
  docsRemove: "பட்டியலிலிருந்து நீக்கு",
  docsRemoveAsk: "பட்டியலிலிருந்து நீக்கவா? உங்கள் பதிவேடு அப்படியே இருக்கும்.",
  docsCancel: "ரத்து",
  docsEmpty: "இன்னும் ஆவணம் எதுவும் உருவாகவில்லை",
  docsFooter: "ஒவ்வொரு ஆவணமும் உருவான நேரத்தில் இருந்த பதிவேட்டைக் காட்டும்.",
  docsFull: "200 ஆவணங்கள் ஆகிவிட்டன. புதியது உருவாக்கும் முன் பழையதை நீக்குங்கள்.",
};
