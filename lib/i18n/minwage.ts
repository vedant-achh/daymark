import type { Message } from "../i18n.ts";

// The check of an employer's day rate against the notified minimum wage (pain point 30). Every key starts with "mw". Other
// languages read these in English until they have their own (see OPTIONAL_KEYS in lib/i18n.ts). The figures come from
// lib/engine/min-wage.ts, counted in code.
export const hi = {
  mwTitle: "तय न्यूनतम दिहाड़ी",
  mwSkillLabel: "काम का स्तर",
  mwLevel_unskilled: "बेलदार या हेल्पर",
  mwLevel_semiskilled: "अर्ध-कुशल",
  mwLevel_skilled: "मिस्त्री या कुशल",
  mwWord_unskilled: "अकुशल",
  mwWord_semiskilled: "अर्ध-कुशल",
  mwWord_skilled: "कुशल",
  mwAskTitle: "आप किस स्तर का काम करते हैं?",
  mwAskNote: "बताने पर आपकी दिहाड़ी दिल्ली की तय न्यूनतम दिहाड़ी से मिलाकर दिखाई जाएगी। यह सिर्फ़ आपके रिकॉर्ड में रहता है।",
  mwHead: "दिल्ली में {level} मज़दूर की तय न्यूनतम दिहाड़ी {min} है (श्रम विभाग का आदेश, {date} से)।",
  mwBelow: "{employer} से आपकी दिहाड़ी {rate} है, {gap} कम।",
  mwMeets: "{employer} से आपकी दिहाड़ी {rate} है, यह तय न्यूनतम दिहाड़ी से कम नहीं है।",
  mwTotal: "{from} के बाद के {days} दिन की दिहाड़ी, तय दर से कुल {amount} कम है।",
  mwStale: "यह {date} का आदेश है। इसके बाद नया आदेश आया हो सकता है, दिल्ली श्रम विभाग से पूछ लीजिए।",
  mwSource: "आदेश देखें (श्रम विभाग)",
  mwChange: "काम का स्तर बदलें",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  mwTitle: "Notified minimum daily wage",
  mwSkillLabel: "Level of work",
  mwLevel_unskilled: "Beldar or helper (unskilled)",
  mwLevel_semiskilled: "Semi-skilled",
  mwLevel_skilled: "Mistri or skilled",
  mwWord_unskilled: "unskilled",
  mwWord_semiskilled: "semi-skilled",
  mwWord_skilled: "skilled",
  mwAskTitle: "What level of work do you do?",
  mwAskNote: "Once you say, your day rate is shown next to Delhi's notified minimum. It stays in your record only.",
  mwHead: "In Delhi the notified minimum daily wage for {level} work is {min} (Labour Department order, from {date}).",
  mwBelow: "Your rate with {employer} is {rate} a day, {gap} less.",
  mwMeets: "Your rate with {employer} is {rate} a day, not below the notified minimum.",
  mwTotal: "Over the {days} days recorded since {from}, the pay is {amount} less than that rate in all.",
  mwStale: "This is the order of {date}. A newer order may have come out since, so ask the Delhi Labour Department.",
  mwSource: "See the order (Labour Department)",
  mwChange: "Change level of work",
};

export const ta: Record<keyof typeof hi, Message> = {
  mwTitle: "அறிவிக்கப்பட்ட குறைந்தபட்ச தினக்கூலி",
  mwSkillLabel: "வேலை நிலை",
  mwLevel_unskilled: "உதவியாளர் (திறன் பெறாதவர்)",
  mwLevel_semiskilled: "அரைத் திறன் பெற்றவர்",
  mwLevel_skilled: "மேஸ்திரி (திறன் பெற்றவர்)",
  mwWord_unskilled: "திறன் பெறாத",
  mwWord_semiskilled: "அரைத் திறன் பெற்ற",
  mwWord_skilled: "திறன் பெற்ற",
  mwAskTitle: "நீங்கள் எந்த நிலை வேலை செய்கிறீர்கள்?",
  mwAskNote: "சொன்னால், உங்கள் தினக்கூலி டெல்லியின் அறிவிக்கப்பட்ட குறைந்தபட்சத்துடன் ஒப்பிட்டுக் காட்டப்படும். இது உங்கள் பதிவில் மட்டும் இருக்கும்.",
  mwHead: "டெல்லியில் {level} தொழிலாளருக்கான அறிவிக்கப்பட்ட குறைந்தபட்ச தினக்கூலி {min} (தொழிலாளர் துறை ஆணை, {date} முதல்).",
  mwBelow: "{employer} இடம் உங்கள் தினக்கூலி {rate}, அது {gap} குறைவு.",
  mwMeets: "{employer} இடம் உங்கள் தினக்கூலி {rate}, அறிவிக்கப்பட்ட குறைந்தபட்சத்தை விடக் குறைவில்லை.",
  mwTotal: "{from} முதல் பதிவான {days} நாட்களில், அந்தக் கூலியை விட மொத்தம் {amount} குறைவு.",
  mwStale: "இது {date} தேதியிட்ட ஆணை. இதற்குப் பிறகு புதிய ஆணை வந்திருக்கலாம். டெல்லி தொழிலாளர் துறையிடம் கேளுங்கள்.",
  mwSource: "ஆணையைப் பார்க்க (தொழிலாளர் துறை)",
  mwChange: "வேலை நிலையை மாற்று",
};
