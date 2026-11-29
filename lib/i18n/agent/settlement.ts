import type { Message } from "../../i18n.ts";

// The settlement check (plan 02 Task 10). Every key starts with "agentSettlement". The question and the gap are read
// aloud, so they hold no "बाकी": that word is only the owed figure on screen.
export const hi = {
  agentSettlementAsk: "{name} से कोई पैसा मिला था जो अभी लिखा नहीं है?",
  agentSettlementGap: "रिकॉर्ड के हिसाब से {name} से आपको {amount} लेने हैं। इन दिनों के पैसे नहीं मिले: {days}।",
  agentSettlementTitle: "हिसाब की जाँच",
  agentSettlementDays: "बिना पैसे के दिन",
  agentSettlementClose: "बंद करें",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  agentSettlementAsk: "Did {name} pay you anything that isn't written down yet?",
  agentSettlementGap: "By the record, {name} still owes you {amount}. These days have no payment against them: {days}.",
  agentSettlementTitle: "Settlement check",
  agentSettlementDays: "Days with no payment",
  agentSettlementClose: "Close",
};

export const ta: Record<keyof typeof hi, Message> = {
  agentSettlementAsk: "{name} கொடுத்த பணம் ஏதாவது இன்னும் எழுதப்படாமல் இருக்கிறதா?",
  agentSettlementGap: "பதிவின்படி {name} உங்களுக்கு {amount} தர வேண்டும். இந்த நாட்களுக்குப் பணம் வரவில்லை: {days}.",
  agentSettlementTitle: "கணக்குச் சரிபார்ப்பு",
  agentSettlementDays: "பணம் வராத நாட்கள்",
  agentSettlementClose: "மூடு",
};
