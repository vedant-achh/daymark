import type { Message } from "../i18n.ts";

// Plan 04's "start" strings. Every key starts with "start".
export const hi = {
  startOwn: "अपना शुरू करें",
  startBegin: "शुरू करें",
  startWelcome: "नमस्ते। Daymark आपके काम और मज़दूरी का रिकॉर्ड रखता है।",
  startRestore: "पुराना रिकॉर्ड वापस लाएँ",
  startHear: "सुनें",
  startStop: "रोकें",
  startLangPrompt: "अपनी भाषा चुनिए।",
  startSample: "नमस्ते। आप मुझसे इसी भाषा में बात कर सकते हैं।",
  startUnchecked: "{name}: अभी किसी मूल भाषी ने नहीं जाँचा",
  startAgePrompt: "क्या आपकी उम्र 18 साल या ज़्यादा है?",
  startAgeYes: "हाँ, 18 या ज़्यादा",
  startAgeNo: "नहीं",
  startUnder: "Daymark 18 साल और उससे ज़्यादा के लिए है।",
  startConsentPrompt: "आपकी जानकारी किसके पास जाती है, यह सुन लीजिए। फिर तय कीजिए।",
  startDemo: "यह ऑनलाइन डेमो है। आपका रिकॉर्ड 24 घंटे बाद मिट जाएगा।",
  startBusy: "अभी बहुत लोग जुड़ रहे हैं। थोड़ी देर बाद फिर दबाइए।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  startOwn: "Start your own",
  startBegin: "Start",
  startWelcome: "Hello. Daymark keeps a record of your work and pay.",
  startRestore: "Bring back my old record",
  startHear: "Listen",
  startStop: "Stop",
  startLangPrompt: "Choose your language.",
  startSample: "Hello. You can talk to me in this language.",
  startUnchecked: "{name}: no native speaker has checked this yet",
  startAgePrompt: "Are you 18 or older?",
  startAgeYes: "Yes, 18 or older",
  startAgeNo: "No",
  startUnder: "Daymark is for people who are 18 or older.",
  startConsentPrompt: "Hear who handles your information, then decide.",
  startDemo: "This is an online demo. Your record will be deleted after 24 hours.",
  startBusy: "Many people are joining right now. Tap again in a little while.",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  startOwn: "உங்களுடையதைத் தொடங்குங்கள்",
  startBegin: "தொடங்குங்கள்",
  startWelcome: "வணக்கம். Daymark உங்கள் வேலை, சம்பளப் பதிவை வைத்திருக்கிறது.",
  startRestore: "பழைய பதிவை மீட்டெடுக்கவும்",
  startHear: "கேளுங்கள்",
  startStop: "நிறுத்து",
  startLangPrompt: "உங்கள் மொழியைத் தேர்ந்தெடுங்கள்.",
  startSample: "வணக்கம். என்னிடம் இந்த மொழியில் பேசலாம்.",
  startUnchecked: "{name}: இதை இன்னும் தாய்மொழி பேசுபவர் யாரும் சரிபார்க்கவில்லை",
  startAgePrompt: "உங்கள் வயது 18 அல்லது அதற்கு மேலா?",
  startAgeYes: "ஆம், 18 அல்லது அதற்கு மேல்",
  startAgeNo: "இல்லை",
  startUnder: "Daymark 18 வயதும் அதற்கு மேலும் உள்ளவர்களுக்கானது.",
  startConsentPrompt: "உங்கள் தகவல் யாரிடம் செல்கிறது என்பதைக் கேளுங்கள். பிறகு முடிவு செய்யுங்கள்.",
  startDemo: "இது ஆன்லைன் டெமோ. உங்கள் பதிவு 24 மணி நேரத்துக்குப் பிறகு அழிக்கப்படும்.",
  startBusy: "இப்போது நிறைய பேர் இணைகிறார்கள். சிறிது நேரம் கழித்து மீண்டும் தட்டுங்கள்.",
};
