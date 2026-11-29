import type { Message } from "../i18n.ts";

// The gig pack in Tamil (plan 03 Task 5): one entry for several platforms, and what count_days says. Every key starts
// with "gig".
export const hi = {
  gigPickSeveral: "आप एक से ज़्यादा चुन सकते हैं",
  gigEarnedFor: "{name} की कमाई, ₹ में",
  gigCountBoard: "पिछले 12 महीनों में {count} दिन।",
  gigCountBoardLeft: "{need} के लिए {left} और।",
  gigCountBoardDone: "{need} या ज़्यादा।",
  gigCountEach: "{name} {count} दिन",
  gigCountYear: "इस वित्त वर्ष में {list}, कुल {total}।",
  gigCountYearTotal: "इस वित्त वर्ष में कुल {total}।",
  gigCountNeed: "एक प्लेटफ़ॉर्म पर {one}, कई पर कुल {all}।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  gigPickSeveral: "You can pick more than one",
  gigEarnedFor: "{name} earnings, in ₹",
  gigCountBoard: { one: "In the last 12 months, {count} day.", other: "In the last 12 months, {count} days." },
  gigCountBoardLeft: "{left} more for {need}.",
  gigCountBoardDone: "{need} or more.",
  gigCountEach: { one: "{name} {count} day", other: "{name} {count} days" },
  gigCountYear: "This financial year, {list}, {total} in all.",
  gigCountYearTotal: "This financial year, {total} in all.",
  gigCountNeed: "{one} on one platform, {all} across several.",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  gigPickSeveral: "ஒன்றுக்கு மேற்பட்டவற்றைத் தேர்ந்தெடுக்கலாம்",
  gigEarnedFor: "{name} வருமானம், ₹-ல்",
  gigCountBoard: "கடந்த 12 மாதங்களில் {count} நாள்.",
  gigCountBoardLeft: "{need}-க்கு இன்னும் {left}.",
  gigCountBoardDone: "{need} அல்லது அதற்கு மேல்.",
  gigCountEach: "{name} {count} நாள்",
  gigCountYear: "இந்த நிதியாண்டில் {list}, மொத்தம் {total}.",
  gigCountYearTotal: "இந்த நிதியாண்டில் மொத்தம் {total}.",
  gigCountNeed: "ஒரு தளத்தில் {one}, பல தளங்களில் மொத்தம் {all}.",
};
