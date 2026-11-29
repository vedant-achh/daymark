import type { Message } from "../i18n.ts";

// Plan 04's "states" strings: the 36 states and union territories, each key "st" and its two-letter code.
export const hi = {
  stAN: "अंडमान और निकोबार द्वीपसमूह", stAP: "आंध्र प्रदेश", stAR: "अरुणाचल प्रदेश", stAS: "असम", stBR: "बिहार", stCH: "चंडीगढ़",
  stCG: "छत्तीसगढ़", stDD: "दादरा और नगर हवेली और दमन और दीव", stDL: "दिल्ली", stGA: "गोवा", stGJ: "गुजरात", stHR: "हरियाणा",
  stHP: "हिमाचल प्रदेश", stJK: "जम्मू और कश्मीर", stJH: "झारखंड", stKA: "कर्नाटक", stKL: "केरल", stLA: "लद्दाख",
  stLD: "लक्षद्वीप", stMP: "मध्य प्रदेश", stMH: "महाराष्ट्र", stMN: "मणिपुर", stML: "मेघालय", stMZ: "मिज़ोरम",
  stNL: "नागालैंड", stOD: "ओडिशा", stPY: "पुदुचेरी", stPB: "पंजाब", stRJ: "राजस्थान", stSK: "सिक्किम",
  stTN: "तमिलनाडु", stTS: "तेलंगाना", stTR: "त्रिपुरा", stUP: "उत्तर प्रदेश", stUK: "उत्तराखंड", stWB: "पश्चिम बंगाल",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  stAN: "Andaman and Nicobar Islands", stAP: "Andhra Pradesh", stAR: "Arunachal Pradesh", stAS: "Assam", stBR: "Bihar",
  stCH: "Chandigarh", stCG: "Chhattisgarh", stDD: "Dadra and Nagar Haveli and Daman and Diu", stDL: "Delhi", stGA: "Goa",
  stGJ: "Gujarat", stHR: "Haryana", stHP: "Himachal Pradesh", stJK: "Jammu and Kashmir", stJH: "Jharkhand", stKA: "Karnataka",
  stKL: "Kerala", stLA: "Ladakh", stLD: "Lakshadweep", stMP: "Madhya Pradesh", stMH: "Maharashtra", stMN: "Manipur",
  stML: "Meghalaya", stMZ: "Mizoram", stNL: "Nagaland", stOD: "Odisha", stPY: "Puducherry", stPB: "Punjab", stRJ: "Rajasthan",
  stSK: "Sikkim", stTN: "Tamil Nadu", stTS: "Telangana", stTR: "Tripura", stUP: "Uttar Pradesh", stUK: "Uttarakhand",
  stWB: "West Bengal",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  stAN: "அந்தமான் நிக்கோபார் தீவுகள்", stAP: "ஆந்திரப் பிரதேசம்", stAR: "அருணாசலப் பிரதேசம்", stAS: "அசாம்", stBR: "பிகார்",
  stCH: "சண்டிகர்", stCG: "சத்தீஸ்கர்", stDD: "தாத்ரா நாகர் ஹவேலி மற்றும் டாமன் டையூ", stDL: "தில்லி", stGA: "கோவா",
  stGJ: "குஜராத்", stHR: "ஹரியானா", stHP: "இமாசலப் பிரதேசம்", stJK: "ஜம்மு காஷ்மீர்", stJH: "ஜார்கண்ட்", stKA: "கர்நாடகம்",
  stKL: "கேரளம்", stLA: "லடாக்", stLD: "லட்சத்தீவுகள்", stMP: "மத்தியப் பிரதேசம்", stMH: "மகாராஷ்டிரம்", stMN: "மணிப்பூர்",
  stML: "மேகாலயா", stMZ: "மிசோரம்", stNL: "நாகாலாந்து", stOD: "ஒடிசா", stPY: "புதுச்சேரி", stPB: "பஞ்சாப்", stRJ: "ராஜஸ்தான்",
  stSK: "சிக்கிம்", stTN: "தமிழ்நாடு", stTS: "தெலங்கானா", stTR: "திரிபுரா", stUP: "உத்தரப் பிரதேசம்", stUK: "உத்தரகண்டம்",
  stWB: "மேற்கு வங்கம்",
};
