import type { Message } from "../i18n.ts";

// Plan 04's "help" strings. Every key starts with "help".
export const hi = {
  helpTitle: "मदद",
  helpSay: "आपके लिए ये नंबर हैं। दबाकर कॉल कर सकते हैं।",
  helpSayDistress: "मन भारी हो तो पहले Tele-MANAS पर बात कीजिए। मुफ़्त है, 24 घंटे।",
  helpDoesNalsa: "NALSA हेल्पलाइन, मुफ़्त सलाह",
  helpDoesLabourline: "मज़दूरी न मिले तो मदद",
  helpDoesEshram: "e-Shram कार्ड और योजनाओं के सवाल",
  helpDoesTelemanas: "मन परेशान हो तो बात करें, मुफ़्त, 24 घंटे",
  helpDoesState: "मज़दूरी और काम की शिकायत",
  helpDoesBocw: "निर्माण बोर्ड के सवाल",
  helpDoesSamadhan: "मज़दूरी के झगड़े की ऑनलाइन शिकायत",
  helpHoursDay: "रोज़ सुबह 9 से शाम 6 बजे तक",
  helpHoursAllDay: "दिन रात, 24 घंटे",
  helpOpenSite: "साइट खोलें",
  helpSphereAsk: "यह काम किसके लिए था?",
  helpSphereCentral: "केंद्र का: रेलवे, खान, बंदरगाह, केंद्र की कंपनी या उनका ठेकेदार",
  helpSphereState: "राज्य का, या इनमें से कोई नहीं",
  helpSphereShown: "आपके जवाब के हिसाब से पहले ये नंबर हैं।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  helpTitle: "Help",
  helpSay: "These numbers are for you. Tap one to call.",
  helpSayDistress: "If you feel low, talk to Tele-MANAS first. It's free, 24 hours.",
  helpDoesNalsa: "NALSA helpline, free legal advice",
  helpDoesLabourline: "Help when your wages aren't paid",
  helpDoesEshram: "Questions about the e-Shram card and schemes",
  helpDoesTelemanas: "Talk to someone if you feel low. Free, 24 hours",
  helpDoesState: "Complaints about wages and work",
  helpDoesBocw: "Questions about the construction board",
  helpDoesSamadhan: "File a wage dispute online",
  helpHoursDay: "Every day, 9am to 6pm",
  helpHoursAllDay: "24 hours, every day",
  helpOpenSite: "Open the site",
  helpSphereAsk: "Who was the work for?",
  helpSphereCentral: "A central body: railways, mines, ports, a central company or their contractor",
  helpSphereState: "A state body, or none of these",
  helpSphereShown: "These numbers come first for your answer.",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  helpTitle: "உதவி",
  helpSay: "இந்த எண்கள் உங்களுக்கானவை. தொட்டால் அழைக்கலாம்.",
  helpSayDistress: "மனம் கனமாக இருந்தால் முதலில் Tele-MANAS உடன் பேசுங்கள். இலவசம், 24 மணி நேரம்.",
  helpDoesNalsa: "NALSA உதவி எண், இலவச சட்ட ஆலோசனை",
  helpDoesLabourline: "கூலி கிடைக்காவிட்டால் உதவி",
  helpDoesEshram: "e-Shram அட்டை, திட்டங்கள் பற்றிய கேள்விகள்",
  helpDoesTelemanas: "மனம் கலங்கினால் பேசுங்கள், இலவசம், 24 மணி நேரம்",
  helpDoesState: "கூலி, வேலை பற்றிய புகார்",
  helpDoesBocw: "கட்டுமான வாரியம் பற்றிய கேள்விகள்",
  helpDoesSamadhan: "கூலி தகராறை ஆன்லைனில் பதிவு செய்யுங்கள்",
  helpHoursDay: "தினமும் காலை 9 முதல் மாலை 6 வரை",
  helpHoursAllDay: "24 மணி நேரமும்",
  helpOpenSite: "தளத்தைத் திறக்கவும்",
  helpSphereAsk: "இந்த வேலை யாருக்காக?",
  helpSphereCentral: "மத்திய அமைப்பு: ரயில்வே, சுரங்கம், துறைமுகம், மத்திய நிறுவனம் அல்லது அவற்றின் ஒப்பந்ததாரர்",
  helpSphereState: "மாநில அமைப்பு, அல்லது இவற்றில் எதுவும் இல்லை",
  helpSphereShown: "உங்கள் பதிலுக்கு ஏற்ப இந்த எண்கள் முதலில் உள்ளன.",
};
