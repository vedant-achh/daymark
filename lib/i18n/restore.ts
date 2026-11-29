import type { Message } from "../i18n.ts";

// The restore code (plan 03 Task 9). Every key starts with "rest". The digits on the code itself are Latin in every
// language, so none of these strings writes one.
export const hi = {
  // The sheet that shows a code once
  restTitle: "आपका रिकॉर्ड वापस लाने का कोड",
  restListen: "सुनें",
  restPin: "इसे PIN की तरह संभालकर रखें। जिसके पास यह कोड होगा, वह आपका रिकॉर्ड खोल सकता है।",
  restWriteDown: "इसे लिख लें। फ़ोन बदले या खो जाए, तो इसी कोड से रिकॉर्ड वापस आएगा।",
  restWrote: "मैंने लिख लिया",
  restMaking: "कोड बन रहा है…",
  restVoiceFailed: "आवाज़ नहीं चली। कोड पढ़कर लिख लीजिए।",
  // Privacy's row, and the second sentence under अपना रिकॉर्ड लें
  restRow: "रिकॉर्ड वापस लाने का कोड",
  restMake: "कोड बनाएँ",
  restNew: "नया कोड बनाएँ",
  restOldStops: "पुराना कोड काम करना बंद कर देगा।",
  restDemo: "यह डेमो रिकॉर्ड है, इसका कोड नहीं बनता।",
  restTakeNote: "कोड डालकर यह फ़ोन फिर जुड़ जाएगा।",
  // /restore
  restBring: "पुराना रिकॉर्ड वापस लाएँ",
  restGo: "वापस लाएँ",
  restBringing: "रिकॉर्ड वापस आ रहा है…",
  restNoMatch: "यह कोड किसी रिकॉर्ड से नहीं मिला। अंक फिर से देखें।",
  restBadCode: "कोड में 16 अंक होते हैं।",
  restHasEntries: "इस फ़ोन पर पहले से एंट्री हैं, इसलिए यहाँ पुराना रिकॉर्ड नहीं आ सकता।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  restTitle: "Your code to bring your record back",
  restListen: "Listen",
  restPin: "Keep it like a PIN. Anyone who has this code can open your record.",
  restWriteDown: "Write it down. If you change or lose your phone, this code brings your record back.",
  restWrote: "I've written it down",
  restMaking: "Making the code…",
  restVoiceFailed: "The voice didn't play. Read the code and write it down.",
  restRow: "Code to bring your record back",
  restMake: "Make a code",
  restNew: "Make a new code",
  restOldStops: "The old code will stop working.",
  restDemo: "This is a demo record, so it has no code.",
  restTakeNote: "Enter your code and this phone connects again.",
  restBring: "Bring back my old record",
  restGo: "Bring it back",
  restBringing: "Bringing your record back…",
  restNoMatch: "This code doesn't match any record. Check the digits again.",
  restBadCode: "A code has 16 digits.",
  restHasEntries: "This phone already has entries, so the old record can't come here.",
};

export const ta: Record<keyof typeof hi, Message> = {
  restTitle: "உங்கள் பதிவை மீட்கும் குறியீடு",
  restListen: "கேளுங்கள்",
  restPin: "இதை PIN போலப் பத்திரமாக வைத்திருங்கள். இந்தக் குறியீடு யாரிடம் இருக்கிறதோ, அவர் உங்கள் பதிவைத் திறக்க முடியும்.",
  restWriteDown: "இதை எழுதி வைத்துக்கொள்ளுங்கள். போன் மாறினாலோ தொலைந்தாலோ, இந்தக் குறியீட்டால் பதிவு திரும்ப வரும்.",
  restWrote: "எழுதி வைத்துக்கொண்டேன்",
  restMaking: "குறியீடு உருவாகிறது…",
  restVoiceFailed: "குரல் ஒலிக்கவில்லை. குறியீட்டைப் படித்து எழுதிக்கொள்ளுங்கள்.",
  restRow: "பதிவை மீட்கும் குறியீடு",
  restMake: "குறியீட்டை உருவாக்கவும்",
  restNew: "புதிய குறியீட்டை உருவாக்கவும்",
  restOldStops: "பழைய குறியீடு இனி வேலை செய்யாது.",
  restDemo: "இது டெமோ பதிவு, இதற்குக் குறியீடு உருவாகாது.",
  restTakeNote: "குறியீட்டை உள்ளிட்டால் இந்த போன் மீண்டும் இணையும்.",
  restBring: "பழைய பதிவை மீட்கவும்",
  restGo: "மீட்கவும்",
  restBringing: "பதிவு மீட்கப்படுகிறது…",
  restNoMatch: "இந்தக் குறியீடு எந்தப் பதிவுடனும் பொருந்தவில்லை. எண்களை மீண்டும் சரிபாருங்கள்.",
  restBadCode: "குறியீட்டில் 16 எண்கள் இருக்கும்.",
  restHasEntries: "இந்த போனில் ஏற்கெனவே பதிவுகள் உள்ளன, அதனால் பழைய பதிவை இங்கே கொண்டுவர முடியாது.",
};
