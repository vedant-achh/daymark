import type { Message } from "../../i18n.ts";

// The lines the card tools speak (plan 02 Task 7). Every key starts with "agentCards".
export const hi = {
  agentCardsSaved: "सहेज लिया।",
  agentCardsWhatWrong: "क्या गलत है?",
  agentCardsTick: "कार्ड पर ✓ दबाकर सहेज लीजिए।",
  agentCardsChanged: "वह कार्ड अब बदल चुका है।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  agentCardsSaved: "Saved.",
  agentCardsWhatWrong: "What is wrong?",
  agentCardsTick: "Tap ✓ on the card to save it.",
  agentCardsChanged: "That card has changed.",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  agentCardsSaved: "சேமித்தாயிற்று.",
  agentCardsWhatWrong: "என்ன தவறு?",
  agentCardsTick: "அட்டையில் ✓ அழுத்திச் சேமியுங்கள்.",
  agentCardsChanged: "அந்த அட்டை இப்போது மாறிவிட்டது.",
};
