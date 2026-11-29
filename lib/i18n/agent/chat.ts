import type { Message } from "../../i18n.ts";

// Chat, the speaker button and the noisy-site chip (plan 02 Task 8). Every key starts with "agentChat".
export const hi = {
  agentChatNoisy: "आसपास शोर है? लिखकर बताइए",
  agentChatSpeak: "जवाब सुनें",
  agentChatSpeakStop: "पढ़ना रोकें",
  agentChatNoVoice: "आपका फ़ोन यह भाषा बोलकर नहीं पढ़ सकता।",
  agentChatNotSent: "यह संदेश नहीं गया।",
  agentChatRetry: "फिर से भेजें",
  agentChatToTalk: "बोलकर बात करें",
  agentChatToType: "लिखकर बात करें",
  agentChatSuggestHome1: "आज का काम लिखें",
  agentChatSuggestHome2: "किसका कितना बाकी है",
  agentChatSuggestHome3: "इस हफ्ते कितने दिन काम हुआ",
  agentChatSuggestLog1: "इस महीने की एंट्री दिखाएँ",
  agentChatSuggestLog2: "आखिरी बार पैसे कब मिले",
  agentChatSuggestLog3: "एक एंट्री सुधारनी है",
  agentChatSuggestEmployers1: "किसी का नाम जोड़ना है",
  agentChatSuggestEmployers2: "इसका कितना बाकी है",
  agentChatSuggestEmployers3: "इसने आखिरी बार कब दिया",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  agentChatNoisy: "Noisy here? Type it instead",
  agentChatSpeak: "Listen to this reply",
  agentChatSpeakStop: "Stop reading",
  agentChatNoVoice: "Your phone can't read this language aloud.",
  agentChatNotSent: "This message didn't go.",
  agentChatRetry: "Send again",
  agentChatToTalk: "Talk instead",
  agentChatToType: "Type instead",
  agentChatSuggestHome1: "Write down today's work",
  agentChatSuggestHome2: "Who owes how much",
  agentChatSuggestHome3: "How many days I worked this week",
  agentChatSuggestLog1: "Show this month's entries",
  agentChatSuggestLog2: "When was I last paid",
  agentChatSuggestLog3: "I need to fix an entry",
  agentChatSuggestEmployers1: "I want to add a name",
  agentChatSuggestEmployers2: "How much is still owed here",
  agentChatSuggestEmployers3: "When did they last pay",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  agentChatNoisy: "சுற்றிலும் சத்தமா? எழுதிச் சொல்லுங்கள்",
  agentChatSpeak: "பதிலைக் கேளுங்கள்",
  agentChatSpeakStop: "படிப்பதை நிறுத்து",
  agentChatNoVoice: "உங்கள் போனால் இந்த மொழியை உரக்கப் படிக்க முடியாது.",
  agentChatNotSent: "இந்தச் செய்தி போகவில்லை.",
  agentChatRetry: "மீண்டும் அனுப்பு",
  agentChatToTalk: "பேசி உரையாடுங்கள்",
  agentChatToType: "தட்டச்சு செய்து பேசுங்கள்",
  agentChatSuggestHome1: "இன்றைய வேலையை எழுது",
  agentChatSuggestHome2: "யாருக்கு எவ்வளவு நிலுவை",
  agentChatSuggestHome3: "இந்த வாரம் எத்தனை நாள் வேலை செய்தேன்",
  agentChatSuggestLog1: "இந்த மாதப் பதிவுகளைக் காட்டு",
  agentChatSuggestLog2: "கடைசியாக எப்போது பணம் கிடைத்தது",
  agentChatSuggestLog3: "ஒரு பதிவைத் திருத்த வேண்டும்",
  agentChatSuggestEmployers1: "ஒரு பெயரைச் சேர்க்க வேண்டும்",
  agentChatSuggestEmployers2: "இங்கே எவ்வளவு நிலுவை",
  agentChatSuggestEmployers3: "கடைசியாக எப்போது கொடுத்தார்கள்",
};
