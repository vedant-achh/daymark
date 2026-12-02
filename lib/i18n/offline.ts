import type { Message } from "../i18n.ts";

// Plan 04's "offline" strings. Every key starts with "off".
// offSaveWaits sits under a save button that is waiting for the network; offDemoFull is the line for a full demo (copies_full,
// and the first run's busy).
export const hi = {
  offNoNet: "इंटरनेट नहीं है",
  offSaveWaits: "इंटरनेट आने तक सेव रुका है",
  offDemoFull: "अभी बहुत लोग डेमो देख रहे हैं, थोड़ी देर बाद आएँ",
  // Photos on an entry. They stay in this phone's browser, so each offPhoto key is left out of what a language needs to
  // count as complete (OPTIONAL_KEYS in lib/i18n.ts) and reads in English until that language has it.
  offPhotoAdd: "फ़ोटो जोड़ें",
  offPhotoNote: "फ़ोटो सिर्फ़ इसी फ़ोन पर रहती हैं।",
  offPhotoTitle: "फ़ोटो",
  offPhotoFull: "आप एक एंट्री पर 3 फ़ोटो तक रख सकते हैं। नई फ़ोटो के लिए पहले कोई एक हटाइए।",
  offPhotoNoRoom: "फ़ोटो रखी नहीं जा सकी। प्राइवेट विंडो में फ़ोन पर जगह नहीं मिलती। आप साधारण विंडो में फिर से कोशिश कर सकते हैं।",
  offPhotoUnreadable: "यह फ़ोटो खुल नहीं पाई। कोई और फ़ोटो चुनिए।",
  offPhotoView: "फ़ोटो बड़ी करके देखें",
  offPhotoDelete: "फ़ोटो हटाएँ",
  offPhotoCount: { one: "{count} फ़ोटो", other: "{count} फ़ोटो" },
  offPhotoPrivacy: "फ़ोटो सिर्फ़ इसी फ़ोन पर रहती हैं, किसी सर्वर पर नहीं जातीं। ब्राउज़र का डेटा मिटाने या खाता बदलने पर वे हट जाती हैं।",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  offNoNet: "No internet",
  offSaveWaits: "Saving waits until the internet is back",
  offDemoFull: "Many people are trying the demo right now. Please come back in a little while.",
  offPhotoAdd: "Add a photo",
  offPhotoNote: "Photos stay only on this phone.",
  offPhotoTitle: "Photos",
  offPhotoFull: "You can keep up to 3 photos on one entry. Delete one to add another.",
  offPhotoNoRoom: "The photo couldn't be kept. A private window gives this phone no room for it. You can try again in a normal window.",
  offPhotoUnreadable: "This photo didn't open. Pick another one.",
  offPhotoView: "View the photo larger",
  offPhotoDelete: "Delete photo",
  offPhotoCount: { one: "{count} photo", other: "{count} photos" },
  offPhotoPrivacy: "Photos stay only on this phone and never go to a server. Clearing your browser data or switching account removes them.",
};

// Claude's draft until the Tamil check.
export const ta: Record<keyof typeof hi, Message> = {
  offNoNet: "இணைய இணைப்பு இல்லை",
  offSaveWaits: "இணையம் வரும் வரை சேமிப்பு காத்திருக்கும்",
  offDemoFull: "இப்போது நிறைய பேர் டெமோவைப் பார்க்கிறார்கள். சிறிது நேரம் கழித்து வாருங்கள்.",
  offPhotoAdd: "புகைப்படம் சேர்க்கவும்",
  offPhotoNote: "புகைப்படங்கள் இந்த போனில் மட்டுமே இருக்கும்.",
  offPhotoTitle: "புகைப்படங்கள்",
  offPhotoFull: "ஒரு பதிவில் 3 புகைப்படங்கள் வரை வைக்கலாம். புதியது சேர்க்க முதலில் ஒன்றை நீக்குங்கள்.",
  offPhotoNoRoom: "புகைப்படத்தை வைக்க முடியவில்லை. தனிப்பட்ட சாளரத்தில் இந்த போனில் இடம் கிடைக்காது. சாதாரண சாளரத்தில் மீண்டும் முயற்சிக்கலாம்.",
  offPhotoUnreadable: "இந்தப் புகைப்படத்தைத் திறக்க முடியவில்லை. வேறொன்றைத் தேர்ந்தெடுங்கள்.",
  offPhotoView: "புகைப்படத்தைப் பெரிதாகப் பாருங்கள்",
  offPhotoDelete: "புகைப்படத்தை நீக்கு",
  offPhotoCount: { one: "{count} புகைப்படம்", other: "{count} புகைப்படங்கள்" },
  offPhotoPrivacy: "புகைப்படங்கள் இந்த போனில் மட்டுமே இருக்கும், எந்த சர்வருக்கும் போகாது. பிரௌசர் தரவை அழித்தாலோ கணக்கை மாற்றினாலோ அவை நீங்கும்.",
};
