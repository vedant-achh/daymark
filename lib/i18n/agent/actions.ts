import type { Message } from "../../i18n.ts";

// The tools that open one of the app's own screens for the worker to tap: the weekly hisaab, the pay-is-stuck sheet, the
// vouch form, the minimum wage check and the record check. Every key starts with "agentAct", apart from the trace words,
// which the sheet looks up as agentSheetTool_<tool>. A `say` line is read aloud, so it holds no "बाकी". Every key here is
// optional for the other languages (OPTIONAL_KEYS in lib/i18n.ts): they read these lines in English.
export const hi = {
  agentActHisaabReady: "इस हफ़्ते का हिसाब बन गया है। भेजने के लिए शेयर दबाइए। आप नहीं दबाएँगे तो कुछ नहीं जाएगा।",
  agentActStuckOpen: "रिकॉर्ड के हिसाब से {name} से आपको {amount} लेने हैं। पैसे अटके हैं वाली शीट खुल गई है। उसमें याद दिलाने का संदेश, एक पन्ने का सार और मदद के नंबर हैं। कुछ भी अपने आप नहीं जाएगा।",
  agentActStuckNone: "रिकॉर्ड के हिसाब से {name} से आपको अभी कुछ लेना नहीं है, इसलिए यह शीट नहीं खुली।",
  agentActPlatform: "{name} एक ऐप है, इसलिए इसके लिए यह नहीं बनता।",
  agentActVouchOpen: "गवाही माँगने का फ़ॉर्म खुल गया है। {from} से {to} तक {count} दिन चुने हैं। तारीखें देख लीजिए, फिर शेयर दबाइए।",
  agentActVouchNone: "{name} के साथ आपका कोई काम का दिन लिखा नहीं है, इसलिए गवाही नहीं माँगी जा सकती।",
  agentActWageSkill: "न्यूनतम दिहाड़ी से मिलाने के लिए पहले आपको अपने काम का स्तर बताना होगा। {name} की स्क्रीन खुल गई है, वहाँ चुन लीजिए।",
  agentActWageNone: "यह जाँच अभी सिर्फ़ दिल्ली के निर्माण मज़दूरों के लिए है, क्योंकि वहीं की दर सरकारी आदेश से जुड़ी है।",
  agentActWageNoDay: "{name} के साथ अभी कोई दिन लिखा नहीं है, इसलिए आपकी दिहाड़ी से मिलान नहीं हो सकता।",
  agentActVerifyCode: "रिकॉर्ड का छोटा कोड है: {code}।",
  agentSheetTool_make_hisaab: "हफ़्ते का हिसाब बना रहा हूँ…",
  agentSheetTool_open_pay_stuck: "पैसे अटके हैं वाली शीट खोल रहा हूँ…",
  agentSheetTool_ask_vouch: "गवाही का फ़ॉर्म खोल रहा हूँ…",
  agentSheetTool_check_min_wage: "न्यूनतम दिहाड़ी देख रहा हूँ…",
  agentSheetTool_verify_record: "रिकॉर्ड की जाँच कर रहा हूँ…",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  agentActHisaabReady: "This week's account is ready. Tap share to send it. Nothing goes unless you tap.",
  agentActStuckOpen: "By the record, {name} owes you {amount}. The \"Pay is stuck\" sheet is open. It has a reminder message, a one-page summary and help numbers. Nothing is sent on its own.",
  agentActStuckNone: "By the record, {name} doesn't owe you anything now, so the sheet didn't open.",
  agentActPlatform: "{name} is an app, so this isn't made for it.",
  agentActVouchOpen: { one: "The form to ask a co-worker to vouch is open. {count} day is picked, {from} to {to}. Check the dates, then tap share.",
    other: "The form to ask a co-worker to vouch is open. {count} days are picked, {from} to {to}. Check the dates, then tap share." },
  agentActVouchNone: "No day of your work with {name} is written down, so there is nothing to ask a vouch for.",
  agentActWageSkill: "To compare with the minimum daily wage, you first need to say your level of work. {name}'s screen is open, so pick it there.",
  agentActWageNone: "This check is only for construction workers in Delhi for now, the one place whose rate is linked to an official order.",
  agentActWageNoDay: "No day is written for {name} yet, so there is no rate of yours to compare.",
  agentActVerifyCode: "The short code of your record is: {code}.",
  agentSheetTool_make_hisaab: "Making the weekly account…",
  agentSheetTool_open_pay_stuck: "Opening the \"Pay is stuck\" sheet…",
  agentSheetTool_ask_vouch: "Opening the vouch form…",
  agentSheetTool_check_min_wage: "Checking the minimum wage…",
  agentSheetTool_verify_record: "Checking the record…",
};

export const ta: Record<keyof typeof hi, Message> = {
  agentActHisaabReady: "இந்த வாரக் கணக்கு தயார். அனுப்ப பகிர் என்பதைத் தொடுங்கள். நீங்கள் தொடாவிட்டால் எதுவும் செல்லாது.",
  agentActStuckOpen: "பதிவின்படி {name} உங்களுக்கு {amount} தர வேண்டும். \"பணம் வரவில்லை\" தாள் திறந்துள்ளது. அதில் நினைவூட்டும் செய்தி, ஒரு பக்கச் சுருக்கம், உதவி எண்கள் உள்ளன. எதுவும் தானாக அனுப்பப்படாது.",
  agentActStuckNone: "பதிவின்படி {name} உங்களுக்கு இப்போது எதுவும் தர வேண்டியதில்லை, அதனால் தாள் திறக்கவில்லை.",
  agentActPlatform: "{name} ஒரு செயலி, அதனால் இதற்கு இது பொருந்தாது.",
  agentActVouchOpen: "சாட்சி கேட்கும் படிவம் திறந்துள்ளது. {from} முதல் {to} வரை {count} நாட்கள் தேர்வாகியுள்ளன. தேதிகளைப் பார்த்து, பகிர் என்பதைத் தொடுங்கள்.",
  agentActVouchNone: "{name} உடன் உங்கள் வேலை நாள் எதுவும் எழுதப்படவில்லை, அதனால் சாட்சி கேட்க முடியாது.",
  agentActWageSkill: "குறைந்தபட்ச தினக்கூலியுடன் ஒப்பிட, முதலில் உங்கள் வேலை நிலையைச் சொல்ல வேண்டும். {name} திரை திறந்துள்ளது, அங்கே தேர்ந்தெடுங்கள்.",
  agentActWageNone: "இந்தச் சரிபார்ப்பு இப்போது டெல்லி கட்டுமானத் தொழிலாளர்களுக்கு மட்டும்தான், அங்கு மட்டுமே விகிதம் அரசு ஆணையுடன் இணைக்கப்பட்டுள்ளது.",
  agentActWageNoDay: "{name} உடன் இன்னும் எந்த நாளும் எழுதப்படவில்லை, அதனால் உங்கள் கூலியை ஒப்பிட முடியாது.",
  agentActVerifyCode: "உங்கள் பதிவின் சிறிய குறியீடு: {code}.",
  agentSheetTool_make_hisaab: "வாரக் கணக்கை உருவாக்குகிறேன்…",
  agentSheetTool_open_pay_stuck: "\"பணம் வரவில்லை\" தாளைத் திறக்கிறேன்…",
  agentSheetTool_ask_vouch: "சாட்சி படிவத்தைத் திறக்கிறேன்…",
  agentSheetTool_check_min_wage: "குறைந்தபட்சக் கூலியைப் பார்க்கிறேன்…",
  agentSheetTool_verify_record: "பதிவைச் சரிபார்க்கிறேன்…",
};
