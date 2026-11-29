import type { Message } from "../i18n.ts";

// Plan 04's "csv" strings. Every key starts with "csv". The header, the three states and the kinds a row can have are the
// file's, written in the worker's language; the button and the say are the screen's.
export const hi = {
  csvButton: "CSV (स्प्रेडशीट)",
  csvSay: "आपका रिकॉर्ड स्प्रेडशीट की फ़ाइल में तैयार है। नीचे दबाकर ले लीजिए।",
  csvColSeq: "क्रम",
  csvColDate: "तारीख",
  csvColKind: "किस्म",
  csvColEmployer: "किसके यहाँ",
  csvColDetails: "ब्योरा",
  csvColAmount: "रकम (₹)",
  csvColStatus: "हाल",
  csvColReceipt: "रसीद",
  csvColSaved: "कब सहेजा",
  csvKindRemoval: "हटाना",
  csvFixOf: "क्रम {of} की जगह",
  csvRemovalOf: "क्रम {of} हटाया: {reason}",
  csvLive: "चालू",
  csvFixed: "बदला गया",
  csvRemoved: "हटाया गया",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  csvButton: "CSV (spreadsheet)",
  csvSay: "Your record is ready as a spreadsheet file. Tap below to take it.",
  csvColSeq: "No.",
  csvColDate: "Date",
  csvColKind: "Kind",
  csvColEmployer: "Employer",
  csvColDetails: "Details",
  csvColAmount: "Amount (₹)",
  csvColStatus: "Status",
  csvColReceipt: "Receipt",
  csvColSaved: "Saved at",
  csvKindRemoval: "Removal",
  csvFixOf: "Replaces no. {of}",
  csvRemovalOf: "Removed no. {of}: {reason}",
  csvLive: "Current",
  csvFixed: "Changed",
  csvRemoved: "Removed",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  csvButton: "CSV (விரிதாள்)",
  csvSay: "உங்கள் பதிவேடு விரிதாள் கோப்பாகத் தயாராக உள்ளது. கீழே தொட்டு எடுத்துக்கொள்ளுங்கள்.",
  csvColSeq: "எண்",
  csvColDate: "தேதி",
  csvColKind: "வகை",
  csvColEmployer: "யாரிடம்",
  csvColDetails: "விவரம்",
  csvColAmount: "தொகை (₹)",
  csvColStatus: "நிலை",
  csvColReceipt: "ரசீது",
  csvColSaved: "சேமித்த நேரம்",
  csvKindRemoval: "நீக்கம்",
  csvFixOf: "எண் {of}க்குப் பதிலாக",
  csvRemovalOf: "எண் {of} நீக்கப்பட்டது: {reason}",
  csvLive: "நடப்பில்",
  csvFixed: "மாற்றப்பட்டது",
  csvRemoved: "நீக்கப்பட்டது",
};
